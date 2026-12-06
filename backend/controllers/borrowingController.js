const mongoose = require("mongoose");
const Borrowing = require("../models/Borrowing");
const Book = require("../models/Book");
const User = require("../models/User");
const Reservation = require("../models/Reservation");
const { getSystemConfig } = require("../services/configService");
const { awardActivityPoints } = require("../services/gamificationService");
const { sendNotification } = require("../services/notificationService");
const { recordAudit } = require("../utils/auditLogger");
const { sanitizeString } = require("../utils/sanitize");
const {
    calculateOverdueDetails,
    syncOverdueBorrowings
} = require("../utils/overdueHelper");

const performBorrowForUser = async (userId, userRole, bookId, req) => {
    let decrementedBook = false;
    try {
        await syncOverdueBorrowings(userId);
        const config = await getSystemConfig();
        const maxAllowed = config.borrowingLimitsByRole?.[userRole] ?? 5;
        const loanDays = config.loanDaysByRole?.[userRole] ?? 14;

        const activeCount = await Borrowing.countDocuments({
            user: userId,
            status: { $in: ["borrowed", "overdue"] }
        });

        if (activeCount >= maxAllowed) {
            return {
                status: 400,
                body: { message: `You have reached the maximum limit of ${maxAllowed} active borrowings.` }
            };
        }

        const existingBorrowing = await Borrowing.findOne({
            user: userId,
            book: bookId,
            status: { $in: ["borrowed", "overdue"] }
        });
        if (existingBorrowing) {
            return { status: 400, body: { message: "You have already borrowed this book" } };
        }

        const book = await Book.findOneAndUpdate(
            { _id: bookId, availableCopies: { $gt: 0 } },
            { $inc: { availableCopies: -1 } },
            { returnDocument: "after" }
        );

        if (!book) {
            const exists = await Book.exists({ _id: bookId });
            if (!exists) return { status: 404, body: { message: "Book not found" } };
            return { status: 400, body: { message: "Book is currently unavailable" } };
        }

        decrementedBook = true;

        const issueDate = new Date();
        const dueDate = new Date(issueDate);
        dueDate.setDate(dueDate.getDate() + loanDays);

        const borrowing = await Borrowing.create({
            user: userId,
            book: bookId,
            branch: book.branch || null,
            issueDate,
            dueDate,
            status: "borrowed"
        });

        await Reservation.updateMany(
            { user: userId, book: bookId, status: { $in: ["waiting", "ready"] } },
            { $set: { status: "fulfilled" } }
        );

        await awardActivityPoints(userId, 15).catch(() => {});
        await recordAudit({
            req,
            action: "BOOK_BORROWED",
            targetType: "Borrowing",
            targetId: borrowing._id,
            details: { bookId, userId }
        });

        return {
            status: 201,
            body: { message: "Book borrowed successfully", borrowing }
        };
    } catch (error) {
        if (decrementedBook) {
            await Book.findByIdAndUpdate(bookId, { $inc: { availableCopies: 1 } });
        }
        if (error?.code === 11000) {
            return { status: 400, body: { message: "You have already borrowed this book" } };
        }
        throw error;
    }
};

const borrowBook = async (req, res, next) => {
    try {
        const result = await performBorrowForUser(
            req.user.userId,
            req.user.role,
            req.params.bookId,
            req
        );
        return res.status(result.status).json(result.body);
    } catch (error) {
        next(error);
    }
};

const processReturn = async (filter, req, res, next) => {
    try {
        const now = new Date();
        const borrowing = await Borrowing.findOneAndUpdate(
            { ...filter, status: { $in: ["borrowed", "overdue"] } },
            { $set: { returnDate: now, status: "returned" } },
            { returnDocument: "before" }
        );

        if (!borrowing) {
            const existing = await Borrowing.findOne(filter);
            if (!existing) return res.status(404).json({ message: "Borrowing record not found" });
            return res.status(400).json({ message: "Book has already been returned" });
        }

        const config = await getSystemConfig();
        const { fineAmount } = calculateOverdueDetails(borrowing.dueDate, now, {
            dailyFineAmount: config.dailyFineAmount,
            gracePeriodDays: config.gracePeriodDays,
            maxFineLimit: config.maxFineLimit,
            holidays: config.holidays
        });

        const updatedBorrowing = await Borrowing.findByIdAndUpdate(
            borrowing._id,
            { $set: { fineAmount: borrowing.finePaid ? borrowing.fineAmount : fineAmount } },
            { returnDocument: "after" }
        );

        const book = await Book.findById(borrowing.book);
        if (book) {
            book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
            await book.save();

            // Priority-based allocation: highest priority first, then FIFO
            const nextReservation = await Reservation.findOne({
                book: book._id,
                status: "waiting"
            }).sort({ priority: -1, createdAt: 1 });

            if (nextReservation) {
                nextReservation.status = "ready";
                nextReservation.notifiedAt = now;
                nextReservation.expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
                await nextReservation.save();

                await sendNotification({
                    userId: nextReservation.user,
                    type: "reservation_ready",
                    title: "Reserved Book Ready",
                    message: `"${book.title}" is now available for pickup within 48 hours.`,
                    channels: ["in_app", "email", "sms", "whatsapp"]
                });
            }
        }

        await awardActivityPoints(borrowing.user, fineAmount === 0 ? 25 : 10).catch(() => {});
        await recordAudit({
            req,
            action: "BOOK_RETURNED",
            targetType: "Borrowing",
            targetId: borrowing._id,
            details: { fineAmount }
        });

        res.json({ message: "Book returned successfully", borrowing: updatedBorrowing });
    } catch (error) {
        next(error);
    }
};

