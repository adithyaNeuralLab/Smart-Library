const mongoose = require("mongoose");

const libraryEventSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        type: {
            type: String,
            enum: ["exhibition", "reading_club", "author_session", "workshop", "competition"],
            default: "workshop"
        },
        description: { type: String, default: "" },
        venue: { type: String, default: "Central Library Auditorium" },
        eventDate: { type: Date, required: true },
        capacity: { type: Number, default: 100, min: 1 },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }]
    },
    { timestamps: true }
);

module.exports = mongoose.model("LibraryEvent", libraryEventSchema);
