const mongoose = require("mongoose");

const systemConfigSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            default: "global",
            unique: true
        },
        borrowingLimitsByRole: {
            student: { type: Number, default: 5 },
            faculty: { type: Number, default: 12 },
            guest: { type: Number, default: 1 },
            admin: { type: Number, default: 10 },
            librarian: { type: Number, default: 10 },
            assistant_librarian: { type: Number, default: 8 },
            super_admin: { type: Number, default: 20 }
        },
        loanDaysByRole: {
            student: { type: Number, default: 14 },
            faculty: { type: Number, default: 30 },
            guest: { type: Number, default: 7 },
            admin: { type: Number, default: 30 },
            librarian: { type: Number, default: 30 },
            assistant_librarian: { type: Number, default: 21 },
            super_admin: { type: Number, default: 30 }
        },
        renewalDays: { type: Number, default: 7 },
        maxRenewals: { type: Number, default: 1 },
        dailyFineAmount: { type: Number, default: 10 },
        gracePeriodDays: { type: Number, default: 1 },
        maxFineLimit: { type: Number, default: 500 },
        holidays: [{ type: String }], // YYYY-MM-DD
        operatingHours: {
            weekdays: { type: String, default: "08:30 AM – 08:00 PM" },
            saturday: { type: String, default: "09:00 AM – 04:00 PM" },
            sunday: { type: String, default: "Closed" }
        },
        academicCalendar: {
            semesterName: { type: String, default: "Odd Semester 2026-27" },
            examStartDate: { type: String, default: "2026-12-20" }
        },
        categories: [
            {
                type: String
            }
        ],
        notificationTemplates: {
            dueSoon: {
                type: String,
                default: "Reminder: '{{title}}' is due on {{dueDate}}. Please return or renew on time."
            },
            overdue: {
                type: String,
                default: "Alert: '{{title}}' is overdue. Current accrued fine: ₹{{fine}}."
            },
            reservationReady: {
                type: String,
                default: "Good news! Your reserved book '{{title}}' is now ready for pickup."
            }
        },
        lockoutMaxAttempts: { type: Number, default: 5 },
        lockoutMinutes: { type: Number, default: 15 }
    },
    { timestamps: true }
);

module.exports = mongoose.model("SystemConfig", systemConfigSchema);
