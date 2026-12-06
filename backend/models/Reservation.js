const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        book: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Book",
            required: true
        },

        status: {
            type: String,
            enum: ["waiting", "ready", "fulfilled", "cancelled"],
            default: "waiting"
        },

        priority: {
            type: Number,
            default: 1 // 2 for faculty, 1 for student/guest
        },

        notifiedAt: {
            type: Date,
            default: null
        },

        expiresAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

reservationSchema.index(
    { user: 1, book: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["waiting", "ready"] } }
    }
);

module.exports = mongoose.model("Reservation", reservationSchema);
