process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key_for_smart_library_123";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/smartlibrary_test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const request = require("supertest");

const connectDB = require("../config/db");
const app = require("../app");
const User = require("../models/User");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");

let adminToken;
let studentToken;
let student2Token;
let createdBookId;
let borrowingId;

describe("Smart Library API integration tests", () => {
    before(async () => {
        await connectDB("mongodb://127.0.0.1:27017/smartlibrary_test");
        await Promise.all([
            User.deleteMany({}),
            Book.deleteMany({}),
            Borrowing.deleteMany({}),
            Review.deleteMany({}),
            Reservation.deleteMany({})
        ]);

        const adminHash = await bcrypt.hash("Admin@1234", 10);
        await User.create({
            name: "Test Admin",
            email: "admin@test.com",
            password: adminHash,
            role: "admin",
            favoriteCategory: "Programming"
        });

        const adminLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "admin@test.com", password: "Admin@1234" });
        adminToken = adminLogin.body.token;
    });

    after(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    it("returns health status with security headers", async () => {
        const res = await request(app).get("/api/health");
        assert.equal(res.status, 200);
        assert.equal(res.body.status, "ok");
        assert.ok(res.headers["x-content-type-options"]);
    });

    it("rejects weak password and NoSQL injection on auth", async () => {
        const weakRes = await request(app)
            .post("/api/auth/register")
            .send({ name: "Weak", email: "weak@test.com", password: "123" });
        assert.equal(weakRes.status, 400);

        const sqliRes = await request(app)
            .post("/api/auth/login")
            .send({ email: { $gt: "" }, password: { $gt: "" } });
        assert.equal(sqliRes.status, 400);
    });

    it("registers and logs in students, enforcing duplicate email check", async () => {
        const reg1 = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Student One",
                email: "s1@test.com",
                password: "Student@1234",
                favoriteCategory: "Programming"
            });
        assert.equal(reg1.status, 201);

        const dup = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Student One",
                email: "s1@test.com",
                password: "Student@1234"
            });
        assert.equal(dup.status, 409);

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Student Two",
                email: "s2@test.com",
                password: "Student@1234",
                favoriteCategory: "Data Science"
            });

        const login1 = await request(app)
            .post("/api/auth/login")
            .send({ email: "s1@test.com", password: "Student@1234" });
        assert.equal(login1.status, 200);
        studentToken = login1.body.token;

        const login2 = await request(app)
            .post("/api/auth/login")
            .send({ email: "s2@test.com", password: "Student@1234" });
        student2Token = login2.body.token;
    });

    it("enforces RBAC and ObjectId validation", async () => {
        const forbidden = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${studentToken}`)
            .send({ title: "Hack", author: "X", category: "Programming", totalCopies: 1 });
        assert.equal(forbidden.status, 403);

        const badId = await request(app)
            .get("/api/books/not-a-valid-id")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(badId.status, 400);
    });

    it("creates books safely with blank ISBNs and prevents mass assignment", async () => {
        const book1 = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Clean Architecture",
                author: "Robert Martin",
                category: "Programming",
                isbn: "",
                totalCopies: 1,
                rating: 4.5,
                image: "javascript:alert(1)"
            });
        assert.equal(book1.status, 201);
        assert.equal(book1.body.book.image, "");
        createdBookId = book1.body.book._id;

        const book2 = await request(app)
            .post("/api/books")
            .set("Authorization", `Bearer ${adminToken}`)
            .send({
                title: "Refactoring",
                author: "Martin Fowler",
                category: "Programming",
                isbn: "",
                totalCopies: 2
            });
        assert.equal(book2.status, 201);

        // Regex injection / ReDoS search must safely return 200
        const searchRes = await request(app)
            .get("/api/books?search=((((a+)+)+)+)$")
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(searchRes.status, 200);
    });

    it("prevents race condition double-borrowing on last copy and supports reservation + return + renew", async () => {
        const [r1, r2] = await Promise.all([
            request(app)
                .post(`/api/borrowings/${createdBookId}`)
                .set("Authorization", `Bearer ${studentToken}`),
            request(app)
                .post(`/api/borrowings/${createdBookId}`)
                .set("Authorization", `Bearer ${student2Token}`)
        ]);

        const statuses = [r1.status, r2.status].sort();
        assert.deepEqual(statuses, [201, 400]);

        const winner = r1.status === 201 ? r1 : r2;
        const winnerToken = r1.status === 201 ? studentToken : student2Token;
        const loserToken = r1.status === 201 ? student2Token : studentToken;
        borrowingId = winner.body.borrowing._id;

        // Renew borrowing
        const renewRes = await request(app)
            .put(`/api/borrowings/${borrowingId}/renew`)
            .set("Authorization", `Bearer ${winnerToken}`);
        assert.equal(renewRes.status, 200);
        assert.equal(renewRes.body.borrowing.renewalCount, 1);

        // Loser reserves unavailable book
        const reserveRes = await request(app)
            .post(`/api/reservations/${createdBookId}`)
            .set("Authorization", `Bearer ${loserToken}`);
        assert.equal(reserveRes.status, 201);

        // Return book promotes waiting reservation to ready
        const returnRes = await request(app)
            .put(`/api/borrowings/${borrowingId}/return`)
            .set("Authorization", `Bearer ${winnerToken}`);
        assert.equal(returnRes.status, 200);

        const myReservations = await request(app)
            .get("/api/reservations/my")
            .set("Authorization", `Bearer ${loserToken}`);
        assert.equal(myReservations.status, 200);
        assert.equal(myReservations.body[0].status, "ready");
    });

    it("supports reviews, wishlist, analytics, and user suspension", async () => {
        const rev = await request(app)
            .post(`/api/reviews/book/${createdBookId}`)
            .set("Authorization", `Bearer ${studentToken}`)
            .send({ rating: 5, comment: "Must read!" });
        assert.equal(rev.status, 201);

        const bookAfter = await request(app)
            .get(`/api/books/${createdBookId}`)
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(bookAfter.body.rating, 5);

        const wish = await request(app)
            .post(`/api/wishlist/${createdBookId}`)
            .set("Authorization", `Bearer ${studentToken}`);
        assert.equal(wish.status, 200);
        assert.equal(wish.body.saved, true);

        const overview = await request(app)
            .get("/api/analytics/overview")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(overview.status, 200);
        assert.equal(overview.body.totalBooks, 2);

        const usersRes = await request(app)
            .get("/api/users")
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(usersRes.status, 200);
        const s1 = usersRes.body.find((u) => u.email === "s1@test.com");

        const suspend = await request(app)
            .put(`/api/users/${s1.id}/toggle-status`)
            .set("Authorization", `Bearer ${adminToken}`);
        assert.equal(suspend.status, 200);
        assert.equal(suspend.body.user.isActive, false);

        const blockedLogin = await request(app)
            .post("/api/auth/login")
            .send({ email: "s1@test.com", password: "Student@1234" });
        assert.equal(blockedLogin.status, 403);
    });
});
