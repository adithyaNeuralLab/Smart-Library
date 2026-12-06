const Reservation = require("../models/Reservation");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");

/**
 * Reserves an unavailable book (places user on waitlist).
 */
const createReservation = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const bookId = req.params.bookId;

        const book = await Book.findById(bookId);
        if (!book) {
            return res.status(404).json({ message: "Book not found" });
        }

        if (book.availableCopies > 0) {
            return res.status(400).json({
                message: "Copies are currently available. You can borrow this book directly."
            });
        }

        const alreadyBorrowed = await Borrowing.exists({
            user: userId,
            book: bookId,
            status: { $in: ["borrowed", "overdue"] }
        });

        if (alreadyBorrowed) {
            return res.status(400).json({
                message: "You currently have this book borrowed."
            });
        }

        const existingReservation = await Reservation.findOne({
            user: userId,
            book: bookId,
            status: { $in: ["waiting", "ready"] }
        });

        if (existingReservation) {
            return res.status(400).json({
                message: "You already have an active reservation for this book."
            });
        }

        const reservation = await Reservation.create({
            user: userId,
            book: bookId,
            status: "waiting"
        });

        res.status(201).json({
            message: "Book reserved! We will notify you when a copy is returned.",
            reservation
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(400).json({
                message: "You already have an active reservation for this book."
            });
        }
        next(error);
    }
};

/**
 * Lists the authenticated user's reservations.
 */
const getMyReservations = async (req, res, next) => {
    try {
        const reservations = await Reservation.find({ user: req.user.userId })
            .populate("book", "title author category image availableCopies")
            .sort({ createdAt: -1 });

        res.json(reservations);
    } catch (error) {
        next(error);
    }
};

/**
 * Cancels a user's active reservation.
 */
const cancelReservation = async (req, res, next) => {
    try {
        const reservation = await Reservation.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!reservation) {
            return res.status(404).json({ message: "Reservation not found" });
        }

        if (reservation.status === "cancelled" || reservation.status === "fulfilled") {
            return res.status(400).json({ message: "Reservation is already closed." });
        }

        reservation.status = "cancelled";
        await reservation.save();

        res.json({
            message: "Reservation cancelled",
            reservation
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createReservation,
    getMyReservations,
    cancelReservation
};
