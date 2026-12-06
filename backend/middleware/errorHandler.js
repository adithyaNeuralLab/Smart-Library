const { env } = require("../config/env");

/**
 * Handles unmatched API routes.
 */
const notFoundHandler = (req, res) => {
    res.status(404).json({
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

/**
 * Centralized Express error handler that avoids leaking internal details in production.
 */
const errorHandler = (err, req, res, _next) => {
    if (err?.code === 11000) {
        const field = Object.keys(err.keyPattern || {})[0] || "field";
        return res.status(409).json({
            message: `A record with this ${field} already exists`
        });
    }

    if (err?.name === "ValidationError") {
        const firstError = Object.values(err.errors || {})[0]?.message;
        return res.status(400).json({
            message: firstError || "Validation failed"
        });
    }

    if (err?.name === "CastError") {
        return res.status(400).json({
            message: "Invalid identifier format"
        });
    }

    if (err?.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Malformed JSON request body"
        });
    }

    const status = err.statusCode || 500;
    if (env.nodeEnv !== "test") {
        console.error(`[Error ${status}] ${req.method} ${req.originalUrl}:`, err.message);
    }

    res.status(status).json({
        message: status >= 500 && env.nodeEnv === "production"
            ? "Internal server error"
            : err.message || "Internal server error"
    });
};

module.exports = {
    notFoundHandler,
    errorHandler
};
