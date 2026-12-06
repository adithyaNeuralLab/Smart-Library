const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const { sanitizeString, escapeRegex } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const ALLOWED_ROLES = [
    "super_admin",
    "librarian",
    "assistant_librarian",
    "admin",
    "faculty",
    "student",
    "guest"
];

const getAllUsers = async (req, res, next) => {
    try {
        const search = sanitizeString(req.query.search, 120);
        const query = {};
        if (search) {
            const safeRegex = new RegExp(escapeRegex(search), "i");
            query.$or = [{ name: safeRegex }, { email: safeRegex }, { department: safeRegex }];
        }

        const [users, borrowingCounts] = await Promise.all([
            User.find(query).select("-password -twoFactorSecret").sort({ createdAt: -1 }),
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

        const statsByUser = new Map(borrowingCounts.map((entry) => [String(entry._id), entry]));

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
                department: u.department || "CSE",
                semester: u.semester || 1,
                favoriteCategory: u.favoriteCategory,
                isActive: u.isActive !== false,
                points: u.points || 0,
                createdAt: u.createdAt,
                ...stats
            };
        });

        res.json(enriched);
    } catch (error) {
        next(error);
    }
};

const toggleUserStatus = async (req, res, next) => {
    try {
        const targetId = req.params.id;
        if (targetId === req.user.userId) {
            return res.status(400).json({ message: "You cannot suspend your own administrator account." });
        }

        const user = await User.findById(targetId).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });

        user.isActive = user.isActive === false;
        await user.save();

        await recordAudit({
            req,
            action: user.isActive ? "USER_ACTIVATED" : "USER_SUSPENDED",
            targetType: "User",
            targetId: user._id
        });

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

const updateUserRole = async (req, res, next) => {
    try {
        const targetId = req.params.id;
        const role = sanitizeString(req.body.role, 30);
        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({ message: "Invalid role specified." });
        }
        if (targetId === req.user.userId) {
            return res.status(400).json({ message: "You cannot change your own role." });
        }

        const user = await User.findByIdAndUpdate(
            targetId,
            { $set: { role } },
            { returnDocument: "after" }
        ).select("-password");

        if (!user) return res.status(404).json({ message: "User not found" });

        await recordAudit({
            req,
            action: "USER_ROLE_CHANGED",
            targetType: "User",
            targetId: user._id,
            details: { role }
        });

        res.json({ message: `Role updated to ${role}`, user });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllUsers,
    toggleUserStatus,
    updateUserRole
};
