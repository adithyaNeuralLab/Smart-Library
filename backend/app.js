const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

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
const aiRoutes = require("./routes/aiRoutes");
const digitalRoutes = require("./routes/digitalRoutes");
const fineRoutes = require("./routes/fineRoutes");
const gamificationRoutes = require("./routes/gamificationRoutes");
const procurementRoutes = require("./routes/procurementRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const branchRoutes = require("./routes/branchRoutes");
const syllabusRoutes = require("./routes/syllabusRoutes");
const eventGrievanceRoutes = require("./routes/eventGrievanceRoutes");
const adminSystemRoutes = require("./routes/adminSystemRoutes");

const app = express();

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
            if (!origin || env.corsOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(null, false);
        },
        credentials: true
    })
);

app.use(cookieParser());
app.use(express.json({ limit: "250kb" }));
app.use("/api", apiLimiter);

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "Smart Library Platform API v3.0" });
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
app.use("/api/ai", aiRoutes);
app.use("/api/digital", digitalRoutes);
app.use("/api/fines", fineRoutes);
app.use("/api/gamification", gamificationRoutes);
app.use("/api/procurement", procurementRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/syllabus", syllabusRoutes);
app.use("/api/community", eventGrievanceRoutes);
app.use("/api/system", adminSystemRoutes);

const candidateStaticDirs = [
    path.join(path.dirname(process.execPath), "public"),
    path.resolve(__dirname, "public"),
    path.resolve(__dirname, "..", "frontend", "dist")
];

const staticDir = candidateStaticDirs.find((dir) =>
    fs.existsSync(path.join(dir, "index.html"))
);

if (
    staticDir &&
    (env.serveStatic || env.nodeEnv === "production" || fs.existsSync(path.join(path.dirname(process.execPath), "public")))
) {
    app.use(express.static(staticDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(staticDir, "index.html"));
    });
} else {
    app.get("/", (_req, res) => {
        res.json({ message: "Smart Library Platform Backend v3.0 is running!" });
    });
}

app.use("/api", notFoundHandler);
app.use(errorHandler);

module.exports = app;
