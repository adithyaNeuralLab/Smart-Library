const AuditLog = require("../models/AuditLog");

/**
 * Persists an administrative or security event to the AuditLog collection.
 */
const recordAudit = async ({ req, actorId, actorEmail, actorRole, action, targetType = "", targetId = "", details = {} }) => {
    try {
        await AuditLog.create({
            actor: actorId || req?.user?.userId || null,
            actorEmail: actorEmail || req?.user?.email || "system",
            actorRole: actorRole || req?.user?.role || "system",
            action,
            targetType,
            targetId: targetId ? String(targetId) : "",
            details,
            ip: req?.ip || req?.headers?.["x-forwarded-for"] || ""
        });
    } catch {
        // Audit logging must never crash primary business flow
    }
};

module.exports = { recordAudit };
