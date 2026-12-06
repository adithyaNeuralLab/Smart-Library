const Book = require("../models/Book");
const Borrowing = require("../models/Borrowing");
const User = require("../models/User");
const { getSystemConfig } = require("./configService");
const { getHybridRecommendations } = require("./recommendationService");
const { searchCatalog } = require("./searchService");

/**
 * Answers natural-language student/staff questions using live library DB state.
 */
const answerLibraryQuery = async (userId, rawQuery) => {
    const query = String(rawQuery || "").trim();
    const lower = query.toLowerCase();

    const [user, config] = await Promise.all([
        User.findById(userId).select("name role department semester favoriteCategory"),
        getSystemConfig()
    ]);

    // 1. Borrowing rules / limits / hours / fine policies
    if (/(rule|limit|how many|fine|penalty|hours|timing|open|renew|grace)/i.test(lower)) {
        const role = user?.role || "student";
        const limit = config.borrowingLimitsByRole?.[role] ?? 5;
        const days = config.loanDaysByRole?.[role] ?? 14;
        return {
            intent: "library_policy",
            reply:
                `Here are the current library rules for your role (${role}):\n` +
                `• Maximum active books: ${limit} books\n` +
                `• Standard loan duration: ${days} days (+${config.renewalDays} days per renewal, up to ${config.maxRenewals} renewal)\n` +
                `• Overdue fine: ₹${config.dailyFineAmount}/day after a ${config.gracePeriodDays}-day grace period (capped at ₹${config.maxFineLimit}, holidays excluded)\n` +
                `• Operating hours: Weekdays ${config.operatingHours.weekdays}, Saturday ${config.operatingHours.saturday}`,
            suggestions: ["Show my overdue books", "Recommend books for me", "Search Clean Code"]
        };
    }

    // 2. Personal loans, due dates, and fines
    if (/(my book|my loan|my fine|due date|overdue|borrowed)/i.test(lower)) {
        const active = await Borrowing.find({
            user: userId,
            status: { $in: ["borrowed", "overdue"] }
        }).populate("book", "title author");

        if (active.length === 0) {
            return {
                intent: "my_loans",
                reply: "You currently have no active borrowed books or pending overdue loans.",
                suggestions: ["Recommend books for me", "Browse Programming books"]
            };
        }

        const totalFine = active.reduce((sum, b) => sum + (b.finePaid ? 0 : b.fineAmount || 0), 0);
        const lines = active.map((b) => {
            const dueStr = new Date(b.dueDate).toLocaleDateString("en-IN");
            return `• ${b.book?.title || "Book"} — ${b.status.toUpperCase()} (Due: ${dueStr}${b.fineAmount && !b.finePaid ? `, Fine: ₹${b.fineAmount}` : ""})`;
        });

        return {
            intent: "my_loans",
            reply: `You have ${active.length} active loan(s) with total unpaid fines of ₹${totalFine}:\n${lines.join("\n")}`,
            data: active,
            suggestions: ["Library fine rules", "Recommend next book"]
        };
    }

    // 3. Personalized recommendations
    if (/(recommend|suggest|what should i read|best book|next read)/i.test(lower)) {
        const recs = await getHybridRecommendations(userId, 5);
        if (recs.recommendations.length === 0) {
            return {
                intent: "recommendations",
                reply: "No matching available books found right now. Try browsing the full catalog!",
                suggestions: ["Library rules"]
            };
        }
        const list = recs.recommendations
            .map((b, i) => `${i + 1}. **${b.title}** by ${b.author} (${b.category}, ⭐ ${b.rating}) — ${b.availableCopies} available`)
            .join("\n");
        return {
            intent: "recommendations",
            reply: `Based on hybrid collaborative + content filtering, here are top picks for you:\n${list}`,
            books: recs.recommendations,
            suggestions: ["Borrowing rules", "Show VTU syllabus books"]
        };
    }

    // 4. Category listing
    if (/(categor|genre|subjects|topics)/i.test(lower) && !/(about|find|search|available)/i.test(lower)) {
        const categories = await Book.distinct("category");
        return {
            intent: "categories",
            reply: `We currently carry books across ${categories.length} categories: ${categories.join(", ")}.`,
            suggestions: categories.slice(0, 3).map((c) => `Find ${c} books`)
        };
    }

    // 5. Book availability / author / search query
    const cleanedSearch = query
        .replace(/^(is|are|do you have|find|search|check availability of|available|books? by|books? on|looking for)\s+/i, "")
        .replace(/\?+$/, "")
        .trim();

    const searchResult = await searchCatalog({
        q: cleanedSearch || query,
        limit: 5
    });

    if (searchResult.books.length > 0) {
        const lines = searchResult.books.map(
            (b) =>
                `• **${b.title}** by ${b.author} (${b.category}) — ${
                    b.availableCopies > 0
                        ? `${b.availableCopies}/${b.totalCopies} available at ${b.branchName || "Central Library"} (${b.shelfLocation?.aisle || "A1"}-${b.shelfLocation?.rack || "R1"})`
                        : "Currently unavailable (Reserve on waitlist)"
                }`
        );
        return {
            intent: "catalog_search",
            reply: `I found ${searchResult.books.length} matching title(s):\n${lines.join("\n")}`,
            books: searchResult.books,
            suggestions: ["Recommend similar books", "What are the borrowing limits?"]
        };
    }

    return {
        intent: "fallback",
        reply:
            `I couldn't find an exact catalog match for "${query}". You can ask me about:\n` +
            `• Book availability or authors (e.g., "Is Clean Code available?")\n` +
            `• Borrowing rules, due dates, or fines\n` +
            `• Personalized book recommendations`,
        suggestions: ["Recommend books for me", "What are the borrowing rules?", "Check my borrowed books"]
    };
};

module.exports = { answerLibraryQuery };
