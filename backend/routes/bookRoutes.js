const express = require("express");
const {
    getBooks,
    autocompleteBooks,
    getBookById,
    getBookQrCode,
    parseOcrMetadata,
    createBook,
    updateBook,
    deleteBook
} = require("../controllers/bookController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/", authMiddleware, getBooks);
router.get("/autocomplete", authMiddleware, autocompleteBooks);
router.post("/ocr-parse", authMiddleware, adminMiddleware, parseOcrMetadata);
router.get("/:id", authMiddleware, validateObjectId("id"), getBookById);
router.get("/:id/qr", authMiddleware, validateObjectId("id"), getBookQrCode);

router.post("/", authMiddleware, adminMiddleware, createBook);
router.put("/:id", authMiddleware, adminMiddleware, validateObjectId("id"), updateBook);
router.delete("/:id", authMiddleware, adminMiddleware, validateObjectId("id"), deleteBook);

module.exports = router;
