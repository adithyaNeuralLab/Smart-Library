const mongoose = require("mongoose");

const inventoryAuditSchema = new mongoose.Schema(
    {
        branchName: { type: String, default: "Central Library" },
        conductedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        method: { type: String, enum: ["rfid", "qr", "manual"], default: "rfid" },
        totalExpected: { type: Number, default: 0 },
        totalVerified: { type: Number, default: 0 },
        missingBookIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
        damagedBookIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
        notes: { type: String, default: "" }
    },
    { timestamps: true }
);

module.exports = mongoose.model("InventoryAudit", inventoryAuditSchema);
