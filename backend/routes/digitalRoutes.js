const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const { env } = require("../config/env");
const {
    listResources,
    uploadResource,
    downloadOrViewResource,
    addBookmark,
    addAnnotation,
    updateReadingProgress
} = require("../controllers/digitalController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

if (!fs.existsSync(env.uploadDir)) {
    fs.mkdirSync(env.uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, env.uploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExt = [".pdf", ".txt", ".md"];
        const safeExt = allowedExt.includes(ext) ? ext : ".pdf";
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const allowed = ["application/pdf", "text/plain", "text/markdown"];
        if (allowed.includes(file.mimetype)) return cb(null, true);
        return cb(new Error("Only PDF, TXT, and Markdown files are allowed."));
    }
});

const router = express.Router();

router.get("/", authMiddleware, listResources);
router.post("/", authMiddleware, upload.single("file"), uploadResource);
router.get("/:id/file", authMiddleware, validateObjectId("id"), downloadOrViewResource);
router.post("/:id/bookmarks", authMiddleware, validateObjectId("id"), addBookmark);
router.post("/:id/annotations", authMiddleware, validateObjectId("id"), addAnnotation);
router.put("/:id/progress", authMiddleware, validateObjectId("id"), updateReadingProgress);

module.exports = router;
