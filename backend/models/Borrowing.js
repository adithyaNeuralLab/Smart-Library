const mongoose = require("mongoose");

const borrowingSchema = new mongoose.Schema(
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

        branch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Branch",
            default: null
        },

        issueDate: {
            type: Date,
            default: Date.now
        },

        dueDate: {
            type: Date,
            required: true
        },

        returnDate: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: ["borrowed", "returned", "overdue"],
            default: "borrowed"
        },

        renewalCount: {
            type: Number,
            default: 0,
            min: 0
        },

        fineAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        finePaid: {
            type: Boolean,
            default: false
        },

        paymentRef: {
            type: String,
            default: ""
        },

        lastNotifiedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

borrowingSchema.index(
    { user: 1, book: 1 },
    {
        unique: true,
        partialFilterExpression: { status: { $in: ["borrowed", "overdue"] } }
    }
);

module.exports = mongoose.model("Borrowing", borrowingSchema);
