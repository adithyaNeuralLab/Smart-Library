const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const helmet = require("helmet");

const { env } = require("./config/env");
const { apiLimiter } = require("./middleware/rateLimiter");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const borrowingRoutes = require("./routes/borrowingRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const reservationRoutes = require("./routes/reservationRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

// Security headers (allow external HTTPS book cover images)
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https:", "http:"],
                connectSrc: ["'self'", ...env.corsOrigins]
            }
        }
    })
);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow same-origin / non-browser clients and configured origins
            if (!origin || env.corsOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(null, false);
        },
        credentials: true
    })
);

app.use(express.json({ limit: "100kb" }));
app.use("/api", apiLimiter);

// API Routes
app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "Smart Library API" });
});

app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/borrowings", borrowingRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/users", userRoutes);

// Resolve compiled frontend static directory (for standalone .exe or production)
const candidateStaticDirs = [
    path.join(path.dirname(process.execPath), "public"),
    path.resolve(__dirname, "public"),
    path.resolve(__dirname, "..", "frontend", "dist")
];

const staticDir = candidateStaticDirs.find((dir) =>
    fs.existsSync(path.join(dir, "index.html"))
);

if (staticDir && (env.serveStatic || env.nodeEnv === "production" || fs.existsSync(path.join(path.dirname(process.execPath), "public")))) {
    app.use(express.static(staticDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(staticDir, "index.html"));
    });
} else {
    app.get("/", (_req, res) => {
        res.json({ message: "Smart Library Backend is running!" });
    });
}

app.use("/api", notFoundHandler);
app.use(errorHandler);

module.exports = app;
