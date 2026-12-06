const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");
const {
    escapeRegex,
    sanitizeString,
    sanitizeImageUrl,
    clampNumber
} = require("../utils/sanitize");

const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    rating: { rating: -1, createdAt: -1 },
    title: { title: 1 },
    available: { availableCopies: -1, title: 1 }
};

/**
 * Extracts and validates allowed fields for book creation/update.
 * Prevents mass-assignment vulnerabilities.
 */
const buildBookPayload = (body, isUpdate = false) => {
    const payload = {};

    if (!isUpdate || body.title !== undefined) {
        payload.title = sanitizeString(body.title, 200);
    }
    if (!isUpdate || body.author !== undefined) {
        payload.author = sanitizeString(body.author, 150);
    }
    if (!isUpdate || body.category !== undefined) {
        payload.category = sanitizeString(body.category, 80);
    }
    if (!isUpdate || body.description !== undefined) {
        payload.description = sanitizeString(body.description, 2000);
    }
    if (!isUpdate || body.isbn !== undefined) {
        const cleanIsbn = sanitizeString(body.isbn, 40);
        payload.isbn = cleanIsbn || undefined;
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

    return payload;
};

/**
 * Fetches paginated books with safe search, category, rating, availability, and sort filters.
 */
const getBooks = async (req, res, next) => {
    try {
        const search = sanitizeString(req.query.search, 120);
        const category = sanitizeString(req.query.category, 80);
        const author = sanitizeString(req.query.author, 120);
        const availableOnly = req.query.availableOnly === "true";
        const sortKey = sanitizeString(req.query.sort, 20) || "newest";
        const page = Math.floor(clampNumber(req.query.page, 1, 1, 10000));
        const limit = Math.floor(clampNumber(req.query.limit, 12, 1, 100));

        const query = {};

        if (search) {
            const safeRegex = new RegExp(escapeRegex(search), "i");
            query.$or = [
                { title: safeRegex },
                { author: safeRegex },
                { isbn: safeRegex }
            ];
        }

        if (category) {
            query.category = category;
        }

        if (author) {
            query.author = new RegExp(escapeRegex(author), "i");
        }

        if (req.query.minRating !== undefined && req.query.minRating !== "") {
            const minRating = clampNumber(req.query.minRating, 0, 0, 5);
            if (minRating > 0) {
                query.rating = { $gte: minRating };
            }
        }

        if (availableOnly) {
            query.availableCopies = { $gt: 0 };
        }

        const skip = (page - 1) * limit;
        const sortOption = SORT_MAP[sortKey] || SORT_MAP.newest;

        const [books, totalBooks] = await Promise.all([
            Book.find(query).sort(sortOption).skip(skip).limit(limit),
            Book.countDocuments(query)
        ]);

        res.json({
            books,
            currentPage: page,
            totalPages: Math.max(1, Math.ceil(totalBooks / limit)),
            totalBooks
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Fetches a single book by ID.
 */
const getBookById = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }
        res.json(book);
    } catch (error) {
        next(error);
    }
};

/**
 * Creates a new book (admin only).
 */
const createBook = async (req, res, next) => {
    try {
        const payload = buildBookPayload(req.body, false);

        if (!payload.title || !payload.author || !payload.category) {
            return res.status(400).json({
                message: "Title, author, and category are required."
            });
        }

        const totalCopies = payload.totalCopies ?? 1;
        payload.totalCopies = totalCopies;
        payload.availableCopies =
            payload.availableCopies !== undefined
                ? Math.min(totalCopies, payload.availableCopies)
                : totalCopies;

        const book = await Book.create(payload);

        res.status(201).json({
            message: "Book added successfully",
            book
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Updates an existing book using an explicit field whitelist (admin only).
 */
const updateBook = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }

        const previousTotal = book.totalCopies;
        const previousAvailable = book.availableCopies;
        const payload = buildBookPayload(req.body, true);

        Object.assign(book, payload);

        if (payload.isbn === undefined && req.body.isbn === "") {
            book.isbn = undefined;
        }

        if (payload.totalCopies !== undefined && payload.availableCopies === undefined) {
            const borrowedCopies = Math.max(0, previousTotal - previousAvailable);
            book.availableCopies = Math.max(0, book.totalCopies - borrowedCopies);
        }

        if (book.availableCopies > book.totalCopies) {
            book.availableCopies = book.totalCopies;
        }

        await book.save();

        res.json({
            message: "Book updated successfully",
            book
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Deletes a book if no active borrowings exist (admin only).
 */
const deleteBook = async (req, res, next) => {
    try {
        const book = await Book.findById(req.params.id);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }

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

        res.json({ message: "Book deleted successfully" });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getBooks,
    getBookById,
    createBook,
    updateBook,
    deleteBook
};
