const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { env } = require("../config/env");

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Authentication required" });
        }

        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({ message: "Invalid token" });
        }

        const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });

        const user = await User.findById(decoded.userId).select("_id role email name department semester isActive");
        if (!user) {
            return res.status(401).json({ message: "Account no longer exists" });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been suspended. Contact an administrator."
            });
        }

        req.user = {
            userId: String(user._id),
            role: user.role,
            email: user.email,
            name: user.name,
            department: user.department || "CSE",
            semester: user.semester || 1
        };

        next();
    } catch {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
};

module.exports = authMiddleware;
