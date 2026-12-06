const SystemConfig = require("../models/SystemConfig");
const RolePermission = require("../models/RolePermission");
const { DEFAULT_ROLE_PERMISSIONS } = require("../middleware/permissionMiddleware");
const { env } = require("../config/env");

const DEFAULT_CATEGORIES = [
    "Programming",
    "Data Science",
    "Machine Learning",
    "Artificial Intelligence",
    "Database",
    "Networking",
    "Cloud Computing",
    "Cyber Security",
    "Fiction",
    "Self Help",
    "Web Development",
    "Java",
    "Operating Systems",
    "Software Engineering"
];

/**
 * Ensures the singleton SystemConfig document exists and returns it.
 */
const getSystemConfig = async () => {
    let config = await SystemConfig.findOne({ key: "global" });
    if (!config) {
        config = await SystemConfig.create({
            key: "global",
            dailyFineAmount: env.dailyFineAmount,
            categories: DEFAULT_CATEGORIES
        });
    }
    return config;
};

/**
 * Seeds default RolePermission rows if absent.
 */
const ensureRolePermissions = async () => {
    const count = await RolePermission.countDocuments();
    if (count > 0) return;

    const docs = Object.entries(DEFAULT_ROLE_PERMISSIONS).map(([role, permissions]) => ({
        role,
        permissions,
        description: `Default permissions for ${role.replace("_", " ")}`
    }));
    await RolePermission.insertMany(docs);
};

module.exports = {
    DEFAULT_CATEGORIES,
    getSystemConfig,
    ensureRolePermissions
};
