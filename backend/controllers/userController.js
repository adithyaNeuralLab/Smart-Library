const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const { sanitizeString, escapeRegex } = require("../utils/sanitize");

/**
 * Lists all users with their borrowing statistics (admin only).
 */
const getAllUsers = async (req, res, next) => {
    try {
        const search = sanitizeString(req.query.search, 120);
        const query = {};
        if (search) {
            const safeRegex = new RegExp(escapeRegex(search), "i");
            query.$or = [{ name: safeRegex }, { email: safeRegex }];
        }

        const [users, borrowingCounts] = await Promise.all([
            User.find(query).select("-password").sort({ createdAt: -1 }),
            Borrowing.aggregate([
                {
                    $group: {
                        _id: "$user",
                        totalBorrowings: { $sum: 1 },
                        activeBorrowings: {
                            $sum: {
                                $cond: [{ $in: ["$status", ["borrowed", "overdue"]] }, 1, 0]
                            }
                        },
                        overdueCount: {
                            $sum: { $cond: [{ $eq: ["$status", "overdue"] }, 1, 0] }
                        }
                    }
                }
            ])
        ]);

        const statsByUser = new Map(
            borrowingCounts.map((entry) => [String(entry._id), entry])
        );

        const enriched = users.map((u) => {
            const stats = statsByUser.get(String(u._id)) || {
                totalBorrowings: 0,
                activeBorrowings: 0,
                overdueCount: 0
            };
            return {
                id: u._id,
                name: u.name,
                email: u.email,
                role: u.role,
                favoriteCategory: u.favoriteCategory,
                isActive: u.isActive !== false,
                createdAt: u.createdAt,
                ...stats
            };
        });

        res.json(enriched);
    } catch (error) {
        next(error);
    }
};

/**
 * Toggles a user's active/suspended status (admin only, cannot suspend self).
 */
const toggleUserStatus = async (req, res, next) => {
    try {
        const targetId = req.params.id;
        if (targetId === req.user.userId) {
            return res.status(400).json({
                message: "You cannot suspend your own administrator account."
            });
        }

        const user = await User.findById(targetId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        user.isActive = user.isActive === false;
        await user.save();

        res.json({
            message: user.isActive ? "Account activated" : "Account suspended",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isActive: user.isActive
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllUsers,
    toggleUserStatus
};
