const express = require("express");
const {
    getMyReadingAnalytics,
    createChallenge,
    joinChallenge,
    getMyNotifications,
    markNotificationsRead
} = require("../controllers/gamificationController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/analytics", authMiddleware, getMyReadingAnalytics);
router.post("/challenges", authMiddleware, adminMiddleware, createChallenge);
router.post("/challenges/:id/join", authMiddleware, validateObjectId("id"), joinChallenge);
router.get("/notifications", authMiddleware, getMyNotifications);
router.put("/notifications/read", authMiddleware, markNotificationsRead);

module.exports = router;
