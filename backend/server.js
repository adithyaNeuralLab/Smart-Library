const { env, validateEnv } = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const { getSystemConfig, ensureRolePermissions } = require("./services/configService");
const { syncOverdueBorrowings } = require("./utils/overdueHelper");
const { runAutomatedReminders } = require("./services/notificationService");
const { createBackupSnapshot } = require("./services/backupService");

const startServer = async () => {
    validateEnv();
    await connectDB();
    await Promise.all([getSystemConfig(), ensureRolePermissions()]).catch(() => {});

    await syncOverdueBorrowings().catch((err) => {
        console.error("Initial overdue sync failed:", err.message);
    });

    // Hourly overdue & notification sweep
    const reminderInterval = setInterval(() => {
        runAutomatedReminders().catch((err) => {
            console.error("Scheduled reminder sweep failed:", err.message);
        });
    }, 60 * 60 * 1000);
    reminderInterval.unref();

    // Daily automated database backup snapshot
    const backupInterval = setInterval(() => {
        createBackupSnapshot(null, "scheduled").catch((err) => {
            console.error("Scheduled backup failed:", err.message);
        });
    }, 24 * 60 * 60 * 1000);
    backupInterval.unref();

    app.listen(env.port, () => {
        console.log(`Smart Library Platform v3.0 running on http://localhost:${env.port}`);
    });
};

startServer();
