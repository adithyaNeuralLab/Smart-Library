const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
        type: {
            type: String,
            enum: ["due_soon", "overdue", "fine_reminder", "reservation_ready", "new_arrival", "suggestion", "system"],
            default: "system"
        },
        channel: {
            type: String,
            enum: ["in_app", "email", "sms", "whatsapp"],
            default: "in_app"
        },
        title: { type: String, required: true },
        message: { type: String, required: true },
        read: { type: Boolean, default: false },
        deliveryStatus: {
            type: String,
            enum: ["delivered", "queued", "simulated", "failed"],
            default: "delivered"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);
