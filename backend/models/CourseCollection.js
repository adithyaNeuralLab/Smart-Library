const mongoose = require("mongoose");

const courseCollectionSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        courseCode: { type: String, required: true, uppercase: true, trim: true },
        department: { type: String, default: "CSE", trim: true },
        semester: { type: Number, default: 4, min: 1, max: 8 },
        description: { type: String, default: "" },
        faculty: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        books: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }]
    },
    { timestamps: true }
);

module.exports = mongoose.model("CourseCollection", courseCollectionSchema);
