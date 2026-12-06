const mongoose = require("mongoose");

const grievanceSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        category: {
            type: String,
            enum: ["book_availability", "facility", "digital_access", "fine_dispute", "service_feedback", "other"],
            default: "other"
        },
        subject: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, required: true, maxlength: 2000 },
        serviceRating: { type: Number, min: 1, max: 5, default: 5 },
        status: {
            type: String,
            enum: ["open", "in_progress", "resolved", "closed"],
            default: "open"
        },
        adminResponse: { type: String, default: "" },
        resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        resolvedAt: { type: Date, default: null }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Grievance", grievanceSchema);
