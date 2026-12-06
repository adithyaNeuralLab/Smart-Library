const QRCode = require("qrcode");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");
const { recordAudit } = require("../utils/auditLogger");
const { searchCatalog, getAutocompleteSuggestions } = require("../services/searchService");
const {
    sanitizeString,
    sanitizeImageUrl,
    clampNumber
} = require("../utils/sanitize");

const buildBookPayload = (body, isUpdate = false) => {
    const payload = {};

    if (!isUpdate || body.title !== undefined) payload.title = sanitizeString(body.title, 200);
    if (!isUpdate || body.author !== undefined) payload.author = sanitizeString(body.author, 150);
    if (!isUpdate || body.category !== undefined) payload.category = sanitizeString(body.category, 80);
    if (!isUpdate || body.description !== undefined) payload.description = sanitizeString(body.description, 2000);
    if (!isUpdate || body.publisher !== undefined) payload.publisher = sanitizeString(body.publisher, 120);
    if (!isUpdate || body.edition !== undefined) payload.edition = sanitizeString(body.edition, 50);
    if (!isUpdate || body.language !== undefined) payload.language = sanitizeString(body.language, 40) || "English";
    if (!isUpdate || body.branchName !== undefined) payload.branchName = sanitizeString(body.branchName, 80) || "Central Library";

    if (!isUpdate || body.isbn !== undefined) {
        const cleanIsbn = sanitizeString(body.isbn, 40);
        payload.isbn = cleanIsbn || undefined;
    }
    if (!isUpdate || body.rfidTag !== undefined) {
        const cleanRfid = sanitizeString(body.rfidTag, 64);
        payload.rfidTag = cleanRfid || undefined;
    }

    if (body.publishedYear !== undefined && body.publishedYear !== "") {
        payload.publishedYear = clampNumber(body.publishedYear, new Date().getFullYear(), 1000, 2100);
    }
    if (body.price !== undefined && body.price !== "") {
        payload.price = clampNumber(body.price, 0, 0, 1000000);
    }
    if (body.rating !== undefined && body.rating !== "") {
        payload.rating = clampNumber(body.rating, 0, 0, 5);
    }
    if (body.totalCopies !== undefined && body.totalCopies !== "") {
        payload.totalCopies = Math.floor(clampNumber(body.totalCopies, 1, 1, 10000));
    }
    if (body.availableCopies !== undefined && body.availableCopies !== "") {
        payload.availableCopies = Math.floor(clampNumber(body.availableCopies, 0, 0, 10000));
    }
    if (!isUpdate || body.image !== undefined) {
        payload.image = sanitizeImageUrl(body.image);
    }
    if (body.condition && ["new", "good", "fair", "damaged", "lost"].includes(body.condition)) {
        payload.condition = body.condition;
    }
    if (body.shelfLocation && typeof body.shelfLocation === "object") {
        payload.shelfLocation = {
            aisle: sanitizeString(body.shelfLocation.aisle, 20) || "A1",
            rack: sanitizeString(body.shelfLocation.rack, 20) || "R1",
            shelf: sanitizeString(body.shelfLocation.shelf, 20) || "S1"
        };
    }
    if (Array.isArray(body.vtuSubjectCodes)) {
        payload.vtuSubjectCodes = body.vtuSubjectCodes.map((c) => sanitizeString(c, 20).toUpperCase()).filter(Boolean);
    }
    if (Array.isArray(body.tags)) {
        payload.tags = body.tags.map((t) => sanitizeString(t, 40)).filter(Boolean);
    }

    return payload;
};

const getBooks = async (req, res, next) => {
    try {
        const result = await searchCatalog({
            ...req.query,
            includeDigital: req.query.includeDigital === "true"
        });
        res.json(result);
    } catch (error) {
        next(error);
    }
};

const autocompleteBooks = async (req, res, next) => {
    try {
        const suggestions = await getAutocompleteSuggestions(req.query.q);
        res.json(suggestions);
    } catch (error) {
        next(error);
    }
};

const getBookById = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) return res.status(404).json({ message: "Book not found" });
        res.json(book);
    } catch (error) {
        next(error);
    }
};

