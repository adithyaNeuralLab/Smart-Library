const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const ReadingChallenge = require("../models/ReadingChallenge");

const BADGE_RULES = [
    { name: "First Book", check: (stats) => stats.totalBorrowed >= 1 },
    { name: "Avid Reader", check: (stats) => stats.returnedCount >= 5 },
    { name: "Scholar", check: (stats) => stats.returnedCount >= 10 },
    { name: "Critic", check: (stats) => stats.reviewCount >= 3 },
    { name: "Streak Master", check: (stats) => stats.readingStreak >= 3 },
    { name: "Century Points", check: (stats) => stats.points >= 100 }
];

/**
 * Awards gamification points, updates streaks/badges, and progresses active challenges.
 */
const awardActivityPoints = async (userId, pointsDelta = 10) => {
    const user = await User.findById(userId);
    if (!user) return null;

    user.points = (user.points || 0) + pointsDelta;
    const now = new Date();
    const last = user.lastReadAt ? new Date(user.lastReadAt) : null;
    if (!last || now - last > 12 * 60 * 60 * 1000) {
        user.readingStreak = (user.readingStreak || 0) + 1;
        user.lastReadAt = now;
    }

    const [totalBorrowed, returnedCount, reviewCount] = await Promise.all([
        Borrowing.countDocuments({ user: userId }),
        Borrowing.countDocuments({ user: userId, status: "returned" }),
        Review.countDocuments({ user: userId })
    ]);

    const stats = {
        totalBorrowed,
        returnedCount,
        reviewCount,
        readingStreak: user.readingStreak,
        points: user.points
    };

    const badgeSet = new Set(user.badges || []);
    for (const rule of BADGE_RULES) {
        if (rule.check(stats)) {
            badgeSet.add(rule.name);
        }
    }
    user.badges = [...badgeSet];
    await user.save();

    // Update active ReadingChallenge progress for this user
    const challenges = await ReadingChallenge.find({
        "participants.user": userId,
        endDate: { $gte: now }
    });
    for (const ch of challenges) {
        const entry = ch.participants.find((p) => String(p.user) === String(userId));
        if (entry && !entry.completed) {
            entry.progress = returnedCount;
            if (entry.progress >= ch.targetBooks) {
                entry.completed = true;
                user.points += ch.pointsReward;
                await user.save();
            }
            await ch.save();
        }
    }

    return user;
};

/**
 * Builds individual student analytics, streaks, badges, and department leaderboards.
 */
const getStudentGamificationDashboard = async (userId) => {
    const [user, borrowings, reviews, topReaders, deptStats, challenges] = await Promise.all([
        User.findById(userId).select("name department points badges readingStreak monthlyGoal"),
        Borrowing.find({ user: userId }).populate("book", "title category author"),
        Review.countDocuments({ user: userId }),
        User.find({ role: { $in: ["student", "faculty"] }, isActive: true })
            .select("name department points badges readingStreak")
            .sort({ points: -1 })
            .limit(10),
        User.aggregate([
            { $match: { role: { $in: ["student", "faculty"] } } },
            {
                $group: {
                    _id: "$department",
                    totalPoints: { $sum: "$points" },
                    members: { $sum: 1 }
                }
            },
            { $sort: { totalPoints: -1 } }
        ]),
        ReadingChallenge.find({ endDate: { $gte: new Date() } }).sort({ endDate: 1 })
    ]);

    const categoryMap = new Map();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    let thisMonthCount = 0;

    for (const b of borrowings) {
        if (b.issueDate >= monthStart) thisMonthCount++;
        const cat = b.book?.category;
        if (cat) categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    }

    const favoriteCategories = [...categoryMap.entries()]
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count);

    return {
        profile: user,
        stats: {
            totalBorrowed: borrowings.length,
            returnedCount: borrowings.filter((b) => b.status === "returned").length,
            activeCount: borrowings.filter((b) => b.status !== "returned").length,
            reviewsWritten: reviews,
            thisMonthCount,
            monthlyGoal: user?.monthlyGoal || 4,
            goalProgressPct: Math.min(100, Math.round((thisMonthCount / (user?.monthlyGoal || 4)) * 100))
        },
        favoriteCategories,
        leaderboard: topReaders,
        departmentCompetition: deptStats,
        challenges
    };
};

module.exports = {
    awardActivityPoints,
    getStudentGamificationDashboard
};
