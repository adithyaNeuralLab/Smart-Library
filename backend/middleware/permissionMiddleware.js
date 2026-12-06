const RolePermission = require("../models/RolePermission");

const DEFAULT_ROLE_PERMISSIONS = {
    super_admin: [
        "books:manage", "borrowings:manage", "users:manage", "roles:manage",
        "analytics:view", "procurement:manage", "inventory:audit", "branches:manage",
        "digital:upload", "events:manage", "grievances:manage", "backups:manage",
        "config:manage", "audit:view", "reports:export"
    ],
    admin: [
        "books:manage", "borrowings:manage", "users:manage", "analytics:view",
        "procurement:manage", "inventory:audit", "branches:manage", "digital:upload",
        "events:manage", "grievances:manage", "backups:manage", "config:manage",
        "audit:view", "reports:export"
    ],
    librarian: [
        "books:manage", "borrowings:manage", "analytics:view", "procurement:manage",
        "inventory:audit", "branches:manage", "digital:upload", "events:manage",
        "grievances:manage", "reports:export"
    ],
    assistant_librarian: [
        "books:manage", "borrowings:manage", "inventory:audit", "digital:upload", "events:manage"
    ],
    faculty: [
        "books:borrow", "digital:read", "digital:upload", "procurement:request", "collections:manage"
    ],
    student: [
        "books:borrow", "digital:read", "procurement:request", "events:register", "grievances:submit"
    ],
    guest: ["books:view", "digital:read"]
};

const requirePermission = (permission) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ message: "Authentication required" });
            }
            if (req.user.role === "super_admin" || req.user.role === "admin") {
                return next();
            }

            const roleDoc = await RolePermission.findOne({ role: req.user.role });
            const perms = roleDoc?.permissions || DEFAULT_ROLE_PERMISSIONS[req.user.role] || [];
            if (!perms.includes(permission)) {
                return res.status(403).json({ message: `Missing permission: ${permission}` });
            }
            next();
        } catch (error) {
            next(error);
        }
    };
};

module.exports = {
    DEFAULT_ROLE_PERMISSIONS,
    requirePermission
};
