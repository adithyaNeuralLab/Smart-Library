const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User");

const createAdmin = async () => {
    try {
        await connectDB();

        const existingAdmin = await User.findOne({
            email: "admin@smartlibrary.com"
        });

        if (existingAdmin) {
            console.log("Admin already exists");
            process.exit(0);
        }

        const hashedPassword = await bcrypt.hash("Admin@1234", 12);

        await User.create({
            name: "Library Admin",
            email: "admin@smartlibrary.com",
            password: hashedPassword,
            role: "admin",
            favoriteCategory: "Programming"
        });

        console.log("Admin created successfully (admin@smartlibrary.com / Admin@1234)");
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

createAdmin();