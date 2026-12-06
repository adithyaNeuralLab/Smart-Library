const mongoose = require("mongoose");
const Review = require("../models/Review");
const Book = require("../models/Book");
const { sanitizeString, clampNumber } = require("../utils/sanitize");

/**
 * Recalculates and saves average rating & ratingCount on a Book.
 */
const recalculateBookRating = async (bookId) => {
    const stats = await Review.aggregate([
        { $match: { book: new mongoose.Types.ObjectId(bookId) } },
        {
            $group: {
                _id: "$book",
                avgRating: { $avg: "$rating" },
                count: { $sum: 1 }
            }
        }
    ]);

    if (stats.length > 0) {
        await Book.findByIdAndUpdate(bookId, {
            rating: Number(stats[0].avgRating.toFixed(1)),
            ratingCount: stats[0].count
        });
    } else {
        await Book.findByIdAndUpdate(bookId, {
            ratingCount: 0
        });
    }
};

/**
 * Lists all reviews for a given book.
 */
const getBookReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find({ book: req.params.bookId })
            .populate("user", "name")
            .sort({ updatedAt: -1 });

        res.json(reviews);
    } catch (error) {
        next(error);
    }
};

/**
 * Creates or updates the authenticated user's review for a book.
 */
const upsertReview = async (req, res, next) => {
    try {
        const bookId = req.params.bookId;
        const bookExists = await Book.exists({ _id: bookId });
        if (!bookExists) {
            return res.status(404).json({ message: "Book not found" });
        }

        const rating = Math.round(clampNumber(req.body.rating, 0, 1, 5));
        if (rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Rating must be between 1 and 5." });
        }

        const comment = sanitizeString(req.body.comment, 1000);

        const review = await Review.findOneAndUpdate(
            { user: req.user.userId, book: bookId },
            { $set: { rating, comment } },
            { returnDocument: "after", upsert: true, runValidators: true }
        ).populate("user", "name");

        await recalculateBookRating(bookId);

        res.status(201).json({
            message: "Review saved successfully",
            review
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Deletes a review (by author or admin).
 */
const deleteReview = async (req, res, next) => {
    try {
        const review = await Review.findById(req.params.reviewId);
        if (!review) {
            return res.status(404).json({ message: "Review not found" });
        }

        const isOwner = String(review.user) === req.user.userId;
        const isAdmin = req.user.role === "admin";
        if (!isOwner && !isAdmin) {
            return res.status(403).json({ message: "Not authorized to delete this review" });
        }

        const bookId = review.book;
        await review.deleteOne();
        await recalculateBookRating(bookId);

        res.json({ message: "Review deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBookReviews,
    upsertReview,
    deleteReview
};
