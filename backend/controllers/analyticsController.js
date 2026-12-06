const Book = require("../models/Book");
const User = require("../models/User");
const Borrowing = require("../models/Borrowing");
const { syncOverdueBorrowings } = require("../utils/overdueHelper");

/**
 * 1. Overall library summary statistics.
 */
const getOverview = async (_req, res, next) => {
    try {
        await syncOverdueBorrowings();

        const [
            totalBooks,
            totalStudents,
            totalBorrowings,
            currentlyBorrowed,
            overdueBooks,
            returnedBooks,
            averageRatingResult
        ] = await Promise.all([
            Book.countDocuments(),
            User.countDocuments({ role: "student" }),
            Borrowing.countDocuments(),
            Borrowing.countDocuments({ status: "borrowed" }),
            Borrowing.countDocuments({ status: "overdue" }),
            Borrowing.countDocuments({ status: "returned" }),
            Book.aggregate([
                { $group: { _id: null, averageRating: { $avg: "$rating" } } }
            ])
        ]);

        const averageRating =
            averageRatingResult.length > 0
                ? Number(averageRatingResult[0].averageRating.toFixed(2))
                : 0;

        res.json({
            totalBooks,
            totalStudents,
            totalBorrowings,
            currentlyBorrowed,
            overdueBooks,
            returnedBooks,
            averageRating
        });
    } catch (error) {
        next(error);
    }
};

/**
 * 2. Books grouped by category.
 */
const getCategoryStats = async (_req, res, next) => {
    try {
        const result = await Book.aggregate([
            { $group: { _id: "$category", totalBooks: { $sum: 1 } } },
            { $sort: { totalBooks: -1 } }
        ]);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * 3. Top 10 most frequently borrowed books.
 */
const getPopularBooks = async (_req, res, next) => {
    try {
        const result = await Borrowing.aggregate([
            { $group: { _id: "$book", borrowCount: { $sum: 1 } } },
            { $sort: { borrowCount: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: "books",
                    localField: "_id",
                    foreignField: "_id",
                    as: "book"
                }
            },
            { $unwind: "$book" },
            {
                $project: {
                    _id: 0,
                    title: "$book.title",
                    author: "$book.author",
                    category: "$book.category",
                    rating: "$book.rating",
                    borrowCount: 1
                }
            }
        ]);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * 4. Top 10 most active borrowers.
 */
const getActiveUsers = async (_req, res, next) => {
    try {
        const result = await Borrowing.aggregate([
            { $group: { _id: "$user", borrowCount: { $sum: 1 } } },
            { $sort: { borrowCount: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            { $unwind: "$user" },
            {
                $project: {
                    _id: 0,
                    name: "$user.name",
                    email: "$user.email",
                    borrowCount: 1
                }
            }
        ]);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * 5. Monthly borrowing statistics.
 */
const getMonthlyBorrowings = async (_req, res, next) => {
    try {
        const result = await Borrowing.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$issueDate" },
                        month: { $month: "$issueDate" }
                    },
                    totalBorrowings: { $sum: 1 }
                }
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

/**
 * 6. Category-wise average ratings.
 */
const getCategoryRatings = async (_req, res, next) => {
    try {
        const result = await Book.aggregate([
            {
                $group: {
                    _id: "$category",
                    averageRating: { $avg: "$rating" },
                    totalBooks: { $sum: 1 }
                }
            },
            { $sort: { averageRating: -1 } }
        ]);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getOverview,
    getCategoryStats,
    getPopularBooks,
    getActiveUsers,
    getMonthlyBorrowings,
    getCategoryRatings
};
