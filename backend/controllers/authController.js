const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const Session = require("../models/Session");
const { env } = require("../config/env");
const { getSystemConfig } = require("../services/configService");
const { recordAudit } = require("../utils/auditLogger");
const {
    generateTotpSecret,
    verifyTotpCode,
    buildOtpAuthUri
} = require("../utils/totp");
const {
    sanitizeString,
    isValidEmail,
    validatePassword
} = require("../utils/sanitize");

const hashToken = (raw) => crypto.createHash("sha256").update(String(raw)).digest("hex");

const signAccessToken = (user) =>
    jwt.sign(
        { userId: String(user._id), role: user.role },
        env.jwtSecret,
        { algorithm: "HS256", expiresIn: "15m" }
    );

const issueSessionTokens = async (user, req, res) => {
    const accessToken = signAccessToken(user);
    const refreshRaw = crypto.randomBytes(40).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await Session.create({
        user: user._id,
        tokenHash: hashToken(refreshRaw),
        userAgent: sanitizeString(req.headers["user-agent"], 200) || "Unknown Device",
        ip: req.ip || "",
        expiresAt
    });

    res.cookie("refreshToken", refreshRaw, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.nodeEnv === "production",
        expires: expiresAt,
        path: "/api/auth"
    });

    return { accessToken, refreshRaw };
};

const formatUserResponse = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    favoriteCategory: user.favoriteCategory || "",
    department: user.department || "CSE",
    semester: user.semester || 1,
    usn: user.usn || "",
    phone: user.phone || "",
    preferredLanguage: user.preferredLanguage || "en",
    isActive: user.isActive !== false,
    emailVerified: Boolean(user.emailVerified),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
    points: user.points || 0,
    badges: user.badges || [],
    readingStreak: user.readingStreak || 0,
    monthlyGoal: user.monthlyGoal || 4,
    wishlist: user.wishlist || [],
    createdAt: user.createdAt
});

const registerUser = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 100);
        const email = sanitizeString(req.body.email, 254).toLowerCase();
        const password = req.body.password;
        const favoriteCategory = sanitizeString(req.body.favoriteCategory, 80);
        const department = sanitizeString(req.body.department, 60) || "CSE";
        const semester = Number(req.body.semester) >= 1 && Number(req.body.semester) <= 8 ? Number(req.body.semester) : 1;
        const usn = sanitizeString(req.body.usn, 30);

        if (!name || name.length < 2) {
            return res.status(400).json({ message: "Name must be at least 2 characters long." });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Please provide a valid email address." });
        }
        const passwordCheck = validatePassword(password);
        if (!passwordCheck.valid) {
            return res.status(400).json({ message: passwordCheck.message });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const rawVerifyToken = crypto.randomBytes(24).toString("hex");

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            favoriteCategory,
            department,
            semester,
            usn,
            role: "student",
            verificationTokenHash: hashToken(rawVerifyToken)
        });

        await recordAudit({
            req,
            actorId: user._id,
            actorEmail: user.email,
            actorRole: user.role,
            action: "AUTH_REGISTER",
            targetType: "User",
            targetId: user._id
        });

        res.status(201).json({
            message: "Registration successful",
            verificationToken: env.nodeEnv !== "production" ? rawVerifyToken : undefined,
            user: formatUserResponse(user)
        });
    } catch (error) {
        next(error);
    }
};

