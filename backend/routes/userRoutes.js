const express = require("express");
const {
    getAllUsers,
    toggleUserStatus,
    updateUserRole
} = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const validateObjectId = require("../middleware/validateObjectId");

const router = express.Router();

router.get("/", authMiddleware, adminMiddleware, getAllUsers);
router.put("/:id/toggle-status", authMiddleware, adminMiddleware, validateObjectId("id"), toggleUserStatus);
router.put("/:id/role", authMiddleware, adminMiddleware, validateObjectId("id"), updateUserRole);

module.exports = router;
