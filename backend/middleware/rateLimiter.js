const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");

const isTest = env.nodeEnv === "test";

/**
 * Brute-force protection on authentication endpoints.
 */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 500 : 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many authentication attempts. Please try again in 15 minutes."
    }
});

/**
 * General API rate limiter to prevent abuse and DoS.
 */
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 2000 : 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please slow down and try again shortly."
    }
});

module.exports = {
    authLimiter,
    apiLimiter
};
