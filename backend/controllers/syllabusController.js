const VTUSyllabus = require("../models/VTUSyllabus");
const CourseCollection = require("../models/CourseCollection");
const { sanitizeString, escapeRegex } = require("../utils/sanitize");

const listSyllabus = async (req, res, next) => {
    try {
        const department = sanitizeString(req.query.department, 40);
        const semester = Number(req.query.semester);
        const q = sanitizeString(req.query.q, 80);

        const query = {};
        if (department && department !== "All") query.department = department;
        if (semester >= 1 && semester <= 8) query.semester = semester;
        if (q) {
            const safeRegex = new RegExp(escapeRegex(q), "i");
            query.$or = [{ subjectCode: safeRegex }, { subjectName: safeRegex }];
        }

        const items = await VTUSyllabus.find(query)
            .populate("recommendedBooks", "title author category rating availableCopies totalCopies image")
            .sort({ semester: 1, subjectCode: 1 });
        res.json(items);
    } catch (error) {
        next(error);
    }
};

const upsertSyllabus = async (req, res, next) => {
    try {
        const subjectCode = sanitizeString(req.body.subjectCode, 20).toUpperCase();
        const subjectName = sanitizeString(req.body.subjectName, 150);
        const department = sanitizeString(req.body.department, 40) || "CSE";
        const semester = Math.min(8, Math.max(1, Number(req.body.semester) || 4));
        const scheme = sanitizeString(req.body.scheme, 40) || "2022 Scheme";

        if (!subjectCode || !subjectName) {
            return res.status(400).json({ message: "Subject code and name are required" });
        }

        const syllabus = await VTUSyllabus.findOneAndUpdate(
            { subjectCode },
            {
                $set: {
                    scheme,
                    department,
                    semester,
                    subjectName,
                    modules: Array.isArray(req.body.modules) ? req.body.modules : [],
                    recommendedBooks: Array.isArray(req.body.recommendedBooks) ? req.body.recommendedBooks : [],
                    referenceTitles: Array.isArray(req.body.referenceTitles) ? req.body.referenceTitles : []
                }
            },
            { upsert: true, returnDocument: "after" }
        );

        res.status(201).json({ message: "VTU syllabus mapping saved", syllabus });
    } catch (error) {
        next(error);
    }
};

const listCourseCollections = async (req, res, next) => {
    try {
        const department = sanitizeString(req.query.department, 40);
        const query = department && department !== "All" ? { department } : {};
        const collections = await CourseCollection.find(query)
            .populate("faculty", "name email department")
            .populate("books", "title author category availableCopies rating")
            .sort({ createdAt: -1 });
        res.json(collections);
    } catch (error) {
        next(error);
    }
};

const createCourseCollection = async (req, res, next) => {
    try {
        if (!["faculty", "librarian", "admin", "super_admin"].includes(req.user.role)) {
            return res.status(403).json({ message: "Only faculty or staff can publish course collections" });
        }

        const title = sanitizeString(req.body.title, 150);
        const courseCode = sanitizeString(req.body.courseCode, 20).toUpperCase();
        if (!title || !courseCode) {
            return res.status(400).json({ message: "Collection title and course code are required" });
        }

        const collection = await CourseCollection.create({
            title,
            courseCode,
            department: sanitizeString(req.body.department, 40) || req.user.department || "CSE",
            semester: Math.min(8, Math.max(1, Number(req.body.semester) || 4)),
            description: sanitizeString(req.body.description, 500),
            faculty: req.user.userId,
            books: Array.isArray(req.body.books) ? req.body.books : []
        });

        res.status(201).json({ message: "Course reading collection published", collection });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    listSyllabus,
    upsertSyllabus,
    listCourseCollections,
    createCourseCollection
};
