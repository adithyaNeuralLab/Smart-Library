const mongoose = require("mongoose");

const digitalResourceSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 200 },
        author: { type: String, required: true, trim: true, maxlength: 150 },
        category: { type: String, required: true, trim: true },
        type: {
            type: String,
            enum: ["ebook", "pdf", "research_paper", "journal", "notes"],
            default: "pdf"
        },
        subjectCode: { type: String, default: "", trim: true },
        department: { type: String, default: "All", trim: true },
        description: { type: String, default: "", maxlength: 2000 },
        fileName: { type: String, default: "" },
        filePath: { type: String, default: "" },
        fileSize: { type: Number, default: 0 },
        mimeType: { type: String, default: "application/pdf" },
        allowDownload: { type: Boolean, default: true },
        allowedRoles: {
            type: [String],
            default: ["student", "faculty", "librarian", "assistant_librarian", "admin", "super_admin"]
        },
        extractedText: { type: String, default: "" },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        downloads: { type: Number, default: 0 },
        bookmarks: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
                page: { type: Number, default: 1 },
                note: { type: String, default: "" },
                createdAt: { type: Date, default: Date.now }
            }
        ],
        annotations: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
                page: { type: Number, default: 1 },
                highlight: { type: String, default: "" },
                comment: { type: String, default: "" },
                createdAt: { type: Date, default: Date.now }
            }
        ],
        progress: [
            {
                user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
                currentPage: { type: Number, default: 1 },
                totalPages: { type: Number, default: 1 },
                percent: { type: Number, default: 0 },
                updatedAt: { type: Date, default: Date.now }
            }
        ]
    },
    { timestamps: true }
);

digitalResourceSchema.index({ title: "text", author: "text", extractedText: "text", subjectCode: "text" });

module.exports = mongoose.model("DigitalResource", digitalResourceSchema);
