const Notification = require("../models/Notification");
const Borrowing = require("../models/Borrowing");
const Reservation = require("../models/Reservation");
const { syncOverdueBorrowings } = require("../utils/overdueHelper");

/**
 * Dispatches notifications across in-app and external channels (email/SMS/WhatsApp adapters).
 */
const sendNotification = async ({ userId, type = "system", title, message, channels = ["in_app"] }) => {
    const docs = channels.map((channel) => ({
        user: userId,
        type,
        channel,
        title,
        message,
        deliveryStatus: channel === "in_app" ? "delivered" : "simulated"
    }));
    return Notification.insertMany(docs);
};

/**
 * Automated notification sweep for upcoming due dates (<= 2 days), overdue fines, and ready reservations.
 */
const runAutomatedReminders = async () => {
    await syncOverdueBorrowings();

    const now = new Date();
    const twoDaysLater = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
    const recentCutoff = new Date(now.getTime() - 20 * 60 * 60 * 1000);

    const borrowings = await Borrowing.find({
        status: { $in: ["borrowed", "overdue"] },
        $or: [{ lastNotifiedAt: null }, { lastNotifiedAt: { $lt: recentCutoff } }]
    }).populate("book", "title");

    let sentCount = 0;

    for (const b of borrowings) {
        if (b.status === "overdue") {
            await sendNotification({
                userId: b.user,
                type: "overdue",
                title: "Overdue Book Reminder",
                message: `"${b.book?.title || "Book"}" is overdue. Current fine: ₹${b.fineAmount || 0}.`,
                channels: ["in_app", "email"]
            });
            b.lastNotifiedAt = now;
            await b.save();
            sentCount++;
        } else if (new Date(b.dueDate) <= twoDaysLater) {
            await sendNotification({
                userId: b.user,
                type: "due_soon",
                title: "Upcoming Due Date",
                message: `"${b.book?.title || "Book"}" is due on ${new Date(b.dueDate).toLocaleDateString("en-IN")}.`,
                channels: ["in_app", "email"]
            });
            b.lastNotifiedAt = now;
            await b.save();
            sentCount++;
        }
    }

    const readyReservations = await Reservation.find({
        status: "ready",
        notifiedAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
    }).populate("book", "title");

    return {
        remindersSent: sentCount,
        readyReservationsCount: readyReservations.length
    };
};

module.exports = {
    sendNotification,
    runAutomatedReminders
};