const getBookQrCode = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id).select("title isbn rfidTag");
        if (!book) return res.status(404).json({ message: "Book not found" });

        const payload = JSON.stringify({
            type: "SMART_LIBRARY_BOOK",
            bookId: String(book._id),
            isbn: book.isbn || "",
            rfidTag: book.rfidTag || ""
        });
        const qrDataUrl = await QRCode.toDataURL(payload, { width: 240, margin: 1 });

        res.json({
            bookId: book._id,
            title: book.title,
            isbn: book.isbn,
            rfidTag: book.rfidTag,
            qrDataUrl,
            scanCode: String(book._id)
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Extracts Title, Author, ISBN, Publisher, Edition, Year from OCR-scanned cover text.
 */
const parseOcrMetadata = async (req, res, next) => {
    try {
        const rawText = sanitizeString(req.body.ocrText, 5000);
        const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

        const isbnMatch = rawText.match(/(?:ISBN(?:-1[03])?:?\s*)?((?:97[89][-\s]?)?\d[\d-\s]{8,14}[\dX])/i);
        const isbn = isbnMatch ? isbnMatch[1].replace(/[-\s]/g, "") : "";

        const yearMatch = rawText.match(/\b(19\d{2}|20[0-2]\d)\b/);
        const editionMatch = rawText.match(/(\d+(?:st|nd|rd|th)\s+Edition|Revised\s+Edition|International\s+Edition)/i);
        const publisherMatch = rawText.match(/(?:Published\s+by|Publisher:?)\s*([A-Za-z0-9\s&.,-]{3,60})/i);
        const authorLine = lines.find((l) => /^by\s+/i.test(l) || /author:/i.test(l));

        const extracted = {
            title: lines[0] || "",
            author: authorLine ? authorLine.replace(/^(by|author:)\s*/i, "").trim() : lines[1] || "",
            isbn,
            publishedYear: yearMatch ? Number(yearMatch[1]) : "",
            edition: editionMatch ? editionMatch[1] : "",
            publisher: publisherMatch ? publisherMatch[1].trim() : ""
        };

        res.json({
            message: "OCR metadata extracted",
            extracted
        });
    } catch (error) {
        next(error);
    }
};

const createBook = async (req, res, next) => {
    try {
        const payload = buildBookPayload(req.body, false);
        if (!payload.title || !payload.author || !payload.category) {
            return res.status(400).json({ message: "Title, author, and category are required." });
        }

        const totalCopies = payload.totalCopies ?? 1;
        payload.totalCopies = totalCopies;
        payload.availableCopies =
            payload.availableCopies !== undefined
                ? Math.min(totalCopies, payload.availableCopies)
                : totalCopies;

        const book = await Book.create(payload);

        await recordAudit({
            req,
            action: "BOOK_CREATED",
            targetType: "Book",
            targetId: book._id,
            details: { title: book.title, totalCopies: book.totalCopies }
        });

        res.status(201).json({ message: "Book added successfully", book });
    } catch (error) {
        next(error);
    }
};

const updateBook = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) return res.status(404).json({ message: "Book not found" });

        const previousTotal = book.totalCopies;
        const previousAvailable = book.availableCopies;
        const payload = buildBookPayload(req.body, true);

        Object.assign(book, payload);

        if (payload.isbn === undefined && req.body.isbn === "") book.isbn = undefined;
        if (payload.rfidTag === undefined && req.body.rfidTag === "") book.rfidTag = undefined;

        if (payload.totalCopies !== undefined && payload.availableCopies === undefined) {
            const borrowedCopies = Math.max(0, previousTotal - previousAvailable);
            book.availableCopies = Math.max(0, book.totalCopies - borrowedCopies);
        }
        if (book.availableCopies > book.totalCopies) {
            book.availableCopies = book.totalCopies;
        }

        await book.save();

        await recordAudit({
            req,
            action: "BOOK_UPDATED",
            targetType: "Book",
            targetId: book._id,
            details: { title: book.title }
        });

        res.json({ message: "Book updated successfully", book });
    } catch (error) {
        next(error);
    }
};

const deleteBook = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) return res.status(404).json({ message: "Book not found" });

        const activeBorrowing = await Borrowing.exists({
            book: book._id,
            status: { $in: ["borrowed", "overdue"] }
        });
        if (activeBorrowing) {
            return res.status(400).json({
                message: "Cannot delete a book that currently has borrowed or overdue copies."
            });
        }

        await Promise.all([
            book.deleteOne(),
            Review.deleteMany({ book: book._id }),
            Reservation.deleteMany({ book: book._id })
        ]);

        await recordAudit({
            req,
            action: "BOOK_DELETED",
            targetType: "Book",
            targetId: book._id,
            details: { title: book.title }
        });

        res.json({ message: "Book deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBooks,
    autocompleteBooks,
    getBookById,
    getBookQrCode,
    parseOcrMetadata,
    createBook,
    updateBook,
    deleteBook
};
