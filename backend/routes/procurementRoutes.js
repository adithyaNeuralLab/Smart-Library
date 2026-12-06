const express = require("express");
const {
    listVendors,
    createVendor,
    listProcurementRequests,
    createProcurementRequest,
    updateProcurementStatus
} = require("../controllers/procurementController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/vendors", authMiddleware, adminMiddleware, listVendors);
router.post("/vendors", authMiddleware, adminMiddleware, createVendor);
router.get("/requests", authMiddleware, listProcurementRequests);
router.post("/requests", authMiddleware, createProcurementRequest);
router.put("/requests/:id", authMiddleware, adminMiddleware, validateObjectId("id"), updateProcurementStatus);

module.exports = router;
