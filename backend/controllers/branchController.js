const Branch = require("../models/Branch");
const TransferRequest = require("../models/TransferRequest");
const Book = require("../models/Book");
const { sanitizeString } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const listBranches = async (_req, res, next) => {
    try {
        const branches = await Branch.find().sort({ name: 1 });
        res.json(branches);
    } catch (error) {
        next(error);
    }
};

const createBranch = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 100);
        const code = sanitizeString(req.body.code, 20).toUpperCase();
        if (!name || !code) {
            return res.status(400).json({ message: "Branch name and code are required" });
        }

        const branch = await Branch.create({
            name,
            code,
            campus: sanitizeString(req.body.campus, 80) || "Main Campus",
            section: sanitizeString(req.body.section, 80) || "General",
            department: sanitizeString(req.body.department, 60) || "All",
            contactEmail: sanitizeString(req.body.contactEmail, 120)
        });
        await recordAudit({ req, action: "BRANCH_CREATED", targetType: "Branch", targetId: branch._id, details: { name, code } });
        res.status(201).json({ message: "Library branch created", branch });
    } catch (error) {
        next(error);
    }
};

const listTransfers = async (_req, res, next) => {
    try {
        const transfers = await TransferRequest.find()
            .populate("book", "title author isbn")
            .populate("fromBranch", "name code")
            .populate("toBranch", "name code")
            .populate("requestedBy", "name")
            .sort({ createdAt: -1 });
        res.json(transfers);
    } catch (error) {
        next(error);
    }
};

const createTransfer = async (req, res, next) => {
    try {
        const { bookId, fromBranchId, toBranchId, quantity = 1, notes = "" } = req.body;
        if (!bookId || !fromBranchId || !toBranchId || fromBranchId === toBranchId) {
            return res.status(400).json({ message: "Select a valid book and two distinct branches." });
        }

        const transfer = await TransferRequest.create({
            book: bookId,
            fromBranch: fromBranchId,
            toBranch: toBranchId,
            quantity: Math.max(1, Number(quantity) || 1),
            notes: sanitizeString(notes, 300),
            requestedBy: req.user.userId
        });
        res.status(201).json({ message: "Inter-library transfer requested", transfer });
    } catch (error) {
        next(error);
    }
};

const updateTransferStatus = async (req, res, next) => {
    try {
        const { status } = req.body;
        if (!["approved", "in_transit", "completed", "rejected"].includes(status)) {
            return res.status(400).json({ message: "Invalid transfer status" });
        }

        const transfer = await TransferRequest.findById(req.params.id).populate("toBranch", "name");
        if (!transfer) return res.status(404).json({ message: "Transfer request not found" });

        transfer.status = status;
        transfer.approvedBy = req.user.userId;
        await transfer.save();

        if (status === "completed" && transfer.toBranch) {
            await Book.findByIdAndUpdate(transfer.book, {
                $set: {
                    branch: transfer.toBranch._id,
                    branchName: transfer.toBranch.name
                }
            });
        }

        await recordAudit({
            req,
            action: `TRANSFER_${status.toUpperCase()}`,
            targetType: "TransferRequest",
            targetId: transfer._id
        });
        res.json({ message: `Transfer marked as ${status}`, transfer });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listBranches,
    createBranch,
    listTransfers,
    createTransfer,
    updateTransferStatus
};
