const mongoose = require("mongoose");

const procurementRequestSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        author: { type: String, required: true, trim: true },
        isbn: { type: String, default: "", trim: true },
        publisher: { type: String, default: "", trim: true },
        category: { type: String, default: "Programming", trim: true },
        department: { type: String, default: "CSE", trim: true },
        quantity: { type: Number, default: 1, min: 1 },
        estimatedPrice: { type: Number, default: 500, min: 0 },
        actualExpenditure: { type: Number, default: 0, min: 0 },
        justification: { type: String, default: "" },
        requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", default: null },
        poNumber: { type: String, default: "" },
        status: {
            type: String,
            enum: ["requested", "approved", "ordered", "received", "rejected"],
            default: "requested"
        },
        adminNotes: { type: String, default: "" },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ProcurementRequest", procurementRequestSchema);
