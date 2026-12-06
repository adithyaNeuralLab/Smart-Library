import { describe, it, expect } from "vitest";
import {
    formatDate,
    formatCurrency,
    getDaysRemaining,
    formatMonthLabel,
    extractApiError,
} from "../utils/formatters";

describe("formatters utilities", () => {
    it("formats valid and invalid dates gracefully", () => {
        expect(formatDate(null)).toBe("—");
        expect(formatDate("invalid-date")).toBe("—");
        expect(formatDate("2026-06-15T10:00:00Z")).toContain("2026");
    });

    it("formats currency in INR", () => {
        expect(formatCurrency(250)).toBe("₹250");
        expect(formatCurrency(0)).toBe("₹0");
    });

    it("calculates days remaining accurately", () => {
        const threeDaysAhead = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
        expect(getDaysRemaining(threeDaysAhead)).toBeGreaterThanOrEqual(3);
    });

    it("formats month label", () => {
        expect(formatMonthLabel(2026, 1)).toContain("Jan");
    });

    it("extracts API error messages cleanly", () => {
        expect(extractApiError({ response: { data: { message: "Forbidden" } } })).toBe("Forbidden");
        expect(extractApiError(null, "Fallback")).toBe("Fallback");
    });
});
