const Book = require("../models/Book");
const DigitalResource = require("../models/DigitalResource");
const { escapeRegex, sanitizeString, clampNumber } = require("../utils/sanitize");

const SEMANTIC_SYNONYMS = {
    ai: ["artificial intelligence", "machine learning", "neural"],
    ml: ["machine learning", "deep learning", "data science"],
    dbms: ["database", "sql", "mongodb", "nosql"],
    os: ["operating systems", "linux", "kernel"],
    cn: ["networking", "computer networks", "tcp"],
    dsa: ["algorithms", "data structures", "programming"],
    web: ["web development", "javascript", "react", "html"],
    sec: ["cyber security", "cryptography", "security"]
};

const levenshtein = (a, b) => {
    const s1 = a.toLowerCase();
    const s2 = b.toLowerCase();
    if (Math.abs(s1.length - s2.length) > 3) return 99;
    const dp = Array.from({ length: s1.length + 1 }, () => Array(s2.length + 1).fill(0));
    for (let i = 0; i <= s1.length; i++) dp[i][0] = i;
    for (let j = 0; j <= s2.length; j++) dp[0][j] = j;
    for (let i = 1; i <= s1.length; i++) {
        for (let j = 1; j <= s2.length; j++) {
            const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
        }
    }
    return dp[s1.length][s2.length];
};

const SORT_MAP = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    rating: { rating: -1, createdAt: -1 },
    title: { title: 1 },
    available: { availableCopies: -1, title: 1 }
};

/**
 * Advanced catalog search supporting semantic synonym expansion, fuzzy typo tolerance,
 * multi-attribute filtering, and digital content matching.
 */
const searchCatalog = async (params = {}) => {
    const q = sanitizeString(params.q || params.search, 120);
    const category = sanitizeString(params.category, 80);
    const publisher = sanitizeString(params.publisher, 100);
    const edition = sanitizeString(params.edition, 50);
    const language = sanitizeString(params.language, 40);
    const branchName = sanitizeString(params.branchName, 80);
    const availableOnly = params.availableOnly === true || params.availableOnly === "true";
    const sortKey = sanitizeString(params.sort, 20) || "newest";
    const page = Math.floor(clampNumber(params.page, 1, 1, 10000));
    const limit = Math.floor(clampNumber(params.limit, 12, 1, 100));

    const query = {};
    if (category) query.category = category;
    if (publisher) query.publisher = new RegExp(escapeRegex(publisher), "i");
    if (edition) query.edition = new RegExp(escapeRegex(edition), "i");
    if (language) query.language = new RegExp(escapeRegex(language), "i");
    if (branchName) query.branchName = new RegExp(escapeRegex(branchName), "i");
    if (availableOnly) query.availableCopies = { $gt: 0 };

    if (params.publishedYear !== undefined && params.publishedYear !== "") {
        query.publishedYear = Math.floor(clampNumber(params.publishedYear, 2020, 1000, 2100));
    }
    if (params.minRating !== undefined && params.minRating !== "") {
        const minRating = clampNumber(params.minRating, 0, 0, 5);
        if (minRating > 0) query.rating = { $gte: minRating };
    }

    if (q) {
        const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
        const expandedTerms = new Set([q]);
        for (const tok of tokens) {
            expandedTerms.add(tok);
            if (SEMANTIC_SYNONYMS[tok]) {
                for (const syn of SEMANTIC_SYNONYMS[tok]) expandedTerms.add(syn);
            }
        }

        const orConditions = [];
        for (const term of expandedTerms) {
            const safeRegex = new RegExp(escapeRegex(term), "i");
            orConditions.push(
                { title: safeRegex },
                { author: safeRegex },
                { category: safeRegex },
                { publisher: safeRegex },
                { isbn: safeRegex },
                { vtuSubjectCodes: safeRegex },
                { tags: safeRegex }
            );
        }
        query.$or = orConditions;
    }

    const skip = (page - 1) * limit;
    const sortOption = SORT_MAP[sortKey] || SORT_MAP.newest;

    let [books, totalBooks] = await Promise.all([
        Book.find(query).sort(sortOption).skip(skip).limit(limit),
        Book.countDocuments(query)
    ]);

    // Fuzzy typo-tolerance fallback when exact/semantic regex finds 0 results
    let fuzzyApplied = false;
    if (q && books.length === 0) {
        const fallbackCandidates = await Book.find(category ? { category } : {}).limit(150);
        const qTokens = q.toLowerCase().split(/\s+/).filter((t) => t.length >= 3);
        const scored = fallbackCandidates
            .map((book) => {
                const haystackWords = `${book.title} ${book.author} ${book.category}`
                    .toLowerCase()
                    .split(/\s+/);
                let bestDist = 99;
                for (const qt of qTokens) {
                    for (const hw of haystackWords) {
                        const d = levenshtein(qt, hw);
                        if (d < bestDist) bestDist = d;
                    }
                }
                return { book, bestDist };
            })
            .filter((entry) => entry.bestDist <= 2)
            .sort((a, b) => a.bestDist - b.bestDist);

        if (scored.length > 0) {
            fuzzyApplied = true;
            totalBooks = scored.length;
            books = scored.slice(skip, skip + limit).map((s) => s.book);
        }
    }

    // Also search inside Digital Library document contents if q is provided
    let digitalMatches = [];
    if (q && params.includeDigital !== false) {
        const safeRegex = new RegExp(escapeRegex(q), "i");
        digitalMatches = await DigitalResource.find({
            $or: [{ title: safeRegex }, { author: safeRegex }, { extractedText: safeRegex }, { subjectCode: safeRegex }]
        })
            .select("title author type subjectCode category")
            .limit(5);
    }

    return {
        books,
        digitalMatches,
        fuzzyApplied,
        currentPage: page,
        totalPages: Math.max(1, Math.ceil(totalBooks / limit)),
        totalBooks
    };
};

/**
 * Autocomplete endpoint helper returning quick title, author, and subject code suggestions.
 */
const getAutocompleteSuggestions = async (rawQuery) => {
    const q = sanitizeString(rawQuery, 80);
    if (!q || q.length < 2) return [];

    const safeRegex = new RegExp(escapeRegex(q), "i");
    const books = await Book.find({
        $or: [{ title: safeRegex }, { author: safeRegex }, { isbn: safeRegex }]
    })
        .select("title author category isbn")
        .limit(8);

    return books.map((b) => ({
        id: b._id,
        label: b.title,
        sublabel: `${b.author} · ${b.category}`,
        isbn: b.isbn || ""
    }));
};

module.exports = {
    searchCatalog,
    getAutocompleteSuggestions
};
