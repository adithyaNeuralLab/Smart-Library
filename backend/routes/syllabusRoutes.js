const express = require("express");
const {
    listSyllabus,
    upsertSyllabus,
    listCourseCollections,
    createCourseCollection
} = require("../controllers/syllabusController");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.get("/vtu", authMiddleware, listSyllabus);
router.post("/vtu", authMiddleware, adminMiddleware, upsertSyllabus);
router.get("/collections", authMiddleware, listCourseCollections);
router.post("/collections", authMiddleware, createCourseCollection);

module.exports = router;
