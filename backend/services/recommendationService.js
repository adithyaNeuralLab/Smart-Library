const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const User = require("../models/User");

/**
 * Hybrid Recommendation Engine combining:
 * 1. Collaborative Filtering (cosine similarity over user borrowing & rating interactions)
 * 2. Content-Based Filtering (favorite category, previous categories/authors, department/VTU)
 * 3. Popularity & Rating Quality prior
 */
const getHybridRecommendations = async (userId, limit = 8) => {
    const user = await User.findById(userId).select("favoriteCategory department semester");
    if (!user) {
        return { basedOn: {}, recommendations: [] };
    }

    const [allBorrowings, allReviews, availableBooks] = await Promise.all([
        Borrowing.find().select("user book"),
        Review.find().select("user book rating"),
        Book.find({ availableCopies: { $gt: 0 } }).populate("branch", "name code")
    ]);

    // Build user -> set of interacted book IDs
    const userBooksMap = new Map();
    const bookPopularity = new Map();

    for (const b of allBorrowings) {
        const uid = String(b.user);
        const bid = String(b.book);
        if (!userBooksMap.has(uid)) userBooksMap.set(uid, new Set());
        userBooksMap.get(uid).add(bid);
        bookPopularity.set(bid, (bookPopularity.get(bid) || 0) + 1);
    }

    for (const r of allReviews) {
        if (r.rating >= 4) {
            const uid = String(r.user);
            const bid = String(r.book);
            if (!userBooksMap.has(uid)) userBooksMap.set(uid, new Set());
            userBooksMap.get(uid).add(bid);
        }
    }

    const currentUserId = String(userId);
    const myBookIds = userBooksMap.get(currentUserId) || new Set();

    // Compute collaborative filtering score per candidate book using cosine similarity
    const collaborativeScores = new Map();
    if (myBookIds.size > 0) {
        for (const [otherUid, otherBooks] of userBooksMap.entries()) {
            if (otherUid === currentUserId || otherBooks.size === 0) continue;
            let intersection = 0;
            for (const bid of myBookIds) {
                if (otherBooks.has(bid)) intersection++;
            }
            if (intersection === 0) continue;

            const similarity = intersection / Math.sqrt(myBookIds.size * otherBooks.size);
            for (const bid of otherBooks) {
                if (!myBookIds.has(bid)) {
                    collaborativeScores.set(bid, (collaborativeScores.get(bid) || 0) + similarity);
                }
            }
        }
    }

    // Content-based features from user's history
    const bookById = new Map(availableBooks.map((b) => [String(b._id), b]));
    const myHistoryBooks = await Book.find({ _id: { $in: [...myBookIds] } }).select("category author");
    const previousCategories = [...new Set(myHistoryBooks.map((b) => b.category).filter(Boolean))];
    const previousAuthors = new Set(myHistoryBooks.map((b) => b.author));
    const preferredCategorySet = new Set([user.favoriteCategory, ...previousCategories].filter(Boolean));

    const scored = availableBooks
        .filter((book) => !myBookIds.has(String(book._id)))
        .map((book) => {
            const bid = String(book._id);
            let contentScore = 0;
            const reasons = [];

            if (book.category === user.favoriteCategory) {
                contentScore += 3.0;
                reasons.push(`Matches your favorite category (${book.category})`);
            } else if (preferredCategorySet.has(book.category)) {
                contentScore += 2.0;
                reasons.push(`Similar to your reading history (${book.category})`);
            }

            if (previousAuthors.has(book.author)) {
                contentScore += 1.5;
                reasons.push(`By ${book.author}, an author you've read`);
            }

            const collabScore = (collaborativeScores.get(bid) || 0) * 4.0;
            if (collabScore > 0.2) {
                reasons.push("Popular among readers with similar interests");
            }

            const popScore = Math.min(2.0, (bookPopularity.get(bid) || 0) * 0.25);
            const ratingScore = Number(book.rating || 0) * 0.6;
            const hybridScore = Number((contentScore + collabScore + popScore + ratingScore).toFixed(2));

            if (reasons.length === 0) {
                reasons.push(`Top-rated title (⭐ ${book.rating || 0})`);
            }

            return {
                ...book.toObject(),
                recommendationScore: hybridScore,
                recommendationReason: reasons[0]
            };
        })
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, limit);

    return {
        message: "Hybrid recommendations generated successfully",
        basedOn: {
            favoriteCategory: user.favoriteCategory || "",
            previousCategories,
            algorithm: "Hybrid (Collaborative Filtering + Content-Based + Rating)"
        },
        recommendations: scored
    };
};

module.exports = { getHybridRecommendations };
