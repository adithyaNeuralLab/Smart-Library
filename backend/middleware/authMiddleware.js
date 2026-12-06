const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { env } = require("../config/env");

/**
 * Authenticates requests via Bearer JWT and verifies active user status.
 */
const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                message: "Invalid token"
            });
        }

        const decoded = jwt.verify(token, env.jwtSecret, {
            algorithms: ["HS256"]
        });

        const user = await User.findById(decoded.userId).select("_id role isActive");
        if (!user) {
            return res.status(401).json({
                message: "Account no longer exists"
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                message: "Your account has been suspended. Contact an administrator."
            });
        }

        req.user = {
            userId: String(user._id),
            role: user.role
        };

        next();
    } catch {
        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = authMiddleware;
