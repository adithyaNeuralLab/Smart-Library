const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            maxlength: 254
        },

        password: {
            type: String,
            required: true
        },

        role: {
            type: String,
            enum: [
                "super_admin",
                "librarian",
                "assistant_librarian",
                "admin",
                "faculty",
                "student",
                "guest"
            ],
            default: "student"
        },

        favoriteCategory: {
            type: String,
            default: "",
            trim: true
        },

        department: {
            type: String,
            default: "CSE",
            trim: true
        },

        semester: {
            type: Number,
            min: 1,
            max: 8,
            default: 1
        },

        usn: {
            type: String,
            default: "",
            trim: true
        },

        phone: {
            type: String,
            default: "",
            trim: true
        },

        preferredLanguage: {
            type: String,
            enum: ["en", "kn"],
            default: "en"
        },

        isActive: {
            type: Boolean,
            default: true
        },

        emailVerified: {
            type: Boolean,
            default: false
        },

        verificationTokenHash: {
            type: String,
            default: null
        },

        resetPasswordTokenHash: {
            type: String,
            default: null
        },

        resetPasswordExpires: {
            type: Date,
            default: null
        },

        twoFactorEnabled: {
            type: Boolean,
            default: false
        },

        twoFactorSecret: {
            type: String,
            default: null
        },

        failedLoginAttempts: {
            type: Number,
            default: 0
        },

        lockUntil: {
            type: Date,
            default: null
        },

        loginHistory: [
            {
                ip: String,
                userAgent: String,
                suspicious: { type: Boolean, default: false },
                timestamp: { type: Date, default: Date.now }
            }
        ],

        wishlist: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Book"
            }
        ],

        // Gamification & reading analytics
        points: {
            type: Number,
            default: 0,
            min: 0
        },

        badges: [
            {
                type: String
            }
        ],

        readingStreak: {
            type: Number,
            default: 0,
            min: 0
        },

        monthlyGoal: {
            type: Number,
            default: 4,
            min: 1,
            max: 50
        },

        lastReadAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
