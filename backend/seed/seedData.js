const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");

const User = require("../models/User");
const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const Review = require("../models/Review");
const Reservation = require("../models/Reservation");
const Branch = require("../models/Branch");
const VTUSyllabus = require("../models/VTUSyllabus");
const DigitalResource = require("../models/DigitalResource");
const LibraryEvent = require("../models/LibraryEvent");
const ReadingChallenge = require("../models/ReadingChallenge");
const Vendor = require("../models/Vendor");
const { getSystemConfig, ensureRolePermissions } = require("../services/configService");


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

        // Ensure default admin, faculty, and demo students exist
        let adminUser = await User.findOne({ email: "admin@smartlibrary.com" });
        if (!adminUser) {
            const adminPassword = await bcrypt.hash("Admin@1234", 12);
            adminUser = await User.create({
                name: "Library Admin",
                email: "admin@smartlibrary.com",
                password: adminPassword,
                role: "admin",
                department: "Administration",
                favoriteCategory: "Programming",
                emailVerified: true
            });
        }

        let facultyUser = await User.findOne({ email: "faculty@smartlibrary.com" });
        if (!facultyUser) {
            const facultyPassword = await bcrypt.hash("Faculty@1234", 12);
            facultyUser = await User.create({
                name: "Dr. Kavitha Rao",
                email: "faculty@smartlibrary.com",
                password: facultyPassword,
                role: "faculty",
                department: "CSE",
                favoriteCategory: "Artificial Intelligence",
                emailVerified: true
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
                    department: "CSE",
                    semester: 5,
                    usn: "1CR22CS001",
                    points: 120,
                    badges: ["First Book", "Avid Reader", "Century Points"],
                    readingStreak: 4,
                    favoriteCategory: "Programming",
                    emailVerified: true
                },
                {
                    name: "Priya Nair",
                    email: "student2@smartlibrary.com",
                    password: studentPassword,
                    role: "student",
                    department: "AIML",
                    semester: 5,
                    usn: "1CR22AI014",
                    points: 95,
                    badges: ["First Book", "Streak Master"],
                    readingStreak: 3,
                    favoriteCategory: "Machine Learning",
                    emailVerified: true
                }
            ]);
            console.log("Created demo student accounts (student1@smartlibrary.com / Student@1234)");
        }

        await Promise.all([getSystemConfig(), ensureRolePermissions()]);

        // Branches
        await Branch.deleteMany({});
        const branches = await Branch.insertMany([
            { name: "Central Library", code: "CEN", campus: "Main Campus", section: "General & Reference", department: "All" },
            { name: "CSE Departmental Library", code: "CSE", campus: "Engineering Block B", section: "Computing & AI", department: "CSE" },
            { name: "Research & PG Wing", code: "RES", campus: "Innovation Center", section: "Journals & Theses", department: "AIML" }
        ]);

        console.log("Creating books...");

        const createdBooks = await Book.insertMany(
            books.map((book, idx) => ({
                ...book,
                availableCopies: book.totalCopies,
                branch: branches[idx % branches.length]._id,
                branchName: branches[idx % branches.length].name,
                rfidTag: `RFID-SL-${String(1001 + idx)}`,
                publisher: book.publisher || (idx % 2 === 0 ? "Pearson Education" : "O'Reilly Media"),
                edition: book.edition || "4th Edition",
                language: "English",
                shelfLocation: {
                    aisle: `A${(idx % 5) + 1}`,
                    rack: `R${(idx % 4) + 1}`,
                    shelf: `S${(idx % 3) + 1}`
                }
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

        // VTU Syllabus Mappings
        await VTUSyllabus.deleteMany({});
        const findBooksByCat = (cat) => createdBooks.filter((b) => b.category === cat).slice(0, 3).map((b) => b._id);
        await VTUSyllabus.insertMany([
            {
                scheme: "2022 Scheme",
                department: "CSE",
                semester: 4,
                subjectCode: "BCS403",
                subjectName: "Database Management Systems",
                modules: [
                    { number: 1, title: "ER Model & Relational Algebra", topics: ["Entities", "Normalization", "SQL"] },
                    { number: 2, title: "Transaction Processing & NoSQL", topics: ["ACID", "Concurrency", "MongoDB"] }
                ],
                recommendedBooks: findBooksByCat("Database"),
                referenceTitles: ["Fundamentals of Database Systems - Elmasri & Navathe"]
            },
            {
                scheme: "2022 Scheme",
                department: "CSE",
                semester: 5,
                subjectCode: "BCS502",
                subjectName: "Computer Networks",
                modules: [
                    { number: 1, title: "Application & Transport Layer", topics: ["HTTP", "TCP", "UDP", "Congestion Control"] },
                    { number: 2, title: "Network Layer & Routing", topics: ["IPv4", "OSPF", "BGP"] }
                ],
                recommendedBooks: findBooksByCat("Networking"),
                referenceTitles: ["Computer Networking: A Top-Down Approach - Kurose & Ross"]
            },
            {
                scheme: "2022 Scheme",
                department: "AIML",
                semester: 5,
                subjectCode: "BAI501",
                subjectName: "Machine Learning & Deep Learning",
                modules: [
                    { number: 1, title: "Supervised Learning", topics: ["Regression", "Decision Trees", "SVM"] },
                    { number: 2, title: "Neural Networks", topics: ["Backpropagation", "CNN", "Transformers"] }
                ],
                recommendedBooks: findBooksByCat("Machine Learning").concat(findBooksByCat("Artificial Intelligence")),
                referenceTitles: ["Hands-On Machine Learning - Aurélien Géron"]
            }
        ]);

        // Digital Library Resources
        await DigitalResource.deleteMany({});
        await DigitalResource.insertMany([
            {
                title: "VTU BCS403 DBMS Complete Module Notes",
                author: "Dr. Kavitha Rao",
                category: "Database",
                type: "notes",
                subjectCode: "BCS403",
                department: "CSE",
                description: "Comprehensive module notes covering relational algebra, normalization (1NF to BCNF), ACID transactions, and NoSQL document stores.",
                extractedText:
                    "Database Management Systems organize structured and unstructured information efficiently. Relational databases use tables, primary keys, foreign keys, and SQL queries. Normalization eliminates redundancy through First Normal Form, Second Normal Form, Third Normal Form, and Boyce-Codd Normal Form. Transactions guarantee Atomicity, Consistency, Isolation, and Durability known as ACID properties. Indexing structures such as B-Trees accelerate lookup queries. NoSQL databases such as MongoDB store flexible JSON-like documents for horizontal scalability.",
                uploadedBy: facultyUser._id
            },
            {
                title: "Transformers & Attention Mechanisms Research Primer",
                author: "Dr. Kavitha Rao",
                category: "Artificial Intelligence",
                type: "research_paper",
                subjectCode: "BAI501",
                department: "AIML",
                description: "Introductory primer on self-attention, positional encoding, and large language model architectures.",
                extractedText:
                    "Modern artificial intelligence relies heavily on transformer architectures powered by self-attention mechanisms. Unlike recurrent networks, transformers process sequence tokens in parallel using queries, keys, and values. Multi-head attention captures diverse contextual relationships across long documents. Positional encodings inject token order information. Pre-trained language models can perform summarization, semantic search, and question answering effectively.",
                uploadedBy: facultyUser._id
            }
        ]);

        // Events, Challenges, Vendors
        await Promise.all([LibraryEvent.deleteMany({}), ReadingChallenge.deleteMany({}), Vendor.deleteMany({})]);
        await LibraryEvent.insertMany([
            {
                title: "Clean Code & Software Craftsmanship Workshop",
                type: "workshop",
                description: "Hands-on engineering workshop exploring refactoring patterns and testable modular design.",
                venue: "Central Library Seminar Hall",
                eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                capacity: 80,
                createdBy: adminUser._id,
                attendees: [students[0]._id]
            },
            {
                title: "Annual VTU Technical Book Exhibition",
                type: "exhibition",
                description: "Explore 500+ latest textbooks and IEEE journals across CSE, AIML, and ECE.",
                venue: "Main Campus Atrium",
                eventDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
                capacity: 300,
                createdBy: adminUser._id
            }
        ]);

        await ReadingChallenge.create({
            title: "Semester 2026 Reading Sprint",
            description: "Borrow and return 5 technical or non-fiction books before semester end to earn 150 bonus points!",
            targetBooks: 5,
            pointsReward: 150,
            department: "All",
            endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
            participants: [{ user: students[0]._id, progress: 2, completed: false }]
        });

        await Vendor.create({
            name: "Sapna Book House Academic Distributors",
            email: "orders@sapnabooks.example.com",
            phone: "+91-80-40114455",
            address: "Gandhinagar, Bengaluru, Karnataka",
            gstNumber: "29AABCS1234F1Z5"
        });

        console.log("Demo data inserted successfully!");
        process.exit(0);
    } catch (error) {
        console.error("Seed error:", error);
        process.exit(1);
    }
};

seedData();