const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const User = require("../models/User");

/**
 * Generates personalized book recommendations based on favorite category,
 * borrowing history, and high-rated available books fallback.
 */
const getRecommendations = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const user = await User.findById(userId).select("favoriteCategory");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const borrowings = await Borrowing.find({ user: userId })
            .populate("book", "category")
            .select("book");

        const borrowedBookIds = borrowings
            .map((item) => item.book?._id)
            .filter(Boolean);

        const borrowedCategories = [
            ...new Set(borrowings.map((item) => item.book?.category).filter(Boolean))
        ];

        const preferredCategories = [
            ...new Set([user.favoriteCategory, ...borrowedCategories].filter(Boolean))
        ];

        const baseQuery = { availableCopies: { $gt: 0 } };
        if (borrowedBookIds.length > 0) {
            baseQuery._id = { $nin: borrowedBookIds };
        }

        let recommendations = [];
        if (preferredCategories.length > 0) {
            recommendations = await Book.find({
                ...baseQuery,
                category: { $in: preferredCategories }
            })
                .sort({ rating: -1, createdAt: -1 })
                .limit(8);
        }

        // Fill remaining slots with top-rated available books so recommendations are never sparse
        if (recommendations.length < 8) {
            const existingIds = [
                ...borrowedBookIds,
                ...recommendations.map((b) => b._id)
            ];
            const fallback = await Book.find({
                availableCopies: { $gt: 0 },
                ...(existingIds.length > 0 ? { _id: { $nin: existingIds } } : {})
            })
                .sort({ rating: -1, createdAt: -1 })
                .limit(8 - recommendations.length);

            recommendations = [...recommendations, ...fallback];
        }

        res.json({
            message: "Recommendations generated successfully",
            basedOn: {
                favoriteCategory: user.favoriteCategory || "",
                previousCategories: borrowedCategories
            },
            recommendations
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getRecommendations
};
