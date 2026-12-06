const LibraryEvent = require("../models/LibraryEvent");
const Grievance = require("../models/Grievance");
const { sanitizeString } = require("../utils/sanitize");
const { recordAudit } = require("../utils/auditLogger");

const listEvents = async (_req, res, next) => {
    try {
        const events = await LibraryEvent.find()
            .populate("createdBy", "name")
            .sort({ eventDate: 1 });
        res.json(events);
    } catch (error) {
        next(error);
    }
};

const createEvent = async (req, res, next) => {
    try {
        const title = sanitizeString(req.body.title, 150);
        const eventDate = new Date(req.body.eventDate);
        if (!title || Number.isNaN(eventDate.getTime())) {
            return res.status(400).json({ message: "Valid event title and date are required" });
        }

        const event = await LibraryEvent.create({
            title,
            type: ["exhibition", "reading_club", "author_session", "workshop", "competition"].includes(req.body.type)
                ? req.body.type
                : "workshop",
            description: sanitizeString(req.body.description, 1000),
            venue: sanitizeString(req.body.venue, 120) || "Central Library Auditorium",
            eventDate,
            capacity: Math.max(1, Number(req.body.capacity) || 100),
            createdBy: req.user.userId
        });

        await recordAudit({ req, action: "EVENT_CREATED", targetType: "LibraryEvent", targetId: event._id, details: { title } });
        res.status(201).json({ message: "Library event created", event });
    } catch (error) {
        next(error);
    }
};

const toggleEventRegistration = async (req, res, next) => {
    try {
        const event = await LibraryEvent.findById(req.params.id);
        if (!event) return res.status(404).json({ message: "Event not found" });

        const idx = event.attendees.findIndex((id) => String(id) === req.user.userId);
        let registered;
        if (idx >= 0) {
            event.attendees.splice(idx, 1);
            registered = false;
        } else {
            if (event.attendees.length >= event.capacity) {
                return res.status(400).json({ message: "Event capacity is full" });
            }
            event.attendees.push(req.user.userId);
            registered = true;
        }

        await event.save();
        res.json({
            message: registered ? "Registered for event!" : "Registration cancelled",
            registered,
            attendeeCount: event.attendees.length
        });
    } catch (error) {
        next(error);
    }
};

const listGrievances = async (req, res, next) => {
    try {
        const isStaff = ["super_admin", "librarian", "assistant_librarian", "admin"].includes(req.user.role);
        const filter = isStaff ? {} : { user: req.user.userId };
        const items = await Grievance.find(filter)
            .populate("user", "name email role department")
            .populate("resolvedBy", "name")
            .sort({ createdAt: -1 });
        res.json(items);
    } catch (error) {
        next(error);
    }
};

const createGrievance = async (req, res, next) => {
    try {
        const subject = sanitizeString(req.body.subject, 150);
        const description = sanitizeString(req.body.description, 2000);
        if (!subject || !description) {
            return res.status(400).json({ message: "Subject and description are required" });
        }

        const item = await Grievance.create({
            user: req.user.userId,
            category: ["book_availability", "facility", "digital_access", "fine_dispute", "service_feedback", "other"].includes(req.body.category)
                ? req.body.category
                : "other",
            subject,
            description,
            serviceRating: Math.min(5, Math.max(1, Number(req.body.serviceRating) || 5))
        });
        res.status(201).json({ message: "Feedback / issue submitted successfully", grievance: item });
    } catch (error) {
        next(error);
    }
};

const resolveGrievance = async (req, res, next) => {
    try {
        const { status, adminResponse } = req.body;
        if (!["open", "in_progress", "resolved", "closed"].includes(status)) {
            return res.status(400).json({ message: "Invalid grievance status" });
        }

        const update = {
            status,
            adminResponse: sanitizeString(adminResponse, 1000)
        };
        if (status === "resolved" || status === "closed") {
            update.resolvedBy = req.user.userId;
            update.resolvedAt = new Date();
        }

        const grievance = await Grievance.findByIdAndUpdate(
            req.params.id,
            { $set: update },
            { returnDocument: "after" }
        );
        if (!grievance) return res.status(404).json({ message: "Grievance not found" });

        await recordAudit({
            req,
            action: "GRIEVANCE_UPDATED",
            targetType: "Grievance",
            targetId: grievance._id,
            details: { status }
        });

        res.json({ message: "Grievance updated", grievance });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listEvents,
    createEvent,
    toggleEventRegistration,
    listGrievances,
    createGrievance,
    resolveGrievance
};
