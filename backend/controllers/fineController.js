const crypto = require("crypto");
const Borrowing = require("../models/Borrowing");
const Transaction = require("../models/Transaction");
const { env } = require("../config/env");
const { syncOverdueBorrowings } = require("../utils/overdueHelper");
const { recordAudit } = require("../utils/auditLogger");

const getMyFinesAndTransactions = async (req, res, next) => {
    try {
        await syncOverdueBorrowings(req.user.userId);

        const [unpaidBorrowings, transactions] = await Promise.all([
            Borrowing.find({
                user: req.user.userId,
                fineAmount: { $gt: 0 },
                finePaid: false
            }).populate("book", "title author"),
            Transaction.find({ user: req.user.userId })
                .populate({ path: "borrowing", populate: { path: "book", select: "title" } })
                .sort({ createdAt: -1 })
        ]);

        const totalDue = unpaidBorrowings.reduce((sum, b) => sum + (b.fineAmount || 0), 0);

        res.json({
            totalDue,
            unpaidBorrowings,
            transactions,
            razorpayConfigured: Boolean(env.razorpayKeyId && env.razorpayKeySecret)
        });
    } catch (error) {
        next(error);
    }
};

const createPaymentOrder = async (req, res, next) => {
    try {
        const borrowing = await Borrowing.findOne({
            _id: req.params.borrowingId,
            user: req.user.userId
        });
        if (!borrowing) return res.status(404).json({ message: "Borrowing record not found" });
        if (borrowing.finePaid || borrowing.fineAmount <= 0) {
            return res.status(400).json({ message: "No unpaid fine on this borrowing." });
        }

        const gatewayOrderId = `order_sl_${crypto.randomBytes(8).toString("hex")}`;
        const receiptNumber = `RCPT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

        const tx = await Transaction.create({
            user: req.user.userId,
            borrowing: borrowing._id,
            amount: borrowing.fineAmount,
            gateway: env.razorpayKeyId ? "razorpay" : "sandbox",
            gatewayOrderId,
            receiptNumber,
            status: "pending"
        });

        res.status(201).json({
            transactionId: tx._id,
            orderId: gatewayOrderId,
            amountPaise: borrowing.fineAmount * 100,
            amount: borrowing.fineAmount,
            currency: "INR",
            keyId: env.razorpayKeyId || "rzp_sandbox_demo",
            receiptNumber
        });
    } catch (error) {
        next(error);
    }
};

const verifyPayment = async (req, res, next) => {
    try {
        const { transactionId, gatewayPaymentId, razorpayOrderId, razorpaySignature } = req.body;

        const tx = await Transaction.findOne({ _id: transactionId, user: req.user.userId });
        if (!tx) return res.status(404).json({ message: "Transaction not found" });
        if (tx.status === "paid") {
            return res.json({ message: "Payment already verified", transaction: tx });
        }

        // Real Razorpay HMAC verification when live secret is configured
        if (tx.gateway === "razorpay" && env.razorpayKeySecret) {
            const expected = crypto
                .createHmac("sha256", env.razorpayKeySecret)
                .update(`${razorpayOrderId}|${gatewayPaymentId}`)
                .digest("hex");
            if (expected !== razorpaySignature) {
                tx.status = "failed";
                await tx.save();
                return res.status(400).json({ message: "Payment signature verification failed" });
            }
        }

        tx.gatewayPaymentId = gatewayPaymentId || `pay_sl_${crypto.randomBytes(6).toString("hex")}`;
        tx.status = "paid";
        tx.paidAt = new Date();
        await tx.save();

        await Borrowing.findByIdAndUpdate(tx.borrowing, {
            $set: { finePaid: true, paymentRef: tx.receiptNumber }
        });

        await recordAudit({
            req,
            action: "FINE_PAID_ONLINE",
            targetType: "Transaction",
            targetId: tx._id,
            details: { amount: tx.amount, receiptNumber: tx.receiptNumber }
        });

        res.json({ message: "Fine payment successful! Receipt generated.", transaction: tx });
    } catch (error) {
        next(error);
    }
};

const getReceipt = async (req, res, next) => {
    try {
        const tx = await Transaction.findOne({
            receiptNumber: req.params.receiptNumber
        })
            .populate("user", "name email department usn")
            .populate({ path: "borrowing", populate: { path: "book", select: "title author isbn" } });

        if (!tx) return res.status(404).json({ message: "Receipt not found" });
        if (
            String(tx.user?._id) !== req.user.userId &&
            !["super_admin", "admin", "librarian"].includes(req.user.role)
        ) {
            return res.status(403).json({ message: "Not authorized to view this receipt" });
        }
        res.json(tx);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getMyFinesAndTransactions,
    createPaymentOrder,
    verifyPayment,
    getReceipt
};
