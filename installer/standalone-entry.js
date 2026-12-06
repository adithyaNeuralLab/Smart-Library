const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { exec } = require("child_process");

const execDir = path.dirname(process.execPath);
const envPath = path.join(execDir, ".env");

// Auto-generate secure .env on first launch if missing
if (!fs.existsSync(envPath)) {
    const generatedSecret = crypto.randomBytes(32).toString("hex");
    const defaultEnv = [
        "PORT=5000",
        "NODE_ENV=production",
        "SERVE_STATIC=true",
        "MONGO_URI=mongodb://127.0.0.1:27017/smartlibrary",
        `JWT_SECRET=${generatedSecret}`,
        "CORS_ORIGIN=http://localhost:5000",
        "DAILY_FINE_AMOUNT=10",
        "BORROW_DAYS=14",
        "MAX_ACTIVE_BORROWINGS=5",
        ""
    ].join("\n");
    fs.writeFileSync(envPath, defaultEnv, "utf8");
    console.log(`Created initial configuration at ${envPath}`);
}

process.env.SERVE_STATIC = "true";
if (!process.env.NODE_ENV) {
    process.env.NODE_ENV = "production";
}

const { env, validateEnv } = require("../backend/config/env");
const connectDB = require("../backend/config/db");
const app = require("../backend/app");
const { syncOverdueBorrowings } = require("../backend/utils/overdueHelper");

const openBrowser = (url) => {
    if (process.argv.includes("--no-browser")) return;
    if (process.platform === "win32") {
        exec(`start "" "${url}"`);
    }
};

const startStandalone = async () => {
    try {
        validateEnv();
        await connectDB();

        await syncOverdueBorrowings().catch(() => {});

        const interval = setInterval(() => {
            syncOverdueBorrowings().catch(() => {});
        }, 60 * 60 * 1000);
        interval.unref();

        const server = app.listen(env.port, () => {
            const url = `http://localhost:${env.port}`;
            console.log(`Smart Library standalone server running at ${url}`);
            console.log("Press Ctrl+C to stop the server.");
            openBrowser(url);
        });

        process.on("SIGINT", () => {
            server.close(() => process.exit(0));
        });
    } catch (error) {
        console.error("Failed to start Smart Library:", error.message);
        process.exit(1);
    }
};

startStandalone();
