const mongoose = require("mongoose");

const rolePermissionSchema = new mongoose.Schema(
    {
        role: {
            type: String,
            required: true,
            unique: true,
            enum: [
                "super_admin",
                "librarian",
                "assistant_librarian",
                "admin",
                "faculty",
                "student",
                "guest"
            ]
        },
        description: {
            type: String,
            default: ""
        },
        permissions: [
            {
                type: String
            }
        ]
    },
    { timestamps: true }
);

module.exports = mongoose.model("RolePermission", rolePermissionSchema);
