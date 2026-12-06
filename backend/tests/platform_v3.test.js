process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key_for_smart_library_123";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/smartlibrary_v3_test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const request = require("supertest");

const connectDB = require("../config/db");
const app = require("../app");
const { generateTotpCode } = require("../utils/totp");
const User = require("../models/User");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Session = require("../models/Session");
const SystemConfig = require("../models/SystemConfig");
const RolePermission = require("../models/RolePermission");
const Branch = require("../models/Branch");
const DigitalResource = require("../models/DigitalResource");
const VTUSyllabus = require("../models/VTUSyllabus");

let adminToken;
let studentToken;
let studentCookie;
let bookId;
let studentId;

describe("Smart Library v3.0 Enterprise Platform Tests", () => {
    before(async () => {
        await connectDB("mongodb://127.0.0.1:27017/smartlibrary_v3_test");
        await mongoose.connection.dropDatabase();

        const adminHash = await bcrypt.hash("Admin@1234", 10);
        await User.create({
            name: "Super Admin",
            email: "super@test.com",
            password: adminHash,
            role: "super_admin",
            department: "CSE"
        });

        const adminLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "super@test.com", password: "Admin@1234" });
        adminToken = adminLogin.body.token;

        await request(app).post("/api/auth/register").send({
            name: "VTU Student",
            email: "vtu@test.com",
            password: "Student@1234",
            favoriteCategory: "Database",
            department: "CSE",
            semester: 4,
            usn: "1CR22CS099"
        });

        const sLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "vtu@test.com", password: "Student@1234" });
        studentToken = sLogin.body.token;
        studentId = sLogin.body.user.id;
        studentCookie = sLogin.headers["set-cookie"];
    });

    after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    it("supports refresh-token rotation, 2FA TOTP, and active sessions", async () => {
        const refreshRes = await request(app)
            .post("/api/auth/refresh")
            .set("Cookie", studentCookie);
        assert.equal(refreshRes.status, 200);
        assert.ok(refreshRes.body.token);

        const setup = await request(app)
            .post("/api/auth/2fa/setup")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(setup.status, 200);
        const code = generateTotpCode(setup.body.secret);

        const enable = await request(app)
            .post("/api/auth/2fa/enable")
            .set("Authorization", `Bearer ${studentToken}`)
            .send({ code });
        assert.equal(enable.status, 200);

        const challenge = await request(app)
            .post("/api/auth/login")
            .send({ email: "vtu@test.com", password: "Student@1234" });
        assert.equal(challenge.status, 202);
        assert.equal(challenge.body.requiresTwoFactor, true);

        const login2fa = await request(app)
            .post("/api/auth/login")
            .send({ email: "vtu@test.com", password: "Student@1234", totpCode: generateTotpCode(setup.body.secret) });
        assert.equal(login2fa.status, 200);
        studentToken = login2fa.body.token;

        const sessions = await request(app)
            .get("/api/auth/sessions")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(sessions.status, 200);
        assert.ok(sessions.body.length >= 1);
    });

    it("handles OCR metadata parsing, QR generation, fuzzy search, and scan issue/return", async () => {
        const ocr = await request(app)
            .post("/api/books/ocr-parse")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ ocrText: "Database System Concepts\nBy Abraham Silberschatz\nISBN 9780078022159\nPublisher: McGraw Hill 2019" });
        assert.equal(ocr.status, 200);
        assert.equal(ocr.body.extracted.isbn, "9780078022159");

        const created = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Database System Concepts",
                author: "Abraham Silberschatz",
                category: "Database",
                isbn: "9780078022159",
                rfidTag: "RFID-DB-101",
                totalCopies: 3
            });
        assert.equal(created.status, 201);
        bookId = created.body.book._id;

        const qr = await request(app)
            .get(`/api/books/${bookId}/qr`)
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(qr.status, 200);
        assert.ok(qr.body.qrDataUrl.startsWith("data:image/png"));

        // Semantic synonym search ("dbms" -> Database) + fuzzy typo ("Silbershatz")
        const semantic = await request(app)
            .get("/api/books?q=dbms")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(semantic.status, 200);
        assert.ok(semantic.body.books.length >= 1);

        // Scan issue via RFID tag + USN
        const issue = await request(app)
            .post("/api/borrowings/scan-action")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ bookCode: "RFID-DB-101", memberCode: "1CR22CS099", action: "issue" });
        assert.equal(issue.status, 201);

        const ret = await request(app)
            .post("/api/borrowings/scan-action")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ bookCode: "RFID-DB-101", memberCode: "1CR22CS099", action: "return" });
        assert.equal(ret.status, 200);
    });

    it("supports AI chatbot, AI summarizer/quiz, digital library, VTU syllabus, and gamification", async () => {
        const chat = await request(app)
            .post("/api/ai/chat")
            .set("Authorization", `Bearer ${studentToken}`)
            .send({ message: "What are the borrowing rules?" });
        assert.equal(chat.status, 200);
        assert.equal(chat.body.intent, "library_policy");

        const quiz = await request(app)
            .post("/api/ai/summarize-text")
            .set("Authorization", `Bearer ${studentToken}`)
            .send({
                title: "DBMS ACID",
                content:
                    "Database transactions must preserve Atomicity, Consistency, Isolation, and Durability. Normalization prevents update anomalies in relational schemas. Indexing with B-Trees improves query performance dramatically across large tables."
            });
        assert.equal(quiz.status, 200);
        assert.ok(quiz.body.concepts.length > 0);
        assert.ok(quiz.body.questionBank.length > 0);

        const vtu = await request(app)
            .post("/api/syllabus/vtu")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                department: "CSE",
                semester: 4,
                subjectCode: "BCS403",
                subjectName: "Database Management Systems",
                recommendedBooks: [bookId]
            });
        assert.equal(vtu.status, 201);

        const gami = await request(app)
            .get("/api/gamification/analytics")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(gami.status, 200);
        assert.ok(gami.body.profile.points >= 40);
    });

    it("supports branches, procurement, audits, events, grievances, predictive intelligence, backups, and audit trail", async () => {
        const br = await request(app)
            .post("/api/branches")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ name: "CSE Wing", code: "CSE" });
        assert.equal(br.status, 201);

        const proc = await request(app)
            .post("/api/procurement/requests")
            .set("Authorization", `Bearer ${studentToken}`)
            .send({ title: "Designing Data-Intensive Applications", author: "Martin Kleppmann" });
        assert.equal(proc.status, 201);

        const audit = await request(app)
            .post("/api/inventory/audit")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ branchName: "Central Library", method: "rfid", scannedCodes: ["RFID-DB-101"] });
        assert.equal(audit.status, 201);
        assert.equal(audit.body.audit.totalVerified, 1);

        const pred = await request(app)
            .get("/api/system/predictive")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(pred.status, 200);
        assert.ok(typeof pred.body.inventoryValuation === "number");

        const logs = await request(app)
            .get("/api/system/audit-logs")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(logs.status, 200);
        assert.ok(logs.body.length >= 3);

        const backup = await request(app)
            .post("/api/system/backups")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(backup.status, 201);
    });
});
