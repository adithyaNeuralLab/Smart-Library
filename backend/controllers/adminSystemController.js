const fs = require("fs");
const path = require("path");
const AuditLog = require("../models/AuditLog");
const RolePermission = require("../models/RolePermission");
const BackupRecord = require("../models/BackupRecord");
const Borrowing = require("../models/Borrowing");
const Book = require("../models/Book");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const { env } = require("../config/env");
const { getSystemConfig, ensureRolePermissions } = require("../services/configService");
const { createBackupSnapshot, restoreBackupSnapshot, getSystemHealth } = require("../services/backupService");
const { getPredictiveIntelligence } = require("../services/predictiveService");
const { runAutomatedReminders } = require("../services/notificationService");
const { recordAudit } = require("../utils/auditLogger");

const getConfig = async (_req, res, next) => {
    try {
        const config = await getSystemConfig();
        res.json(config);
    } catch (error) {
        next(error);
    }
};

const updateConfig = async (req, res, next) => {
    try {
        const config = await getSystemConfig();
        const allowedKeys = [
            "borrowingLimitsByRole",
            "loanDaysByRole",
            "renewalDays",
            "maxRenewals",
            "dailyFineAmount",
            "gracePeriodDays",
            "maxFineLimit",
            "holidays",
            "operatingHours",
            "academicCalendar",
            "categories",
            "notificationTemplates",
            "lockoutMaxAttempts",
            "lockoutMinutes"
        ];
        for (const key of allowedKeys) {
            if (req.body[key] !== undefined) {
                config[key] = req.body[key];
            }
        }
        await config.save();
        await recordAudit({ req, action: "SYSTEM_CONFIG_UPDATED", targetType: "SystemConfig", targetId: "global" });
        res.json({ message: "System configuration saved", config });
    } catch (error) {
        next(error);
    }
};

const listRolePermissions = async (_req, res, next) => {
    try {
        await ensureRolePermissions();
        const roles = await RolePermission.find().sort({ role: 1 });
        res.json(roles);
    } catch (error) {
        next(error);
    }
};

const updateRolePermissions = async (req, res, next) => {
    try {
        const permissions = Array.isArray(req.body.permissions) ? req.body.permissions : [];
        const doc = await RolePermission.findOneAndUpdate(
            { role: req.params.role },
            { $set: { permissions } },
            { returnDocument: "after", upsert: true }
        );
        await recordAudit({
            req,
            action: "ROLE_PERMISSIONS_UPDATED",
            targetType: "RolePermission",
            targetId: req.params.role,
            details: { permissionsCount: permissions.length }
        });
        res.json({ message: "Role permissions updated", rolePermission: doc });
    } catch (error) {
        next(error);
    }
};

const listAuditLogs = async (req, res, next) => {
    try {
        const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 100));
        const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit);
        res.json(logs);
    } catch (error) {
        next(error);
    }
};

const triggerBackups = async (req, res, next) => {
    try {
        const { record } = await createBackupSnapshot(req.user.userId, "manual");
        await recordAudit({ req, action: "BACKUP_CREATED", targetType: "BackupRecord", targetId: record._id });
        res.status(201).json({ message: "Database backup created", backup: record });
    } catch (error) {
        next(error);
    }
};

const listBackups = async (_req, res, next) => {
    try {
        const [backups, health] = await Promise.all([
            BackupRecord.find().populate("triggeredBy", "name email").sort({ createdAt: -1 }).limit(25),
            getSystemHealth()
        ]);
        res.json({ backups, health });
    } catch (error) {
        next(error);
    }
};

const downloadBackup = async (req, res, next) => {
    try {
        const safeName = path.basename(String(req.params.filename || ""));
        const filePath = path.join(env.backupDir, safeName);
        if (!safeName.endsWith(".json") || !fs.existsSync(filePath)) {
            return res.status(404).json({ message: "Backup file not found" });
        }
        return res.download(filePath, safeName);
    } catch (error) {
        next(error);
    }
};

const restoreBackup = async (req, res, next) => {
    try {
        const result = await restoreBackupSnapshot(req.params.filename);
        await recordAudit({
            req,
            action: "BACKUP_RESTORED",
            targetType: "BackupRecord",
            targetId: result.filename,
            details: result
        });
        res.json({ message: `Restored ${result.restoredRecords} records from ${result.filename}`, ...result });
    } catch (error) {
        next(error);
    }
};

const getPredictiveReport = async (_req, res, next) => {
    try {
        const data = await getPredictiveIntelligence();
        res.json(data);
    } catch (error) {
        next(error);
    }
};

const triggerReminders = async (req, res, next) => {
    try {
        const result = await runAutomatedReminders();
        await recordAudit({ req, action: "AUTOMATED_REMINDERS_SENT", details: result });
        res.json({ message: "Automated notification sweep completed", ...result });
    } catch (error) {
        next(error);
    }
};

/**
 * Custom date-range & department-wise reporting endpoint supporting JSON & Excel XML export.
 */
const getAdvancedReport = async (req, res, next) => {
    try {
        const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();

        const [borrowings, books, transactions] = await Promise.all([
            Borrowing.find({ issueDate: { $gte: startDate, $lte: endDate } })
                .populate("user", "name department semester role")
                .populate("book", "title category price"),
            Book.find(),
            Transaction.find({ status: "paid", paidAt: { $gte: startDate, $lte: endDate } })
        ]);

        const deptMap = new Map();
        const semesterMap = new Map();
        for (const b of borrowings) {
            const dept = b.user?.department || "General";
            const sem = `Sem ${b.user?.semester || 1}`;
            deptMap.set(dept, (deptMap.get(dept) || 0) + 1);
            semesterMap.set(sem, (semesterMap.get(sem) || 0) + 1);
        }

        const fineCollected = transactions.reduce((sum, t) => sum + (t.amount || 0), 0);
        const inventoryValuation = books.reduce((sum, b) => sum + (b.price || 0) * (b.totalCopies || 1), 0);

        res.json({
            period: { startDate, endDate },
            totalBorrowingsInPeriod: borrowings.length,
            fineCollected,
            inventoryValuation,
            departmentBorrowings: [...deptMap.entries()].map(([department, count]) => ({ department, count })),
            semesterUsage: [...semesterMap.entries()].map(([semester, count]) => ({ semester, count })),
            totalMembers: await User.countDocuments()
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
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
};
