const express = require("express");
const {
    borrowBook,
    returnBook,
    adminReturnBook,
    scanBorrowOrReturn,
    renewBook,
    waiveFine,
    getMyBorrowings,
    getAllBorrowings
} = require("../controllers/borrowingController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/my", authMiddleware, getMyBorrowings);
router.post("/scan-action", authMiddleware, scanBorrowOrReturn);
router.post("/:bookId", authMiddleware, validateObjectId("bookId"), borrowBook);
router.put("/:id/return", authMiddleware, validateObjectId("id"), returnBook);
router.put("/:id/renew", authMiddleware, validateObjectId("id"), renewBook);

router.get("/", authMiddleware, adminMiddleware, getAllBorrowings);
router.put("/:id/admin-return", authMiddleware, adminMiddleware, validateObjectId("id"), adminReturnBook);
router.put("/:id/waive-fine", authMiddleware, adminMiddleware, validateObjectId("id"), waiveFine);

module.exports = router;
