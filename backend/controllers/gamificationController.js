const ReadingChallenge = require("../models/ReadingChallenge");
const Notification = require("../models/Notification");
const { getStudentGamificationDashboard } = require("../services/gamificationService");
const { sanitizeString } = require("../utils/sanitize");

const getMyReadingAnalytics = async (req, res, next) => {
    try {
        const data = await getStudentGamificationDashboard(req.user.userId);
        res.json(data);
    } catch (error) {
        next(error);
    }
};

const createChallenge = async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 150);
        const description = sanitizeString(req.body.description, 500);
        const targetBooks = Math.max(1, Number(req.body.targetBooks) || 5);
        const pointsReward = Math.max(10, Number(req.body.pointsReward) || 100);
        const department = sanitizeString(req.body.department, 50) || "All";
        const endDate = req.body.endDate
            ? new Date(req.body.endDate)
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        if (!title) return res.status(400).json({ message: "Challenge title is required" });

        const challenge = await ReadingChallenge.create({
            title,
            description,
            targetBooks,
            pointsReward,
            department,
            endDate
        });
        res.status(201).json({ message: "Reading challenge created", challenge });
    } catch (error) {
        next(error);
    }
};

const joinChallenge = async (req, res, next) => {
    try {
        const challenge = await ReadingChallenge.findById(req.params.id);
        if (!challenge) return res.status(404).json({ message: "Challenge not found" });

        const already = challenge.participants.some((p) => String(p.user) === req.user.userId);
        if (already) return res.status(400).json({ message: "Already joined this challenge" });

        challenge.participants.push({ user: req.user.userId, progress: 0, completed: false });
        await challenge.save();
        res.json({ message: "Joined reading challenge!", challenge });
    } catch (error) {
        next(error);
    }
};

const getMyNotifications = async (req, res, next) => {
    try {
        const notifications = await Notification.find({
            user: req.user.userId,
            channel: "in_app"
        })
            .sort({ createdAt: -1 })
            .limit(40);
        const unreadCount = notifications.filter((n) => !n.read).length;
        res.json({ notifications, unreadCount });
    } catch (error) {
        next(error);
    }
};

const markNotificationsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { user: req.user.userId, read: false },
            { $set: { read: true } }
        );
        res.json({ message: "Notifications marked as read" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyReadingAnalytics,
    createChallenge,
    joinChallenge,
    getMyNotifications,
    markNotificationsRead
};
