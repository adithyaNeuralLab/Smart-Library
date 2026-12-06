const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Reservation = require("../models/Reservation");

/**
 * Computes demand forecasting, unavailable high-demand titles, overdue risk predictions,
 * underutilized inventory, and automated procurement suggestions.
 */
const getPredictiveIntelligence = async () => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    const [books, borrowings, waitingReservations, recentBorrowings] = await Promise.all([
        Book.find(),
        Borrowing.find().populate("book", "title category totalCopies availableCopies").populate("user", "name email department"),
        Reservation.aggregate([
            { $match: { status: { $in: ["waiting", "ready"] } } },
            { $group: { _id: "$book", waitlistCount: { $sum: 1 } } },
            { $sort: { waitlistCount: -1 } }
        ]),
        Borrowing.find({ issueDate: { $gte: thirtyDaysAgo } }).populate("book", "category")
    ]);

    const borrowCountByBook = new Map();
    const userOverdueHistory = new Map();
    const recentCategoryCount = new Map();

    for (const b of borrowings) {
        const bid = String(b.book?._id || b.book);
        borrowCountByBook.set(bid, (borrowCountByBook.get(bid) || 0) + 1);
        const uid = String(b.user?._id || b.user);
        if (b.status === "overdue" || (b.fineAmount && b.fineAmount > 0)) {
            userOverdueHistory.set(uid, (userOverdueHistory.get(uid) || 0) + 1);
        }
    }

    for (const rb of recentBorrowings) {
        const cat = rb.book?.category;
        if (cat) recentCategoryCount.set(cat, (recentCategoryCount.get(cat) || 0) + 1);
    }

    const waitlistMap = new Map(waitingReservations.map((w) => [String(w._id), w.waitlistCount]));

    // 1. High-demand unavailable books & procurement suggestions
    const procurementSuggestions = books
        .filter((b) => b.availableCopies === 0 || (waitlistMap.get(String(b._id)) || 0) > 0)
        .map((b) => {
            const bid = String(b._id);
            const borrows = borrowCountByBook.get(bid) || 0;
            const waitlist = waitlistMap.get(bid) || 0;
            const demandScore = borrows + waitlist * 3;
            return {
                bookId: b._id,
                title: b.title,
                author: b.author,
                category: b.category,
                totalCopies: b.totalCopies,
                availableCopies: b.availableCopies,
                waitlistCount: waitlist,
                totalBorrows: borrows,
                recommendedAdditionalCopies: Math.max(1, Math.ceil((waitlist + 1) / 2)),
                demandScore
            };
        })
        .sort((a, b) => b.demandScore - a.demandScore)
        .slice(0, 8);

    // 2. Overdue return risk predictions on currently borrowed items
    const now = Date.now();
    const overdueRiskPredictions = borrowings
        .filter((b) => b.status === "borrowed" || b.status === "overdue")
        .map((b) => {
            const daysUntilDue = Math.ceil((new Date(b.dueDate).getTime() - now) / (1000 * 60 * 60 * 24));
            const priorOverdues = userOverdueHistory.get(String(b.user?._id || b.user)) || 0;
            let riskScore = 0;
            if (daysUntilDue < 0) riskScore = 95;
            else if (daysUntilDue <= 2) riskScore += 55;
            else if (daysUntilDue <= 5) riskScore += 25;
            riskScore += Math.min(40, priorOverdues * 15);
            const riskLevel = riskScore >= 70 ? "High" : riskScore >= 40 ? "Medium" : "Low";
            return {
                borrowingId: b._id,
                bookTitle: b.book?.title || "Book",
                userName: b.user?.name || "Reader",
                userEmail: b.user?.email || "",
                dueDate: b.dueDate,
                daysUntilDue,
                riskScore: Math.min(100, riskScore),
                riskLevel
            };
        })
        .sort((a, b) => b.riskScore - a.riskScore)
        .slice(0, 10);

    // 3. Underutilized inventory (created > 0 borrows or 0 recent borrows)
    const underutilizedBooks = books
        .filter((b) => (borrowCountByBook.get(String(b._id)) || 0) === 0 && b.createdAt < now)
        .slice(0, 10)
        .map((b) => ({
            bookId: b._id,
            title: b.title,
            category: b.category,
            totalCopies: b.totalCopies,
            value: (b.price || 0) * b.totalCopies
        }));

    // 4. Category demand forecast (30-day velocity * 1.15 growth projection)
    const demandForecast = [...recentCategoryCount.entries()]
        .map(([category, last30Days]) => ({
            category,
            last30Days,
            projectedNext30Days: Math.ceil(last30Days * 1.15)
        }))
        .sort((a, b) => b.projectedNext30Days - a.projectedNext30Days);

    return {
        demandForecast,
        procurementSuggestions,
        overdueRiskPredictions,
        underutilizedBooks,
        inventoryValuation: books.reduce((sum, b) => sum + (b.price || 0) * (b.totalCopies || 1), 0),
        analyzedAt: new Date()
    };
};

module.exports = { getPredictiveIntelligence };
