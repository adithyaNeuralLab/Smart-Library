const express = require("express");
const {
    listBranches,
    createBranch,
    listTransfers,
    createTransfer,
    updateTransferStatus
} = require("../controllers/branchController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/", authMiddleware, listBranches);
router.post("/", authMiddleware, adminMiddleware, createBranch);
router.get("/transfers", authMiddleware, adminMiddleware, listTransfers);
router.post("/transfers", authMiddleware, adminMiddleware, createTransfer);
router.put("/transfers/:id", authMiddleware, adminMiddleware, validateObjectId("id"), updateTransferStatus);

module.exports = router;