const returnBook = async (req, res, next) =>
    processReturn({ _id: req.params.id, user: req.user.userId }, req, res, next);

const adminReturnBook = async (req, res, next) =>
    processReturn({ _id: req.params.id }, req, res, next);

/**
 * QR / Barcode / RFID Scan Station endpoint supporting issue & return by ISBN, ID, or RFID tag.
 */
const scanBorrowOrReturn = async (req, res, next) => {
    try {
        const bookCode = sanitizeString(req.body.bookCode, 120);
        const memberCode = sanitizeString(req.body.memberCode, 120);
        const action = req.body.action === "return" ? "return" : "issue";

        if (!bookCode) {
            return res.status(400).json({ message: "Scan a valid book QR, ISBN, or RFID tag." });
        }

        let parsedBookCode = bookCode;
        try {
            const parsed = JSON.parse(bookCode);
            if (parsed?.bookId) parsedBookCode = parsed.bookId;
        } catch {
            // Raw ISBN / RFID / ObjectId string
        }

        const bookQuery = mongoose.Types.ObjectId.isValid(parsedBookCode)
            ? { _id: parsedBookCode }
            : { $or: [{ isbn: parsedBookCode }, { rfidTag: parsedBookCode }] };

        const book = await Book.findOne(bookQuery);
        if (!book) {
            return res.status(404).json({ message: "No book matches scanned code." });
        }

        let targetUser = null;
        if (memberCode) {
            const userQuery = mongoose.Types.ObjectId.isValid(memberCode)
                ? { _id: memberCode }
                : { $or: [{ email: memberCode.toLowerCase() }, { usn: memberCode }] };
            targetUser = await User.findOne(userQuery);
        } else {
            targetUser = await User.findById(req.user.userId);
        }

        if (!targetUser) {
            return res.status(404).json({ message: "No member matches scanned ID/email/USN." });
        }

        if (action === "return") {
            return processReturn(
                { book: book._id, user: targetUser._id },
                req,
                res,
                next
            );
        }

        const result = await performBorrowForUser(
            String(targetUser._id),
            targetUser.role,
            String(book._id),
            req
        );
        return res.status(result.status).json(result.body);
    } catch (error) {
        next(error);
    }
};

const renewBook = async (req, res, next) => {
    try {
        await syncOverdueBorrowings(req.user.userId);
        const config = await getSystemConfig();

        const borrowing = await Borrowing.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!borrowing) return res.status(404).json({ message: "Borrowing record not found" });
        if (borrowing.status === "returned") {
            return res.status(400).json({ message: "Cannot renew a returned book." });
        }
        if (borrowing.status === "overdue") {
            return res.status(400).json({ message: "Overdue books cannot be renewed. Please return the book." });
        }
        if (borrowing.renewalCount >= (config.maxRenewals || 1)) {
            return res.status(400).json({ message: "Maximum renewal limit reached for this loan." });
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
        newDueDate.setDate(newDueDate.getDate() + (config.renewalDays || 7));

        borrowing.dueDate = newDueDate;
        borrowing.renewalCount += 1;
        await borrowing.save();

        res.json({ message: `Book renewed for ${config.renewalDays || 7} more days`, borrowing });
    } catch (error) {
        next(error);
    }
};

const waiveFine = async (req, res, next) => {
    try {
        const borrowing = await Borrowing.findByIdAndUpdate(
            req.params.id,
            { $set: { finePaid: true, fineAmount: 0 } },
            { returnDocument: "after" }
        )
            .populate("user", "name email")
            .populate("book", "title author category");

        if (!borrowing) return res.status(404).json({ message: "Borrowing record not found" });

        await recordAudit({
            req,
            action: "FINE_WAIVED",
            targetType: "Borrowing",
            targetId: borrowing._id
        });

        res.json({ message: "Fine cleared successfully", borrowing });
    } catch (error) {
        next(error);
    }
};

const getMyBorrowings = async (req, res, next) => {
    try {
        await syncOverdueBorrowings(req.user.userId);
        const borrowings = await Borrowing.find({ user: req.user.userId })
            .populate("book", "title author category image rating isbn shelfLocation branchName")
            .sort({ createdAt: -1 });
        res.json(borrowings);
    } catch (error) {
        next(error);
    }
};

const getAllBorrowings = async (_req, res, next) => {
    try {
        await syncOverdueBorrowings();
        const borrowings = await Borrowing.find()
            .populate("user", "name email role department isActive")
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
    scanBorrowOrReturn,
    renewBook,
    waiveFine,
    getMyBorrowings,
    getAllBorrowings
};
