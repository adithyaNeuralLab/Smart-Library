const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");

const candidateEnvPaths = [
    path.join(path.dirname(process.execPath), ".env"),
    path.resolve(__dirname, "..", ".env"),
    path.resolve(process.cwd(), ".env")
];

for (const envPath of candidateEnvPaths) {
    if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath });
        break;
    }
}

const parseOrigins = (raw) => {
    if (!raw || typeof raw !== "string") {
        return ["http://localhost:5173", "http://localhost:5000"];
    }
    return raw
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
};

const baseDataDir = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : fs.existsSync(path.join(path.dirname(process.execPath), "public"))
    ? path.dirname(process.execPath)
    : path.resolve(__dirname, "..");

const env = {
    nodeEnv: process.env.NODE_ENV || "development",
    port: Number(process.env.PORT) || 5000,
    mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartlibrary",
    jwtSecret: process.env.JWT_SECRET || "",
    refreshSecret: process.env.REFRESH_SECRET || (process.env.JWT_SECRET ? `${process.env.JWT_SECRET}_refresh` : ""),
    corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
    dailyFineAmount: Math.max(0, Number(process.env.DAILY_FINE_AMOUNT) || 10),
    borrowDays: Math.max(1, Number(process.env.BORROW_DAYS) || 14),
    maxActiveBorrowings: Math.max(1, Number(process.env.MAX_ACTIVE_BORROWINGS) || 5),
    serveStatic: process.env.SERVE_STATIC === "true",
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
    razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
    uploadDir: path.join(baseDataDir, "uploads", "digital"),
    backupDir: path.join(baseDataDir, "backups")
};

const validateEnv = () => {
    if (!env.jwtSecret || env.jwtSecret.length < 16) {
        if (env.nodeEnv === "production") {
            throw new Error("JWT_SECRET must be set to at least 16 characters in production.");
        }
        if (!env.jwtSecret) {
            throw new Error("JWT_SECRET is missing. Please configure backend/.env.");
        }
    }
};

module.exports = { env, validateEnv };
