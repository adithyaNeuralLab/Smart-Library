const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");

const User = require("../models/User");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");


// ==========================================
// BOOK DATA
// ==========================================

const books = [
    {
        title: "Clean Code",
        author: "Robert C. Martin",
        category: "Programming",
        description: "A practical guide to writing clean and maintainable code.",
        isbn: "9780132350884",
        publishedYear: 2008,
        price: 550,
        rating: 4.8,
        totalCopies: 5,
        image: "https://images.unsplash.com/photo-1544947950-fa07a98d237f"
    },

    {
        title: "Java Programming",
        author: "Herbert Schildt",
        category: "Programming",
        description: "Complete guide to Java programming.",
        isbn: "9781260440232",
        publishedYear: 2020,
        price: 600,
        rating: 4.6,
        totalCopies: 4
    },

    {
        title: "Python Crash Course",
        author: "Eric Matthes",
        category: "Programming",
        description: "Introduction to Python programming.",
        isbn: "9781593279288",
        publishedYear: 2019,
        price: 500,
        rating: 4.7,
        totalCopies: 6
    },

    {
        title: "Data Science Handbook",
        author: "Jake VanderPlas",
        category: "Data Science",
        description: "Practical guide to data science.",
        isbn: "9781491912058",
        publishedYear: 2016,
        price: 700,
        rating: 4.7,
        totalCopies: 3
    },

    {
        title: "Hands-On Machine Learning",
        author: "Aurélien Géron",
        category: "Machine Learning",
        description: "Machine learning with practical examples.",
        isbn: "9781098125974",
        publishedYear: 2022,
        price: 850,
        rating: 4.9,
        totalCopies: 4
    },

    {
        title: "Artificial Intelligence",
        author: "Stuart Russell",
        category: "Artificial Intelligence",
        description: "Introduction to artificial intelligence.",
        isbn: "9780134610993",
        publishedYear: 2021,
        price: 900,
        rating: 4.8,
        totalCopies: 3
    },

    {
        title: "MongoDB Basics",
        author: "John Smith",
        category: "Database",
        description: "Introduction to MongoDB and NoSQL.",
        isbn: "9781234567890",
        publishedYear: 2022,
        price: 500,
        rating: 4.4,
        totalCopies: 5
    },

    {
        title: "Database System Concepts",
        author: "Abraham Silberschatz",
        category: "Database",
        description: "Fundamentals of database systems.",
        isbn: "9780078022159",
        publishedYear: 2019,
        price: 750,
        rating: 4.6,
        totalCopies: 4
    },

    {
        title: "Computer Networks",
        author: "Andrew Tanenbaum",
        category: "Networking",
        description: "Complete introduction to computer networking.",
        isbn: "9780132126953",
        publishedYear: 2018,
        price: 800,
        rating: 4.5,
        totalCopies: 3
    },

    {
        title: "Computer Networking Essentials",
        author: "Jeffrey Beasley",
        category: "Networking",
        description: "Networking concepts for beginners.",
        isbn: "9780131358384",
        publishedYear: 2017,
        price: 650,
        rating: 4.2,
        totalCopies: 4
    },

    {
        title: "Cloud Computing",
        author: "Rajkumar Buyya",
        category: "Cloud Computing",
        description: "Introduction to cloud computing technologies.",
        isbn: "9781118890647",
        publishedYear: 2019,
        price: 720,
        rating: 4.6,
        totalCopies: 4
    },

    {
        title: "AWS for Beginners",
        author: "Andy Vickler",
        category: "Cloud Computing",
        description: "Getting started with AWS.",
        isbn: "9781801819821",
        publishedYear: 2021,
        price: 480,
        rating: 4.3,
        totalCopies: 5
    },

    {
        title: "Cyber Security Fundamentals",
        author: "Chuck Easttom",
        category: "Cyber Security",
        description: "Introduction to cyber security.",
        isbn: "9780135774779",
        publishedYear: 2020,
        price: 650,
        rating: 4.5,
        totalCopies: 4
    },

    {
        title: "Ethical Hacking",
        author: "Daniel Graham",
        category: "Cyber Security",
        description: "Fundamentals of ethical hacking.",
        isbn: "9781260454550",
        publishedYear: 2021,
        price: 700,
        rating: 4.6,
        totalCopies: 3
    },

    {
        title: "The Alchemist",
        author: "Paulo Coelho",
        category: "Fiction",
        description: "A famous inspirational novel.",
        isbn: "9780061122415",
        publishedYear: 1988,
        price: 300,
        rating: 4.5,
        totalCopies: 6
    },

    {
        title: "The Kite Runner",
        author: "Khaled Hosseini",
        category: "Fiction",
        description: "A story about friendship and redemption.",
        isbn: "9781594631931",
        publishedYear: 2003,
        price: 350,
        rating: 4.7,
        totalCopies: 5
    },

    {
        title: "Atomic Habits",
        author: "James Clear",
        category: "Self Help",
        description: "A guide to building better habits.",
        isbn: "9781847941831",
        publishedYear: 2018,
        price: 450,
        rating: 4.9,
        totalCopies: 7
    },

    {
        title: "The Power of Habit",
        author: "Charles Duhigg",
        category: "Self Help",
        description: "Understanding habits and behavior.",
        isbn: "9780812981605",
        publishedYear: 2012,
        price: 400,
        rating: 4.6,
        totalCopies: 5
    },

    {
        title: "Deep Work",
        author: "Cal Newport",
        category: "Self Help",
        description: "Rules for focused success.",
        isbn: "9781455586691",
        publishedYear: 2016,
        price: 500,
        rating: 4.8,
        totalCopies: 4
    },

    {
        title: "Don't Make Me Think",
        author: "Steve Krug",
        category: "Web Development",
        description: "Usability and web design fundamentals.",
        isbn: "9780321965516",
        publishedYear: 2014,
        price: 550,
        rating: 4.7,
        totalCopies: 3
    },

    {
        title: "HTML and CSS",
        author: "Jon Duckett",
        category: "Web Development",
        description: "Learn HTML and CSS visually.",
        isbn: "9781118008188",
        publishedYear: 2011,
        price: 600,
        rating: 4.6,
        totalCopies: 5
    },

    {
        title: "JavaScript: The Good Parts",
        author: "Douglas Crockford",
        category: "Web Development",
        description: "Important concepts in JavaScript.",
        isbn: "9780596517748",
        publishedYear: 2008,
        price: 450,
        rating: 4.4,
        totalCopies: 4
    },

    {
        title: "React Up and Running",
        author: "Stoyan Stefanov",
        category: "Web Development",
        description: "Building web applications using React.",
        isbn: "9781491931820",
        publishedYear: 2016,
        price: 600,
        rating: 4.5,
        totalCopies: 3
    },

    {
        title: "Spring Boot in Action",
        author: "Craig Walls",
        category: "Java",
        description: "Building applications with Spring Boot.",
        isbn: "9781617292545",
        publishedYear: 2015,
        price: 650,
        rating: 4.8,
        totalCopies: 4
    },

    {
        title: "Effective Java",
        author: "Joshua Bloch",
        category: "Java",
        description: "Best practices for Java programming.",
        isbn: "9780134685991",
        publishedYear: 2018,
        price: 700,
        rating: 4.9,
        totalCopies: 3
    },

    {
        title: "Operating System Concepts",
        author: "Abraham Silberschatz",
        category: "Operating Systems",
        description: "Fundamentals of operating systems.",
        isbn: "9781119800361",
        publishedYear: 2021,
        price: 750,
        rating: 4.5,
        totalCopies: 4
    },

    {
        title: "Modern Operating Systems",
        author: "Andrew Tanenbaum",
        category: "Operating Systems",
        description: "Advanced operating system concepts.",
        isbn: "9780133591620",
        publishedYear: 2014,
        price: 800,
        rating: 4.4,
        totalCopies: 3
    },

    {
        title: "Design Patterns",
        author: "Erich Gamma",
        category: "Software Engineering",
        description: "Reusable object-oriented software design.",
        isbn: "9780201633610",
        publishedYear: 1994,
        price: 650,
        rating: 4.8,
        totalCopies: 3
    },

    {
        title: "Software Engineering",
        author: "Ian Sommerville",
        category: "Software Engineering",
        description: "Software engineering principles and practices.",
        isbn: "9780133943030",
        publishedYear: 2015,
        price: 850,
        rating: 4.6,
        totalCopies: 4
    },

    {
        title: "The Pragmatic Programmer",
        author: "David Thomas",
        category: "Programming",
        description: "Practical software development advice.",
        isbn: "9780135957059",
        publishedYear: 2019,
        price: 600,
        rating: 4.9,
        totalCopies: 5
    }
];


