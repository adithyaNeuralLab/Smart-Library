const fs = require("fs");
const path = require("path");
const DigitalResource = require("../models/DigitalResource");
const { env } = require("../config/env");
const { extractDocumentText } = require("../utils/pdfTextExtractor");
const { sanitizeString, escapeRegex } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const listResources = async (req, res, next) => {
    try {
        const q = sanitizeString(req.query.q, 100);
        const type = sanitizeString(req.query.type, 30);
        const department = sanitizeString(req.query.department, 50);

        const query = {};
        if (type) query.type = type;
        if (department && department !== "All") query.department = department;
        if (q) {
            const safeRegex = new RegExp(escapeRegex(q), "i");
            query.$or = [
                { title: safeRegex },
                { author: safeRegex },
                { subjectCode: safeRegex },
                { extractedText: safeRegex }
            ];
        }

        const resources = await DigitalResource.find(query)
            .populate("uploadedBy", "name role")
            .sort({ createdAt: -1 });

        const visible = resources.filter(
            (r) =>
                r.allowedRoles.includes(req.user.role) ||
                ["super_admin", "admin", "librarian"].includes(req.user.role)
        );

        res.json(visible);
    } catch (error) {
        next(error);
    }
};

const uploadResource = async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 200);
        const author = sanitizeString(req.body.author, 150) || req.user.name;
        const category = sanitizeString(req.body.category, 80) || "Programming";
        const type = ["ebook", "pdf", "research_paper", "journal", "notes"].includes(req.body.type)
            ? req.body.type
            : "pdf";
        const subjectCode = sanitizeString(req.body.subjectCode, 30).toUpperCase();
        const department = sanitizeString(req.body.department, 50) || "All";
        const description = sanitizeString(req.body.description, 2000);
        const allowDownload = req.body.allowDownload !== "false" && req.body.allowDownload !== false;

        if (!title) {
            return res.status(400).json({ message: "Title is required." });
        }

        let fileName = "";
        let filePath = "";
        let fileSize = 0;
        let mimeType = "text/plain";
        let extractedText = sanitizeString(req.body.contentText, 50000);

        if (req.file) {
            fileName = req.file.originalname;
            filePath = req.file.filename; // Store safe generated basename only
            fileSize = req.file.size;
            mimeType = req.file.mimetype;
            const diskText = extractDocumentText(req.file.path, mimeType);
            if (diskText) extractedText = diskText;
        }

        let allowedRoles = ["student", "faculty", "librarian", "assistant_librarian", "admin", "super_admin"];
        if (typeof req.body.allowedRoles === "string" && req.body.allowedRoles.trim()) {
            allowedRoles = req.body.allowedRoles.split(",").map((s) => s.trim()).filter(Boolean);
        }

        const resource = await DigitalResource.create({
            title,
            author,
            category,
            type,
            subjectCode,
            department,
            description,
            fileName,
            filePath,
            fileSize,
            mimeType,
            allowDownload,
            allowedRoles,
            extractedText,
            uploadedBy: req.user.userId
        });

        await recordAudit({
            req,
            action: "DIGITAL_RESOURCE_UPLOADED",
            targetType: "DigitalResource",
            targetId: resource._id,
            details: { title }
        });

        res.status(201).json({ message: "Digital resource published", resource });
    } catch (error) {
        next(error);
    }
};

const downloadOrViewResource = async (req, res, next) => {
    try {
        const resource = await DigitalResource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: "Resource not found" });

        if (
            !resource.allowedRoles.includes(req.user.role) &&
            !["super_admin", "admin", "librarian"].includes(req.user.role)
        ) {
            return res.status(403).json({ message: "Access restricted for your role." });
        }

        const isDownload = req.query.download === "true";
        if (isDownload && !resource.allowDownload) {
            return res.status(403).json({ message: "Downloading is disabled for this authorized document." });
        }

        if (!resource.filePath) {
            return res.json({
                title: resource.title,
                text: resource.extractedText || resource.description
            });
        }

        const safeBase = path.basename(resource.filePath);
        const fullPath = path.join(env.uploadDir, safeBase);
        if (!fs.existsSync(fullPath)) {
            return res.status(404).json({ message: "File missing on disk" });
        }

        if (isDownload) {
            resource.downloads += 1;
            await resource.save();
            return res.download(fullPath, resource.fileName || safeBase);
        }

        res.setHeader("Content-Type", resource.mimeType || "application/pdf");
        return res.sendFile(fullPath);
    } catch (error) {
        next(error);
    }
};

const addBookmark = async (req, res, next) => {
    try {
        const resource = await DigitalResource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: "Resource not found" });

        const page = Math.max(1, Number(req.body.page) || 1);
        const note = sanitizeString(req.body.note, 300);

        resource.bookmarks.push({ user: req.user.userId, page, note });
        await resource.save();

        res.status(201).json({ message: "Bookmark saved", bookmarks: resource.bookmarks });
    } catch (error) {
        next(error);
    }
};

const addAnnotation = async (req, res, next) => {
    try {
        const resource = await DigitalResource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: "Resource not found" });

        const page = Math.max(1, Number(req.body.page) || 1);
        const highlight = sanitizeString(req.body.highlight, 500);
        const comment = sanitizeString(req.body.comment, 500);

        resource.annotations.push({ user: req.user.userId, page, highlight, comment });
        await resource.save();

        res.status(201).json({ message: "Annotation saved", annotations: resource.annotations });
    } catch (error) {
        next(error);
    }
};

const updateReadingProgress = async (req, res, next) => {
    try {
        const resource = await DigitalResource.findById(req.params.id);
        if (!resource) return res.status(404).json({ message: "Resource not found" });

        const currentPage = Math.max(1, Number(req.body.currentPage) || 1);
        const totalPages = Math.max(1, Number(req.body.totalPages) || 1);
        const percent = Math.min(100, Math.round((currentPage / totalPages) * 100));

        const existing = resource.progress.find((p) => String(p.user) === req.user.userId);
        if (existing) {
            existing.currentPage = currentPage;
            existing.totalPages = totalPages;
            existing.percent = percent;
            existing.updatedAt = new Date();
        } else {
            resource.progress.push({ user: req.user.userId, currentPage, totalPages, percent });
        }

        await resource.save();
        res.json({ message: "Progress updated", percent, currentPage, totalPages });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listResources,
    uploadResource,
    downloadOrViewResource,
    addBookmark,
    addAnnotation,
    updateReadingProgress
};
