const express = require("express");
const {
    createReservation,
    getMyReservations,
    cancelReservation
} = require("../controllers/reservationController");
const authMiddleware = require("../middleware/authMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/my", authMiddleware, getMyReservations);
router.post("/:bookId", authMiddleware, validateObjectId("bookId"), createReservation);
router.put("/:id/cancel", authMiddleware, validateObjectId("id"), cancelReservation);

module.exports = router;
