const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        borrowing: { type: mongoose.Schema.Types.ObjectId, ref: "Borrowing", required: true },
        amount: { type: Number, required: true, min: 0 },
        gateway: {
            type: String,
            enum: ["razorpay", "sandbox", "cash_waiver"],
            default: "sandbox"
        },
        gatewayOrderId: { type: String, default: "" },
        gatewayPaymentId: { type: String, default: "" },
        receiptNumber: { type: String, required: true, unique: true },
        status: {
            type: String,
            enum: ["pending", "paid", "failed"],
            default: "pending"
        },
        paidAt: { type: Date, default: null }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
