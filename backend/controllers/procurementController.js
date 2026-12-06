const ProcurementRequest = require("../models/ProcurementRequest");
const Vendor = require("../models/Vendor");
const Book = require("../models/Book");
const { sanitizeString } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const listVendors = async (_req, res, next) => {
    try {
        const vendors = await Vendor.find().sort({ name: 1 });
        res.json(vendors);
    } catch (error) {
        next(error);
    }
};

const createVendor = async (req, res, next) => {
    try {
        const name = sanitizeString(req.body.name, 120);
        if (!name) return res.status(400).json({ message: "Vendor name is required" });

        const vendor = await Vendor.create({
            name,
            email: sanitizeString(req.body.email, 120),
            phone: sanitizeString(req.body.phone, 30),
            address: sanitizeString(req.body.address, 250),
            gstNumber: sanitizeString(req.body.gstNumber, 30)
        });
        res.status(201).json({ message: "Vendor added", vendor });
    } catch (error) {
        next(error);
    }
};

const listProcurementRequests = async (req, res, next) => {
    try {
        const isStaff = ["super_admin", "librarian", "assistant_librarian", "admin"].includes(req.user.role);
        const filter = isStaff ? {} : { requestedBy: req.user.userId };

        const requests = await ProcurementRequest.find(filter)
            .populate("requestedBy", "name email role department")
            .populate("vendor", "name")
            .sort({ createdAt: -1 });

        const totalExpenditure = requests
            .filter((r) => r.status === "received" || r.status === "ordered")
            .reduce((sum, r) => sum + (r.actualExpenditure || r.estimatedPrice * r.quantity), 0);

        res.json({ requests, totalExpenditure });
    } catch (error) {
        next(error);
    }
};

const createProcurementRequest = async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 200);
        const author = sanitizeString(req.body.author, 150);
        if (!title || !author) {
            return res.status(400).json({ message: "Title and author are required" });
        }

        const request = await ProcurementRequest.create({
            title,
            author,
            isbn: sanitizeString(req.body.isbn, 30),
            publisher: sanitizeString(req.body.publisher, 100),
            category: sanitizeString(req.body.category, 80) || "Programming",
            department: sanitizeString(req.body.department, 50) || req.user.department || "CSE",
            quantity: Math.max(1, Number(req.body.quantity) || 1),
            estimatedPrice: Math.max(0, Number(req.body.estimatedPrice) || 500),
            justification: sanitizeString(req.body.justification, 500),
            requestedBy: req.user.userId
        });

        res.status(201).json({ message: "Book procurement request submitted", request });
    } catch (error) {
        next(error);
    }
};

const updateProcurementStatus = async (req, res, next) => {
    try {
        const { status, vendorId, actualExpenditure, adminNotes } = req.body;
        const allowed = ["requested", "approved", "ordered", "received", "rejected"];
        if (!allowed.includes(status)) {
            return res.status(400).json({ message: "Invalid procurement status" });
        }

        const proc = await ProcurementRequest.findById(req.params.id);
        if (!proc) return res.status(404).json({ message: "Procurement request not found" });

        const previousStatus = proc.status;
        proc.status = status;
        if (vendorId) proc.vendor = vendorId;
        if (actualExpenditure !== undefined) proc.actualExpenditure = Math.max(0, Number(actualExpenditure));
        if (adminNotes !== undefined) proc.adminNotes = sanitizeString(adminNotes, 400);

        if (status === "approved" || status === "ordered") {
            proc.approvedBy = req.user.userId;
            if (!proc.poNumber) proc.poNumber = `PO-${Date.now().toString().slice(-6)}`;
        }

        await proc.save();

        // Automatically add received books to catalog if newly received
        if (status === "received" && previousStatus !== "received") {
            await Book.create({
                title: proc.title,
                author: proc.author,
                category: proc.category,
                publisher: proc.publisher,
                isbn: proc.isbn || undefined,
                price: proc.estimatedPrice,
                totalCopies: proc.quantity,
                availableCopies: proc.quantity
            }).catch(() => {});
        }

        await recordAudit({
            req,
            action: `PROCUREMENT_${status.toUpperCase()}`,
            targetType: "ProcurementRequest",
            targetId: proc._id,
            details: { title: proc.title, poNumber: proc.poNumber }
        });

        res.json({ message: `Procurement marked as ${status}`, request: proc });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listVendors,
    createVendor,
    listProcurementRequests,
    createProcurementRequest,
    updateProcurementStatus
};
