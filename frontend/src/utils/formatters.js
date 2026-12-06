export const formatDate = (dateValue) => {
    if (!dateValue) return "—";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "—";
    return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

export const formatCurrency = (amount) => {
    const value = Number(amount || 0);
    return `₹${value.toLocaleString("en-IN")}`;
};

export const getDaysRemaining = (dueDate) => {
    if (!dueDate) return null;
    const due = new Date(dueDate);
    if (Number.isNaN(due.getTime())) return null;
    const diffMs = due.getTime() - Date.now();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
};

export const formatMonthLabel = (year, month) => {
    const date = new Date(year, month - 1, 1);
    return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
};

export const extractApiError = (error, fallback = "Something went wrong. Please try again.") => {
    return error?.response?.data?.message || error?.message || fallback;
};
