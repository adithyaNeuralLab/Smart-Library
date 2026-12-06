const mongoose = require("mongoose");

const branchSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        campus: { type: String, default: "Main Campus", trim: true },
        section: { type: String, default: "General Reference", trim: true },
        department: { type: String, default: "All", trim: true },
        contactEmail: { type: String, default: "" },
        isActive: { type: Boolean, default: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Branch", branchSchema);
