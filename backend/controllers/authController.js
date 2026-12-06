const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { env } = require("../config/env");
const {
    sanitizeString,
    isValidEmail,
    validatePassword
} = require("../utils/sanitize");

const formatUserResponse = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    favoriteCategory: user.favoriteCategory || "",
    isActive: user.isActive !== false,
    wishlist: user.wishlist || [],
    createdAt: user.createdAt
});

/**
 * Registers a new student account with input validation and password hashing.
 */
const registerUser = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 100);
        const email = sanitizeString(req.body.email, 254).toLowerCase();
        const password = req.body.password;
        const favoriteCategory = sanitizeString(req.body.favoriteCategory, 80);

        if (!name || name.length < 2) {
            return res.status(400).json({
                message: "Name must be at least 2 characters long."
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address."
            });
        }

        const passwordCheck = validatePassword(password);
        if (!passwordCheck.valid) {
            return res.status(400).json({
                message: passwordCheck.message
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            favoriteCategory,
            role: "student"
        });

        res.status(201).json({
            message: "Registration successful",
            user: formatUserResponse(user)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Authenticates a user and returns a signed JWT.
 */
const loginUser = async (req, res, next) => {
    try {
        const email = sanitizeString(req.body.email, 254).toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!isValidEmail(email) || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been suspended. Contact an administrator."
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);
        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                userId: String(user._id),
                role: user.role
            },
            env.jwtSecret,
            {
                algorithm: "HS256",
                expiresIn: "1d"
            }
        );

        res.json({
            message: "Login successful",
            token,
            user: formatUserResponse(user)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Returns the authenticated user's profile without sensitive fields.
 */
const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(formatUserResponse(user));
    } catch (error) {
        next(error);
    }
};

/**
 * Updates name and favoriteCategory for the current user.
 */
const updateProfile = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 100);
        const favoriteCategory = sanitizeString(req.body.favoriteCategory, 80);

        if (!name || name.length < 2) {
            return res.status(400).json({
                message: "Name must be at least 2 characters long."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $set: { name, favoriteCategory } },
            { returnDocument: "after", runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({
            message: "Profile updated successfully",
            user: formatUserResponse(user)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Changes the current user's password after verifying their current password.
 */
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
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const matches = await bcrypt.compare(currentPassword, user.password);
        if (!matches) {
            return res.status(400).json({ message: "Current password is incorrect." });
        }

        user.password = await bcrypt.hash(newPassword, 12);
        await user.save();

        res.json({ message: "Password updated successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    registerUser,
    loginUser,
    getProfile,
    updateProfile,
    changePassword
};
