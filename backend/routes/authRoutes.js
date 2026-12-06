const express = require("express");
const {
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
} = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");
const { authLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

router.post("/register", authLimiter, registerUser);
router.post("/login", authLimiter, loginUser);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
router.post("/verify-email", verifyEmail);
router.post("/forgot-password", authLimiter, forgotPassword);
router.post("/reset-password", authLimiter, resetPassword);

router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, updateProfile);
router.put("/password", authMiddleware, changePassword);

router.post("/2fa/setup", authMiddleware, setupTwoFactor);
router.post("/2fa/enable", authMiddleware, enableTwoFactor);
router.post("/2fa/disable", authMiddleware, disableTwoFactor);

router.get("/sessions", authMiddleware, getSessions);
router.delete("/sessions/:id", authMiddleware, validateObjectId("id"), revokeSession);

module.exports = router;
