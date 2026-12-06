const mongoose = require("mongoose");

const vendorSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, default: "", trim: true },
        phone: { type: String, default: "", trim: true },
        address: { type: String, default: "", trim: true },
        gstNumber: { type: String, default: "", trim: true },
        isActive: { type: Boolean, default: true }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Vendor", vendorSchema);
