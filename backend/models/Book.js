const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        author: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        category: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },

        description: {
            type: String,
            default: "",
            maxlength: 2000
        },

        isbn: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
            set: (val) => {
                if (typeof val !== "string") return undefined;
                const trimmed = val.trim();
                return trimmed.length > 0 ? trimmed : undefined;
            }
        },

        publishedYear: {
            type: Number,
            min: 1000,
            max: 2100
        },

        price: {
            type: Number,
            default: 0,
            min: 0
        },

        rating: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },

        ratingCount: {
            type: Number,
            default: 0,
            min: 0
        },

        totalCopies: {
            type: Number,
            required: true,
            default: 1,
            min: 1
        },

        availableCopies: {
            type: Number,
            required: true,
            default: 1,
            min: 0
        },

        image: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

bookSchema.index({ title: "text", author: "text", category: "text" });

module.exports = mongoose.model("Book", bookSchema);
