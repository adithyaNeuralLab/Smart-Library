const express = require("express");
const {
    getMyFinesAndTransactions,
    createPaymentOrder,
    verifyPayment,
    getReceipt
} = require("../controllers/fineController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/my", authMiddleware, getMyFinesAndTransactions);
router.post("/create-order/:borrowingId", authMiddleware, validateObjectId("borrowingId"), createPaymentOrder);
router.post("/verify", authMiddleware, verifyPayment);
router.get("/receipt/:receiptNumber", authMiddleware, getReceipt);

module.exports = router;
