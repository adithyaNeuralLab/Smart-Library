const mongoose = require("mongoose");

/**
 * Validates that specified route parameters are valid MongoDB ObjectIds.
 * @param {...string} paramNames
 */
const validateObjectId = (...paramNames) => {
    return (req, res, next) => {
        for (const name of paramNames) {
            const value = req.params[name];
            if (!value || !mongoose.Types.ObjectId.isValid(value)) {
                return res.status(400).json({
                    message: `Invalid ${name} format`
                });
            }
        }
        next();
    };
};

module.exports = validateObjectId;
