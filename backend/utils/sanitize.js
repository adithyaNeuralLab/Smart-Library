/**
 * Escapes special RegExp characters to prevent ReDoS and regex injection.
 * @param {string} value
 * @returns {string}
 */
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

/**
 * Coerces an untrusted value to a trimmed string, returning "" if not a primitive string.
 * Prevents NoSQL operator injection (e.g., { $ne: null } passed via JSON or query).
 * @param {unknown} value
 * @param {number} [maxLength=200]
 * @returns {string}
 */
const sanitizeString = (value, maxLength = 200) => {
    if (typeof value !== "string") {
        return "";
    }
    return value.trim().slice(0, maxLength);
};

/**
 * Validates basic email format.
 * @param {string} email
 * @returns {boolean}
 */
const isValidEmail = (email) => {
    if (typeof email !== "string" || email.length > 254) {
        return false;
    }
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Validates an image URL to allow only safe http(s) or relative paths (blocks javascript:/data:).
 * @param {unknown} value
 * @returns {string}
 */
const sanitizeImageUrl = (value) => {
    const str = sanitizeString(value, 1000);
    if (!str) return "";
    if (str.startsWith("/")) return str;
    try {
        const parsed = new URL(str);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return str;
        }
    } catch {
        return "";
    }
    return "";
};

/**
 * Clamps a numeric query parameter within [min, max].
 * @param {unknown} value
 * @param {number} fallback
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
const clampNumber = (value, fallback, min, max) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
};

/**
 * Validates password strength (minimum 8 chars, at least 1 letter and 1 number).
 * @param {unknown} password
 * @returns {{ valid: boolean, message?: string }}
 */
const validatePassword = (password) => {
    if (typeof password !== "string") {
        return { valid: false, message: "Password is required." };
    }
    if (password.length < 8 || password.length > 128) {
        return { valid: false, message: "Password must be between 8 and 128 characters." };
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return { valid: false, message: "Password must include at least one letter and one number." };
    }
    return { valid: true };
};

module.exports = {
    escapeRegex,
    sanitizeString,
    isValidEmail,
    sanitizeImageUrl,
    clampNumber,
    validatePassword
};
