const Borrowing = require("../models/Borrowing");
const { env } = require("../config/env");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Calculates overdue days and accrued fine amount for a borrowing record.
 * @param {Date|string} dueDate
 * @param {Date|string|null} [referenceDate]
 * @returns {{ overdueDays: number, fineAmount: number }}
 */
const calculateOverdueDetails = (dueDate, referenceDate = new Date()) => {
    const due = new Date(dueDate);
    const ref = new Date(referenceDate);
    if (Number.isNaN(due.getTime()) || ref <= due) {
        return { overdueDays: 0, fineAmount: 0 };
    }
    const overdueDays = Math.max(1, Math.ceil((ref - due) / MS_PER_DAY));
    return {
        overdueDays,
        fineAmount: overdueDays * env.dailyFineAmount
    };
};

/**
 * Synchronizes overdue status and fines for borrowings past their due date.
 * @param {string|null} [userId] Optional user filter.
 */
const syncOverdueBorrowings = async (userId = null) => {
    const now = new Date();
    const filter = {
        status: { $in: ["borrowed", "overdue"] },
        dueDate: { $lt: now }
    };
    if (userId) {
        filter.user = userId;
    }

    const overdueRecords = await Borrowing.find(filter);
    if (overdueRecords.length === 0) return;

    const bulkOps = overdueRecords.map((record) => {
        const { fineAmount } = calculateOverdueDetails(record.dueDate, now);
        return {
            updateOne: {
                filter: { _id: record._id },
                update: {
                    $set: {
                        status: "overdue",
                        fineAmount: record.finePaid ? record.fineAmount : fineAmount
                    }
                }
            }
        };
    });

    await Borrowing.bulkWrite(bulkOps);
};

module.exports = {
    calculateOverdueDetails,
    syncOverdueBorrowings
};
