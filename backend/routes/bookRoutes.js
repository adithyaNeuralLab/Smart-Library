const express = require("express");
const {
    getBooks,
    getBookById,
    createBook,
    updateBook,
    deleteBook
} = require("../controllers/bookController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/", authMiddleware, getBooks);
router.get("/:id", authMiddleware, validateObjectId("id"), getBookById);

router.post("/", authMiddleware, adminMiddleware, createBook);
router.put("/:id", authMiddleware, adminMiddleware, validateObjectId("id"), updateBook);
router.delete("/:id", authMiddleware, adminMiddleware, validateObjectId("id"), deleteBook);

module.exports = router;
