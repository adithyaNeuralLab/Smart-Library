const STAFF_ROLES = new Set(["super_admin", "librarian", "assistant_librarian", "admin"]);

const adminMiddleware = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
    }

    if (!STAFF_ROLES.has(req.user.role)) {
        return res.status(403).json({ message: "Staff or Admin access required" });
    }

    next();
};

module.exports = adminMiddleware;