const loginUser = async (req, res, next) => {
    try {
        const email = sanitizeString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";
        const totpCode = sanitizeString(req.body.totpCode, 10);

        if (!isValidEmail(email) || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const config = await getSystemConfig();
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been suspended. Contact an administrator."
            });
        }

        if (user.lockUntil && user.lockUntil > new Date()) {
            const minsLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
            return res.status(423).json({
                message: `Account locked due to multiple failed attempts. Try again in ${minsLeft} minute(s).`
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
            if (user.failedLoginAttempts >= (config.lockoutMaxAttempts || 5)) {
                user.lockUntil = new Date(Date.now() + (config.lockoutMinutes || 15) * 60 * 1000);
                user.failedLoginAttempts = 0;
            }
            await user.save();
            return res.status(401).json({ message: "Invalid email or password" });
        }

        if (user.twoFactorEnabled) {
            if (!totpCode) {
                return res.status(202).json({
                    requiresTwoFactor: true,
                    message: "Two-factor authentication code required"
                });
            }
            if (!verifyTotpCode(user.twoFactorSecret, totpCode)) {
                return res.status(401).json({ message: "Invalid 2FA verification code" });
            }
        }

        const currentUa = sanitizeString(req.headers["user-agent"], 200) || "Unknown";
        const currentIp = req.ip || "";
        const knownDevice = (user.loginHistory || []).some(
            (h) => h.ip === currentIp && h.userAgent === currentUa
        );
        const suspicious = (user.loginHistory || []).length > 0 && !knownDevice;

        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        user.loginHistory = [
            { ip: currentIp, userAgent: currentUa, suspicious, timestamp: new Date() },
            ...(user.loginHistory || [])
        ].slice(0, 15);
        await user.save();

        const { accessToken } = await issueSessionTokens(user, req, res);

        res.json({
            message: "Login successful",
            token: accessToken,
            suspiciousLoginDetected: suspicious,
            user: formatUserResponse(user)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Rotates refresh token stored in HTTP-only cookie and issues a new access token.
 */
const refreshAccessToken = async (req, res, next) => {
    try {
        const rawRefresh = req.cookies?.refreshToken;
        if (!rawRefresh) {
            return res.status(401).json({ message: "Refresh token missing" });
        }

        const existing = await Session.findOne({ tokenHash: hashToken(rawRefresh) });
        if (!existing || existing.revoked || existing.expiresAt < new Date()) {
            // Reuse detection: revoke all sessions for user if revoked token reused
            if (existing?.revoked) {
                await Session.updateMany({ user: existing.user }, { $set: { revoked: true } });
            }
            return res.status(401).json({ message: "Session expired or revoked" });
        }

        const user = await User.findById(existing.user);
        if (!user || user.isActive === false) {
            return res.status(401).json({ message: "Account unavailable" });
        }

        existing.revoked = true;
        await existing.save();

        const { accessToken } = await issueSessionTokens(user, req, res);
        res.json({ token: accessToken, user: formatUserResponse(user) });
    } catch (error) {
        next(error);
    }
};

const logoutUser = async (req, res, next) => {
    try {
        const rawRefresh = req.cookies?.refreshToken;
        if (rawRefresh) {
            await Session.updateOne({ tokenHash: hashToken(rawRefresh) }, { $set: { revoked: true } });
        }
        res.clearCookie("refreshToken", { path: "/api/auth" });
        res.json({ message: "Logged out successfully" });
    } catch (error) {
        next(error);
    }
};

const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId).select("-password -twoFactorSecret");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({
            ...formatUserResponse(user),
            loginHistory: user.loginHistory || []
        });
    } catch (error) {
        next(error);
    }
};

const updateProfile = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 100);
        const favoriteCategory = sanitizeString(req.body.favoriteCategory, 80);
        const department = sanitizeString(req.body.department, 60);
        const usn = sanitizeString(req.body.usn, 30);
        const phone = sanitizeString(req.body.phone, 20);
        const preferredLanguage = req.body.preferredLanguage === "kn" ? "kn" : "en";

        if (!name || name.length < 2) {
            return res.status(400).json({ message: "Name must be at least 2 characters long." });
        }

        const update = { name, favoriteCategory, preferredLanguage };
        if (department) update.department = department;
        if (usn !== undefined) update.usn = usn;
        if (phone !== undefined) update.phone = phone;
        if (req.body.semester !== undefined) {
            const sem = Number(req.body.semester);
            if (sem >= 1 && sem <= 8) update.semester = sem;
        }
        if (req.body.monthlyGoal !== undefined) {
            const goal = Number(req.body.monthlyGoal);
            if (goal >= 1 && goal <= 50) update.monthlyGoal = goal;
        }

        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $set: update },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!user) return res.status(404).json({ message: "User not found" });

        res.json({ message: "Profile updated successfully", user: formatUserResponse(user) });
    } catch (error) {
        next(error);
    }
};

