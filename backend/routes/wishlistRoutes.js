const express = require("express");
const {
    getWishlist,
    toggleWishlist
} = require("../controllers/wishlistController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/", authMiddleware, getWishlist);
router.post("/:bookId", authMiddleware, validateObjectId("bookId"), toggleWishlist);

module.exports = router;
