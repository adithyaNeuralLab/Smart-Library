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

        publisher: {
            type: String,
            default: "",
            trim: true,
            maxlength: 120
        },

        edition: {
            type: String,
            default: "",
            trim: true,
            maxlength: 50
        },

        language: {
            type: String,
            default: "English",
            trim: true,
            maxlength: 40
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
        },

        // Hardware / Inventory / Multi-Branch metadata
        rfidTag: {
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

        branch: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Branch",
            default: null
        },

        branchName: {
            type: String,
            default: "Central Library",
            trim: true
        },

        shelfLocation: {
            aisle: { type: String, default: "A1" },
            rack: { type: String, default: "R1" },
            shelf: { type: String, default: "S1" }
        },

        condition: {
            type: String,
            enum: ["new", "good", "fair", "damaged", "lost"],
            default: "good"
        },

        tags: [{ type: String, trim: true }],

        vtuSubjectCodes: [{ type: String, trim: true }],

        maintenanceHistory: [
            {
                date: { type: Date, default: Date.now },
                action: String,
                notes: String,
                by: String
            }
        ]
    },
    {
        timestamps: true
    }
);

bookSchema.index({ title: "text", author: "text", category: "text", description: "text", publisher: "text" });

module.exports = mongoose.model("Book", bookSchema);