const changePassword = async (req, res, next) => {
    try {
        const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
        const newPassword = req.body.newPassword;

        if (!currentPassword) {
            return res.status(400).json({ message: "Current password is required." });
        }
        const passwordCheck = validatePassword(newPassword);
        if (!passwordCheck.valid) {
            return res.status(400).json({ message: passwordCheck.message });
        }

        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const matches = await bcrypt.compare(currentPassword, user.password);
        if (!matches) {
            return res.status(400).json({ message: "Current password is incorrect." });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();
        await Session.updateMany({ user: user._id }, { $set: { revoked: true } });

        res.json({ message: "Password updated successfully" });
    } catch (error) {
        next(error);
    }
};

const verifyEmail = async (req, res, next) => {
    try {
        const token = sanitizeString(req.body.token, 120);
        if (!token) return res.status(400).json({ message: "Verification token is required" });

        const user = await User.findOne({ verificationTokenHash: hashToken(token) });
        if (!user) return res.status(400).json({ message: "Invalid verification token" });

        user.emailVerified = true;
        user.verificationTokenHash = null;
        await user.save();

        res.json({ message: "Email verified successfully" });
    } catch (error) {
        next(error);
    }
};

const forgotPassword = async (req, res, next) => {
    try {
        const email = sanitizeString(req.body.email, 254).toLowerCase();
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ message: "If an account exists, a password reset token has been generated." });
        }

        const rawToken = crypto.randomBytes(24).toString("hex");
        user.resetPasswordTokenHash = hashToken(rawToken);
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        res.json({
            message: "Password reset token generated (valid for 30 minutes).",
            resetToken: env.nodeEnv !== "production" ? rawToken : undefined
        });
    } catch (error) {
        next(error);
    }
};

const resetPassword = async (req, res, next) => {
    try {
        const token = sanitizeString(req.body.token, 120);
        const newPassword = req.body.newPassword;
        const passwordCheck = validatePassword(newPassword);
        if (!passwordCheck.valid) {
            return res.status(400).json({ message: passwordCheck.message });
        }

        const user = await User.findOne({
            resetPasswordTokenHash: hashToken(token),
            resetPasswordExpires: { $gt: new Date() }
        });
        if (!user) {
            return res.status(400).json({ message: "Invalid or expired reset token" });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        user.resetPasswordTokenHash = null;
        user.resetPasswordExpires = null;
        await user.save();
        await Session.updateMany({ user: user._id }, { $set: { revoked: true } });

        res.json({ message: "Password has been reset successfully" });
    } catch (error) {
        next(error);
    }
};

const setupTwoFactor = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        const secret = generateTotpSecret();
        user.twoFactorSecret = secret;
        await user.save();

        res.json({
            secret,
            otpAuthUri: buildOtpAuthUri(user.email, secret)
        });
    } catch (error) {
        next(error);
    }
};

const enableTwoFactor = async (req, res, next) => {
    try {
        const code = sanitizeString(req.body.code, 10);
        const user = await User.findById(req.user.userId);
        if (!user || !user.twoFactorSecret) {
            return res.status(400).json({ message: "Initialize 2FA setup first." });
        }
        if (!verifyTotpCode(user.twoFactorSecret, code)) {
            return res.status(400).json({ message: "Invalid 6-digit verification code." });
        }

        user.twoFactorEnabled = true;
        await user.save();
        await recordAudit({ req, action: "AUTH_2FA_ENABLED", targetType: "User", targetId: user._id });

        res.json({ message: "Two-factor authentication enabled" });
    } catch (error) {
        next(error);
    }
};

const disableTwoFactor = async (req, res, next) => {
    try {
        await User.findByIdAndUpdate(req.user.userId, {
            $set: { twoFactorEnabled: false, twoFactorSecret: null }
        });
        await recordAudit({ req, action: "AUTH_2FA_DISABLED", targetType: "User", targetId: req.user.userId });
        res.json({ message: "Two-factor authentication disabled" });
    } catch (error) {
        next(error);
    }
};

const getSessions = async (req, res, next) => {
    try {
        const sessions = await Session.find({
            user: req.user.userId,
            revoked: false,
            expiresAt: { $gt: new Date() }
        })
            .select("userAgent ip createdAt expiresAt")
            .sort({ createdAt: -1 });
        res.json(sessions);
    } catch (error) {
        next(error);
    }
};

const revokeSession = async (req, res, next) => {
    try {
        const result = await Session.findOneAndUpdate(
            { _id: req.params.id, user: req.user.userId },
            { $set: { revoked: true } },
            { returnDocument: "after" }
        );
        if (!result) return res.status(404).json({ message: "Session not found" });
        res.json({ message: "Session revoked" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerUser,
    loginUser,
    refreshAccessToken,
    logoutUser,
    getProfile,
    updateProfile,
    changePassword,
    verifyEmail,
    forgotPassword,
    resetPassword,
    setupTwoFactor,
    enableTwoFactor,
    disableTwoFactor,
    getSessions,
    revokeSession
};
