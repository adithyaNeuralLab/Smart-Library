const mongoose = require("mongoose");

const readingChallengeSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, default: "" },
        targetBooks: { type: Number, default: 5, min: 1 },
        pointsReward: { type: Number, default: 100, min: 10 },
        department: { type: String, default: "All" },
        endDate: { type: Date, required: true },
        participants: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
                progress: { type: Number, default: 0 },
                completed: { type: Boolean, default: false }
            }
        ]
    },
    { timestamps: true }
);

module.exports = mongoose.model("ReadingChallenge", readingChallengeSchema);
