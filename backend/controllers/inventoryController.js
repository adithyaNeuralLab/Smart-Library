const Book = require("../models/Book");
const InventoryAudit = require("../models/InventoryAudit");
const { sanitizeString } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const runInventoryAudit = async (req, res, next) => {
    try {
        const branchName = sanitizeString(req.body.branchName, 80) || "Central Library";
        const method = ["rfid", "qr", "manual"].includes(req.body.method) ? req.body.method : "rfid";
        const scannedCodes = Array.isArray(req.body.scannedCodes)
            ? req.body.scannedCodes.map((c) => sanitizeString(c, 80)).filter(Boolean)
            : [];
        const notes = sanitizeString(req.body.notes, 500);

        const branchBooks = await Book.find(
            branchName === "All" ? {} : { branchName }
        );

        const scannedSet = new Set(scannedCodes);
        const verifiedIds = [];
        const missingIds = [];
        const damagedIds = [];

        for (const book of branchBooks) {
            const matchesScan =
                scannedSet.has(String(book._id)) ||
                (book.rfidTag && scannedSet.has(book.rfidTag)) ||
                (book.isbn && scannedSet.has(book.isbn));

            if (matchesScan) {
                verifiedIds.push(book._id);
            } else if (book.availableCopies > 0) {
                missingIds.push(book._id);
            }

            if (book.condition === "damaged" || book.condition === "lost") {
                damagedIds.push(book._id);
            }
        }

        const audit = await InventoryAudit.create({
            branchName,
            conductedBy: req.user.userId,
            method,
            totalExpected: branchBooks.length,
            totalVerified: verifiedIds.length,
            missingBookIds: missingIds,
            damagedBookIds: damagedIds,
            notes
        });

        await recordAudit({
            req,
            action: "INVENTORY_AUDIT_COMPLETED",
            targetType: "InventoryAudit",
            targetId: audit._id,
            details: { branchName, method, totalVerified: verifiedIds.length, missing: missingIds.length }
        });

        res.status(201).json({ message: "Inventory audit completed", audit });
    } catch (error) {
        next(error);
    }
};

const listAudits = async (_req, res, next) => {
    try {
        const audits = await InventoryAudit.find()
            .populate("conductedBy", "name email")
            .populate("missingBookIds", "title isbn shelfLocation")
            .populate("damagedBookIds", "title condition")
            .sort({ createdAt: -1 })
            .limit(30);
        res.json(audits);
    } catch (error) {
        next(error);
    }
};

const updateBookConditionAndMaintenance = async (req, res, next) => {
    try {
        const condition = req.body.condition;
        const action = sanitizeString(req.body.action, 80) || "Inspection";
        const notes = sanitizeString(req.body.notes, 300);

        if (!["new", "good", "fair", "damaged", "lost"].includes(condition)) {
            return res.status(400).json({ message: "Invalid condition status" });
        }

        const book = await Book.findById(req.params.bookId);
        if (!book) return res.status(404).json({ message: "Book not found" });

        book.condition = condition;
        book.maintenanceHistory.push({
            action,
            notes,
            by: req.user.name || req.user.email
        });
        await book.save();

        await recordAudit({
            req,
            action: "BOOK_CONDITION_UPDATED",
            targetType: "Book",
            targetId: book._id,
            details: { condition, action }
        });

        res.json({ message: "Condition & maintenance log updated", book });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    runInventoryAudit,
    listAudits,
    updateBookConditionAndMaintenance
};
