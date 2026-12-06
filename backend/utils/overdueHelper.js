const Borrowing = require("../models/Borrowing");
const { env } = require("../config/env");
const { getSystemConfig } = require("../services/configService");

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Counts chargeable overdue days excluding configured library holidays and grace period.
 */
const calculateOverdueDetails = (dueDate, referenceDate = new Date(), policy = {}) => {
    const due = new Date(dueDate);
    const ref = new Date(referenceDate);
    const dailyRate = policy.dailyFineAmount ?? env.dailyFineAmount;
    const graceDays = policy.gracePeriodDays ?? 0;
    const maxFine = policy.maxFineLimit ?? 10000;
    const holidaySet = new Set(policy.holidays || []);

    if (Number.isNaN(due.getTime()) || ref <= due) {
        return { overdueDays: 0, fineAmount: 0 };
    }

    const totalCalendarDays = Math.max(1, Math.ceil((ref - due) / MS_PER_DAY));
    let nonHolidayDays = 0;

    for (let i = 1; i <= totalCalendarDays; i++) {
        const d = new Date(due.getTime() + i * MS_PER_DAY);
        const iso = d.toISOString().slice(0, 10);
        if (!holidaySet.has(iso)) {
            nonHolidayDays++;
        }
    }

    const chargeableDays = Math.max(0, nonHolidayDays - graceDays);
    const fineAmount = Math.min(maxFine, chargeableDays * dailyRate);

    return {
        overdueDays: totalCalendarDays,
        fineAmount
    };
};

/**
 * Synchronizes overdue status and fines using active SystemConfig policy.
 */
const syncOverdueBorrowings = async (userId = null) => {
    const now = new Date();
    const filter = {
        status: { $in: ["borrowed", "overdue"] },
        dueDate: { $lt: now }
    };
    if (userId) filter.user = userId;

    const overdueRecords = await Borrowing.find(filter);
    if (overdueRecords.length === 0) return;

    const config = await getSystemConfig().catch(() => null);
    const policy = config
        ? {
              dailyFineAmount: config.dailyFineAmount,
              gracePeriodDays: config.gracePeriodDays,
              maxFineLimit: config.maxFineLimit,
              holidays: config.holidays
          }
        : {};

    const bulkOps = overdueRecords.map((record) => {
        const { fineAmount } = calculateOverdueDetails(record.dueDate, now, policy);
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
