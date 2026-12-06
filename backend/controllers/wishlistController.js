const User = require("../models/User");
const Book = require("../models/Book");

/**
 * Returns the authenticated user's saved wishlist books.
 */
const getWishlist = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.userId)
            .populate("wishlist")
            .select("wishlist");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json(user.wishlist || []);
    } catch (error) {
        next(error);
    }
};

/**
 * Adds or removes a book from the authenticated user's wishlist.
 */
const toggleWishlist = async (req, res, next) => {
    try {
        const bookId = req.params.bookId;
        const bookExists = await Book.exists({ _id: bookId });
        if (!bookExists) {
            return res.status(404).json({ message: "Book not found" });
        }

        const user = await User.findById(req.user.userId).select("wishlist");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const index = user.wishlist.findIndex((id) => String(id) === bookId);
        let saved;
        if (index >= 0) {
            user.wishlist.splice(index, 1);
            saved = false;
        } else {
            user.wishlist.push(bookId);
            saved = true;
        }

        await user.save();

        res.json({
            message: saved ? "Added to wishlist" : "Removed from wishlist",
            saved,
            wishlist: user.wishlist
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getWishlist,
    toggleWishlist
};
