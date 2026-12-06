const Reservation = require("../models/Reservation");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const { sendNotification } = require("../services/notificationService");

const createReservation = async (req, res, next) => {
    try {
        const userId = req.user.userId;
        const bookId = req.params.bookId;

        const book = await Book.findById(bookId);
        if (!book) return res.status(404).json({ message: "Book not found" });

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
            return res.status(400).json({ message: "You currently have this book borrowed." });
        }

        const existingReservation = await Reservation.findOne({
            user: userId,
            book: bookId,
            status: { $in: ["waiting", "ready"] }
        });
        if (existingReservation) {
            return res.status(400).json({ message: "You already have an active reservation for this book." });
        }

        const priority = req.user.role === "faculty" ? 2 : 1;
        const reservation = await Reservation.create({
            user: userId,
            book: bookId,
            status: "waiting",
            priority
        });

        await sendNotification({
            userId,
            type: "system",
            title: "Reservation Confirmed",
            message: `You are on the priority waitlist for "${book.title}".`,
            channels: ["in_app", "email"]
        });

        res.status(201).json({
            message: "Book reserved! We will notify you when a copy is returned.",
            reservation
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(400).json({ message: "You already have an active reservation for this book." });
        }
        next(error);
    }
};

/**
 * Returns user's reservations enriched with queue position and estimated wait days.
 */
const getMyReservations = async (req, res, next) => {
    try {
        const reservations = await Reservation.find({ user: req.user.userId })
            .populate("book", "title author category image availableCopies")
            .sort({ createdAt: -1 });

        const enriched = await Promise.all(
            reservations.map(async (r) => {
                const obj = r.toObject();
                if (r.status !== "waiting") {
                    return { ...obj, queuePosition: 0, estimatedWaitDays: 0 };
                }

                const aheadCount = await Reservation.countDocuments({
                    book: r.book?._id,
                    status: "waiting",
                    $or: [
                        { priority: { $gt: r.priority } },
                        { priority: r.priority, createdAt: { $lt: r.createdAt } }
                    ]
                });

                const earliestDue = await Borrowing.findOne({
                    book: r.book?._id,
                    status: { $in: ["borrowed", "overdue"] }
                }).sort({ dueDate: 1 });

                let estimatedWaitDays = 7 * (aheadCount + 1);
                if (earliestDue) {
                    const diffDays = Math.max(
                        1,
                        Math.ceil((new Date(earliestDue.dueDate) - Date.now()) / (1000 * 60 * 60 * 24))
                    );
                    estimatedWaitDays = diffDays + aheadCount * 7;
                }

                return {
                    ...obj,
                    queuePosition: aheadCount + 1,
                    estimatedWaitDays
                };
            })
        );

        res.json(enriched);
    } catch (error) {
        next(error);
    }
};

const cancelReservation = async (req, res, next) => {
    try {
        const reservation = await Reservation.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!reservation) return res.status(404).json({ message: "Reservation not found" });
        if (reservation.status === "cancelled" || reservation.status === "fulfilled") {
            return res.status(400).json({ message: "Reservation is already closed." });
        }

        reservation.status = "cancelled";
        await reservation.save();

        res.json({ message: "Reservation cancelled", reservation });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createReservation,
    getMyReservations,
    cancelReservation
};