// ==========================================
// MAIN SEED FUNCTION
// ==========================================

const seedData = async () => {

    try {

        await connectDB();

        console.log("Clearing old demo data...");

        await Borrowing.deleteMany({});
        await Review.deleteMany({});
        await Reservation.deleteMany({});
        await Book.deleteMany({});

        // Ensure default admin and demo students exist
        const adminExists = await User.findOne({ email: "admin@smartlibrary.com" });
        if (!adminExists) {
            const adminPassword = await bcrypt.hash("Admin@1234", 12);
            await User.create({
                name: "Library Admin",
                email: "admin@smartlibrary.com",
                password: adminPassword,
                role: "admin",
                favoriteCategory: "Programming"
            });
        }

        let students = await User.find({ role: "student" }).limit(5);
        if (students.length === 0) {
            const studentPassword = await bcrypt.hash("Student@1234", 12);
            students = await User.insertMany([
                {
                    name: "Aarav Sharma",
                    email: "student1@smartlibrary.com",
                    password: studentPassword,
                    role: "student",
                    favoriteCategory: "Programming"
                },
                {
                    name: "Priya Nair",
                    email: "student2@smartlibrary.com",
                    password: studentPassword,
                    role: "student",
                    favoriteCategory: "Machine Learning"
                }
            ]);
            console.log("Created demo student accounts (student1@smartlibrary.com / Student@1234)");
        }

        console.log("Creating books...");

        const createdBooks = await Book.insertMany(
            books.map((book) => ({
                ...book,
                availableCopies: book.totalCopies
            }))
        );

        console.log(`${createdBooks.length} books created`);

        // ======================================
        // CREATE BORROWING RECORDS
        // ======================================

        const borrowings = [];
        const activePairs = new Set();

        for (let i = 0; i < 25; i++) {
            const student = students[i % students.length];
            const book = createdBooks[i % createdBooks.length];

            const issueDate = new Date();
            issueDate.setDate(issueDate.getDate() - (i * 3));

            const dueDate = new Date(issueDate);
            dueDate.setDate(dueDate.getDate() + 14);

            let status;
            let returnDate = null;
            let fineAmount = 0;

            const pairKey = `${student._id}:${book._id}`;
            if (i % 5 === 0 && !activePairs.has(pairKey)) {
                activePairs.add(pairKey);
                if (dueDate < new Date()) {
                    status = "overdue";
                    const days = Math.ceil((Date.now() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                    fineAmount = days * 10;
                } else {
                    status = "borrowed";
                }
            } else {
                status = "returned";
                returnDate = new Date(issueDate);
                returnDate.setDate(returnDate.getDate() + 7);
            }

            borrowings.push({
                user: student._id,
                book: book._id,
                issueDate,
                dueDate,
                returnDate,
                status,
                fineAmount
            });
        }

        await Borrowing.insertMany(borrowings);

        // ======================================
        // UPDATE AVAILABLE COPIES
        // ======================================

        const activeBorrowings = await Borrowing.find({
            status: { $in: ["borrowed", "overdue"] }
        });

        for (const borrowing of activeBorrowings) {
            await Book.findByIdAndUpdate(borrowing.book, {
                $inc: { availableCopies: -1 }
            });
        }

        console.log(`${borrowings.length} borrowing records created`);
        console.log("Demo data inserted successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Seed error:", error);
        process.exit(1);
    }
};

seedData();