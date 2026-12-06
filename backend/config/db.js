const mongoose = require("mongoose");
const { env } = require("./env");

/**
 * Connects to MongoDB using configured MONGO_URI.
 * @param {string} [uri] Optional override URI (used in tests).
 */
const connectDB = async (uri = env.mongoUri) => {
    try {
        await mongoose.connect(uri);
        if (env.nodeEnv !== "test") {
            console.log("MongoDB connected successfully");
        }
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        if (env.nodeEnv !== "test") {
            process.exit(1);
        }
        throw error;
    }
};

module.exports = connectDB;
