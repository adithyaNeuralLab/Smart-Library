const mongoose = require("mongoose");

const backupRecordSchema = new mongoose.Schema(
    {
        filename: { type: String, required: true },
        sizeBytes: { type: Number, default: 0 },
        collectionsCount: { type: Number, default: 0 },
        recordCount: { type: Number, default: 0 },
        type: { type: String, enum: ["manual", "scheduled"], default: "manual" },
        triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        status: { type: String, enum: ["completed", "failed"], default: "completed" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("BackupRecord", backupRecordSchema);
