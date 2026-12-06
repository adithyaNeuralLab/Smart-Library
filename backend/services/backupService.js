const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const { env } = require("../config/env");
const BackupRecord = require("../models/BackupRecord");
const User = require("../models/User");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");
const DigitalResource = require("../models/DigitalResource");
const Branch = require("../models/Branch");
const VTUSyllabus = require("../models/VTUSyllabus");
const Transaction = require("../models/Transaction");
const SystemConfig = require("../models/SystemConfig");

const BACKUP_COLLECTIONS = {
    users: User,
    books: Book,
    borrowings: Borrowing,
    reviews: Review,
    reservations: Reservation,
    digitalResources: DigitalResource,
    branches: Branch,
    vtuSyllabus: VTUSyllabus,
    transactions: Transaction,
    systemConfig: SystemConfig
};

const ensureBackupDir = () => {
    if (!fs.existsSync(env.backupDir)) {
        fs.mkdirSync(env.backupDir, { recursive: true });
    }
};

/**
 * Exports all primary collections into a timestamped JSON snapshot.
 */
const createBackupSnapshot = async (userId = null, type = "manual") => {
    ensureBackupDir();
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `smartlibrary-backup-${timestamp}.json`;
    const filePath = path.join(env.backupDir, filename);

    const payload = {};
    let recordCount = 0;

    for (const [key, Model] of Object.entries(BACKUP_COLLECTIONS)) {
        const docs = await Model.find().lean();
        payload[key] = docs;
        recordCount += docs.length;
    }

    const serialized = JSON.stringify({ createdAt: new Date(), data: payload }, null, 2);
    fs.writeFileSync(filePath, serialized, "utf8");

    const stats = fs.statSync(filePath);
    const record = await BackupRecord.create({
        filename,
        sizeBytes: stats.size,
        collectionsCount: Object.keys(BACKUP_COLLECTIONS).length,
        recordCount,
        type,
        triggeredBy: userId,
        status: "completed"
    });

    return { record, filePath };
};

/**
 * Validates backup filename against path traversal and restores non-empty collections.
 */
const restoreBackupSnapshot = async (filename) => {
    const safeName = path.basename(String(filename || ""));
    const filePath = path.join(env.backupDir, safeName);
    if (!safeName.endsWith(".json") || !fs.existsSync(filePath)) {
        throw new Error("Backup file not found");
    }

    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const data = parsed?.data || {};
    let restoredRecords = 0;

    for (const [key, Model] of Object.entries(BACKUP_COLLECTIONS)) {
        const docs = data[key];
        if (Array.isArray(docs)) {
            await Model.deleteMany({});
            if (docs.length > 0) {
                await Model.insertMany(docs, { ordered: false });
                restoredRecords += docs.length;
            }
        }
    }

    return { filename: safeName, restoredRecords };
};

const getSystemHealth = async () => {
    const mem = process.memoryUsage();
    return {
        status: mongoose.connection.readyState === 1 ? "healthy" : "degraded",
        dbState: mongoose.connection.readyState,
        uptimeSeconds: Math.round(process.uptime()),
        memoryMB: {
            rss: Math.round(mem.rss / 1024 / 1024),
            heapUsed: Math.round(mem.heapUsed / 1024 / 1024)
        },
        nodeVersion: process.version,
        timestamp: new Date()
    };
};

module.exports = {
    createBackupSnapshot,
    restoreBackupSnapshot,
    getSystemHealth
};
