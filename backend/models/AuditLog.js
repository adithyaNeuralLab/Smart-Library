const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        actorEmail: { type: String, default: "system" },
        actorRole: { type: String, default: "system" },
        action: { type: String, required: true, index: true },
        targetType: { type: String, default: "" },
        targetId: { type: String, default: "" },
        details: { type: mongoose.Schema.Types.Mixed, default: {} },
        ip: { type: String, default: "" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("AuditLog", auditLogSchema);
