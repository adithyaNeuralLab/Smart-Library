const express = require("express");

const {
    getOverview,
    getCategoryStats,
    getPopularBooks,
    getActiveUsers,
    getMonthlyBorrowings,
    getCategoryRatings
} = require("../controllers/analyticsController");

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();


// All analytics are admin-only

router.get(
    "/overview",
    authMiddleware,
    adminMiddleware,
    getOverview
);

router.get(
    "/categories",
    authMiddleware,
    adminMiddleware,
    getCategoryStats
);

router.get(
    "/popular-books",
    authMiddleware,
    adminMiddleware,
    getPopularBooks
);

router.get(
    "/active-users",
    authMiddleware,
    adminMiddleware,
    getActiveUsers
);

router.get(
    "/monthly-borrowings",
    authMiddleware,
    adminMiddleware,
    getMonthlyBorrowings
);

router.get(
    "/category-rating",
    authMiddleware,
    adminMiddleware,
    getCategoryRatings
);


module.exports = router;