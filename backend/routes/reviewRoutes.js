const express = require("express");
const {
    getBookReviews,
    upsertReview,
    deleteReview
} = require("../controllers/reviewController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/book/:bookId", authMiddleware, validateObjectId("bookId"), getBookReviews);
router.post("/book/:bookId", authMiddleware, validateObjectId("bookId"), upsertReview);
router.delete("/:reviewId", authMiddleware, validateObjectId("reviewId"), deleteReview);

module.exports = router;
