const express = require("express");
const {
    listEvents,
    createEvent,
    toggleEventRegistration,
    listGrievances,
    createGrievance,
    resolveGrievance
} = require("../controllers/eventGrievanceController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/events", authMiddleware, listEvents);
router.post("/events", authMiddleware, adminMiddleware, createEvent);
router.post("/events/:id/register", authMiddleware, validateObjectId("id"), toggleEventRegistration);

router.get("/grievances", authMiddleware, listGrievances);
router.post("/grievances", authMiddleware, createGrievance);
router.put("/grievances/:id", authMiddleware, adminMiddleware, validateObjectId("id"), resolveGrievance);

module.exports = router;
