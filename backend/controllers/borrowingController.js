const Borrowing = require("../models/Borrowing");
const Book = require("../models/Book");
const Reservation = require("../models/Reservation");
const { env } = require("../config/env");
const {
    calculateOverdueDetails,
    syncOverdueBorrowings
} = require("../utils/overdueHelper");

/**
 * Atomically borrows a book for the authenticated user.
 */
const borrowBook = async (req, res, next) => {
    let decrementedBook = false;
    const userId = req.user.userId;
    const bookId = req.params.bookId;

    try {
        await syncOverdueBorrowings(userId);

        const activeCount = await Borrowing.countDocuments({
            user: userId,
            status: { $in: ["borrowed", "overdue"] }
        });

        if (activeCount >= env.maxActiveBorrowings) {
            return res.status(400).json({
                message: `You have reached the maximum limit of ${env.maxActiveBorrowings} active borrowings.`
            });
        }

        const existingBorrowing = await Borrowing.findOne({
            user: userId,
            book: bookId,
            status: { $in: ["borrowed", "overdue"] }
        });

        if (existingBorrowing) {
            return res.status(400).json({
                message: "You have already borrowed this book"
            });
        }

        // Atomic decrement prevents race condition double-borrows on the last copy
        const book = await Book.findOneAndUpdate(
            { _id: bookId, availableCopies: { $gt: 0 } },
            { $inc: { availableCopies: -1 } },
            { returnDocument: "after" }
        );

        if (!book) {
            const exists = await Book.exists({ _id: bookId });
            if (!exists) {
                return res.status(404).json({ message: "Book not found" });
            }
            return res.status(400).json({ message: "Book is currently unavailable" });
        }

        decrementedBook = true;

        const issueDate = new Date();
        const dueDate = new Date(issueDate);
        dueDate.setDate(dueDate.getDate() + env.borrowDays);

        const borrowing = await Borrowing.create({
            user: userId,
            book: bookId,
            issueDate,
            dueDate,
            status: "borrowed"
        });

        // Fulfill any active reservation for this user & book
        await Reservation.updateMany(
            { user: userId, book: bookId, status: { $in: ["waiting", "ready"] } },
            { $set: { status: "fulfilled" } }
        );

        res.status(201).json({
            message: "Book borrowed successfully",
            borrowing
        });
    } catch (error) {
        if (decrementedBook) {
            await Book.findByIdAndUpdate(bookId, { $inc: { availableCopies: 1 } });
        }
        if (error?.code === 11000) {
            return res.status(400).json({
                message: "You have already borrowed this book"
            });
        }
        next(error);
    }
};

/**
 * Shared internal return helper used by both student self-return and admin return.
 */
const processReturn = async (filter, res, next) => {
    try {
        const now = new Date();

        const borrowing = await Borrowing.findOneAndUpdate(
            {
                ...filter,
                status: { $in: ["borrowed", "overdue"] }
            },
            {
                $set: {
                    returnDate: now,
                    status: "returned"
                }
            },
            { returnDocument: "before" }
        );

        if (!borrowing) {
            const existing = await Borrowing.findOne(filter);
            if (!existing) {
                return res.status(404).json({ message: "Borrowing record not found" });
            }
            return res.status(400).json({ message: "Book has already been returned" });
        }

        const { fineAmount } = calculateOverdueDetails(borrowing.dueDate, now);
        const updatedBorrowing = await Borrowing.findByIdAndUpdate(
            borrowing._id,
            {
                $set: {
                    fineAmount: borrowing.finePaid ? borrowing.fineAmount : fineAmount
                }
            },
            { returnDocument: "after" }
        );

        const book = await Book.findById(borrowing.book);
        if (book) {
            book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
            await book.save();

            // Promote oldest waiting reservation to ready
            const nextReservation = await Reservation.findOne({
                book: book._id,
                status: "waiting"
            }).sort({ createdAt: 1 });

            if (nextReservation) {
                nextReservation.status = "ready";
                nextReservation.notifiedAt = now;
                await nextReservation.save();
            }
        }

        res.json({
            message: "Book returned successfully",
            borrowing: updatedBorrowing
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Student returns their borrowed book.
 */
const returnBook = async (req, res, next) => {
    return processReturn(
        { _id: req.params.id, user: req.user.userId },
        res,
        next
    );
};

/**
 * Admin marks any borrowing record as returned.
 */
const adminReturnBook = async (req, res, next) => {
    return processReturn({ _id: req.params.id }, res, next);
};

/**
 * Allows a student to renew an active non-overdue borrowing once (+7 days) if not waitlisted.
 */
const renewBook = async (req, res, next) => {
    try {
        await syncOverdueBorrowings(req.user.userId);

        const borrowing = await Borrowing.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!borrowing) {
            return res.status(404).json({ message: "Borrowing record not found" });
        }

        if (borrowing.status === "returned") {
            return res.status(400).json({ message: "Cannot renew a returned book." });
        }

        if (borrowing.status === "overdue") {
            return res.status(400).json({ message: "Overdue books cannot be renewed. Please return the book." });
        }

        if (borrowing.renewalCount >= 1) {
            return res.status(400).json({ message: "This borrowing has already been renewed once." });
        }

        const hasWaitingReservation = await Reservation.exists({
            book: borrowing.book,
            status: "waiting"
        });

        if (hasWaitingReservation) {
            return res.status(400).json({
                message: "Cannot renew because another reader has reserved this book."
            });
        }

        const newDueDate = new Date(borrowing.dueDate);
        newDueDate.setDate(newDueDate.getDate() + 7);

        borrowing.dueDate = newDueDate;
        borrowing.renewalCount += 1;
        await borrowing.save();

        res.json({
            message: "Book renewed for 7 more days",
            borrowing
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Admin waives or marks an overdue fine as paid.
 */
const waiveFine = async (req, res, next) => {
    try {
        const borrowing = await Borrowing.findByIdAndUpdate(
            req.params.id,
            { $set: { finePaid: true, fineAmount: 0 } },
            { returnDocument: "after" }
        )
            .populate("user", "name email")
            .populate("book", "title author category");

        if (!borrowing) {
            return res.status(404).json({ message: "Borrowing record not found" });
        }

        res.json({
            message: "Fine cleared successfully",
            borrowing
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Fetches borrowing history for the authenticated student after syncing overdue statuses.
 */
const getMyBorrowings = async (req, res, next) => {
    try {
        await syncOverdueBorrowings(req.user.userId);

        const borrowings = await Borrowing.find({ user: req.user.userId })
            .populate("book", "title author category image rating isbn")
            .sort({ createdAt: -1 });

        res.json(borrowings);
    } catch (error) {
        next(error);
    }
};

/**
 * Fetches all borrowings for administrators after syncing overdue statuses.
 */
const getAllBorrowings = async (req, res, next) => {
    try {
        await syncOverdueBorrowings();

        const borrowings = await Borrowing.find()
            .populate("user", "name email isActive")
            .populate("book", "title author category isbn")
            .sort({ createdAt: -1 });

        res.json(borrowings);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    borrowBook,
    returnBook,
    adminReturnBook,
    renewBook,
    waiveFine,
    getMyBorrowings,
    getAllBorrowings
};
