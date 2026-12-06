import api from "./api";

export const bookService = {
    getAll: async (params = {}) => {
        const { data } = await api.get("/books", { params });
        return data;
    },
    getById: async (id) => {
        const { data } = await api.get(`/books/${id}`);
        return data;
    },
    create: async (payload) => {
        const { data } = await api.post("/books", payload);
        return data;
    },
    update: async (id, payload) => {
        const { data } = await api.put(`/books/${id}`, payload);
        return data;
    },
    remove: async (id) => {
        const { data } = await api.delete(`/books/${id}`);
        return data;
    },
    getReviews: async (bookId) => {
        const { data } = await api.get(`/reviews/book/${bookId}`);
        return data;
    },
    submitReview: async (bookId, payload) => {
        const { data } = await api.post(`/reviews/book/${bookId}`, payload);
        return data;
    },
    deleteReview: async (reviewId) => {
        const { data } = await api.delete(`/reviews/${reviewId}`);
        return data;
    },
    getRecommendations: async () => {
        const { data } = await api.get("/recommendations");
        return data;
    },
    getWishlist: async () => {
        const { data } = await api.get("/wishlist");
        return data;
    },
    toggleWishlist: async (bookId) => {
        const { data } = await api.post(`/wishlist/${bookId}`);
        return data;
    },
};
