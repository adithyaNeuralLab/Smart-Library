const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
    escapeRegex,
    sanitizeString,
    isValidEmail,
    sanitizeImageUrl,
    clampNumber,
    validatePassword
} = require("../utils/sanitize");
const { calculateOverdueDetails } = require("../utils/overdueHelper");

describe("sanitize utilities", () => {
    it("escapes regex metacharacters to prevent ReDoS", () => {
        const malicious = "((((a+)+)+)+)$.*";
        const escaped = escapeRegex(malicious);
        assert.equal(escaped, "\\(\\(\\(\\(a\\+\\)\\+\\)\\+\\)\\+\\)\\$\\.\\*");
        assert.doesNotThrow(() => new RegExp(escaped, "i"));
    });

    it("rejects non-string NoSQL operator objects", () => {
        assert.equal(sanitizeString({ $ne: null }), "");
        assert.equal(sanitizeString(["a", "b"]), "");
        assert.equal(sanitizeString("  Clean Code  "), "Clean Code");
    });

    it("validates emails properly", () => {
        assert.equal(isValidEmail("reader@smartlibrary.com"), true);
        assert.equal(isValidEmail("bad-email"), false);
        assert.equal(isValidEmail({ $gt: "" }), false);
    });

    it("blocks dangerous image URLs such as javascript: and data:", () => {
        assert.equal(sanitizeImageUrl("javascript:alert(1)"), "");
        assert.equal(sanitizeImageUrl("data:text/html,<script>alert(1)</script>"), "");
        assert.equal(sanitizeImageUrl("https://images.unsplash.com/photo-1"), "https://images.unsplash.com/photo-1");
        assert.equal(sanitizeImageUrl("/covers/book.png"), "/covers/book.png");
    });

    it("clamps numeric pagination and bounds", () => {
        assert.equal(clampNumber(-5, 1, 1, 100), 1);
        assert.equal(clampNumber(99999, 10, 1, 100), 100);
        assert.equal(clampNumber("abc", 12, 1, 100), 12);
    });

    it("enforces password strength rules", () => {
        assert.equal(validatePassword("short1").valid, false);
        assert.equal(validatePassword("onlyletters").valid, false);
        assert.equal(validatePassword("12345678").valid, false);
        assert.equal(validatePassword("Reader@1234").valid, true);
    });
});

describe("overdue fine calculation", () => {
    it("returns zero fine when not past due", () => {
        const futureDue = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        const result = calculateOverdueDetails(futureDue);
        assert.equal(result.overdueDays, 0);
        assert.equal(result.fineAmount, 0);
    });

    it("calculates overdue days and fine when past due", () => {
        const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
        const result = calculateOverdueDetails(twoDaysAgo);
        assert.ok(result.overdueDays >= 2);
        assert.ok(result.fineAmount >= 20);
    });
});
