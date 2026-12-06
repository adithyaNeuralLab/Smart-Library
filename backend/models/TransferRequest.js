const mongoose = require("mongoose");

const transferRequestSchema = new mongoose.Schema(
    {
        book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
        fromBranch: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true },
        toBranch: { type: mongoose.Schema.Types.ObjectId, ref: "Branch", required: true },
        quantity: { type: Number, default: 1, min: 1 },
        status: {
            type: String,
            enum: ["pending", "approved", "in_transit", "completed", "rejected"],
            default: "pending"
        },
        requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        notes: { type: String, default: "" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("TransferRequest", transferRequestSchema);
