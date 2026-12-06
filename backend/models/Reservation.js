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

        notifiedAt: {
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
