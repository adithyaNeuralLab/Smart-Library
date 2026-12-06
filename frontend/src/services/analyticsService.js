import api from "./api";

export const analyticsService = {
    getOverview: async () => {
        const { data } = await api.get("/analytics/overview");
        return data;
    },
    getCategories: async () => {
        const { data } = await api.get("/analytics/categories");
        return data;
    },
    getPopularBooks: async () => {
        const { data } = await api.get("/analytics/popular-books");
        return data;
    },
    getActiveUsers: async () => {
        const { data } = await api.get("/analytics/active-users");
        return data;
    },
    getMonthlyBorrowings: async () => {
        const { data } = await api.get("/analytics/monthly-borrowings");
        return data;
    },
    getCategoryRatings: async () => {
        const { data } = await api.get("/analytics/category-rating");
        return data;
    },
};
