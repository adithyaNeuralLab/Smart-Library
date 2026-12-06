const express = require("express");
const {
    getConfig,
    updateConfig,
    listRolePermissions,
    updateRolePermissions,
    listAuditLogs,
    triggerBackups,
    listBackups,
    downloadBackup,
    restoreBackup,
    getPredictiveReport,
    triggerReminders,
    getAdvancedReport
} = require("../controllers/adminSystemController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/config", authMiddleware, getConfig);
router.put("/config", authMiddleware, adminMiddleware, updateConfig);

router.get("/roles", authMiddleware, adminMiddleware, listRolePermissions);
router.put("/roles/:role", authMiddleware, adminMiddleware, updateRolePermissions);

router.get("/audit-logs", authMiddleware, adminMiddleware, listAuditLogs);
router.get("/backups", authMiddleware, adminMiddleware, listBackups);
router.post("/backups", authMiddleware, adminMiddleware, triggerBackups);
router.get("/backups/:filename/download", authMiddleware, adminMiddleware, downloadBackup);
router.post("/backups/:filename/restore", authMiddleware, adminMiddleware, restoreBackup);

router.get("/predictive", authMiddleware, adminMiddleware, getPredictiveReport);
router.post("/reminders/run", authMiddleware, adminMiddleware, triggerReminders);
router.get("/reports", authMiddleware, adminMiddleware, getAdvancedReport);

module.exports = router;
