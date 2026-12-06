const { env, validateEnv } = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const { syncOverdueBorrowings } = require("./utils/overdueHelper");

const startServer = async () => {
    validateEnv();
    await connectDB();

    // Sync overdue borrowings on startup and periodically every hour
    await syncOverdueBorrowings().catch((err) => {
        console.error("Initial overdue sync failed:", err.message);
    });

    const interval = setInterval(() => {
        syncOverdueBorrowings().catch((err) => {
            console.error("Scheduled overdue sync failed:", err.message);
        });
    }, 60 * 60 * 1000);
    interval.unref();

    app.listen(env.port, () => {
        console.log(`Smart Library server running on http://localhost:${env.port}`);
    });
};

startServer();
