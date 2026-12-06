const express = require("express");
const {
    runInventoryAudit,
    listAudits,
    updateBookConditionAndMaintenance
} = require("../controllers/inventoryController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/audits", authMiddleware, adminMiddleware, listAudits);
router.post("/audit", authMiddleware, adminMiddleware, runInventoryAudit);
router.put("/condition/:bookId", authMiddleware, adminMiddleware, validateObjectId("bookId"), updateBookConditionAndMaintenance);

module.exports = router;
