const mongoose = require("mongoose");

const vtuSyllabusSchema = new mongoose.Schema(
    {
        scheme: { type: String, default: "2022 Scheme", trim: true },
        department: { type: String, required: true, trim: true },
        semester: { type: Number, required: true, min: 1, max: 8 },
        subjectCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
        subjectName: { type: String, required: true, trim: true },
        modules: [
            {
                number: Number,
                title: String,
                topics: [String]
            }
        ],
        recommendedBooks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
        referenceTitles: [{ type: String }]
    },
    { timestamps: true }
);

module.exports = mongoose.model("VTUSyllabus", vtuSyllabusSchema);
