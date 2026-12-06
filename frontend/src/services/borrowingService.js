import api from "./api";

export const borrowingService = {
    borrow: async (bookId) => {
        const { data } = await api.post(`/borrowings/${bookId}`);
        return data;
    },
    returnBook: async (borrowingId) => {
        const { data } = await api.put(`/borrowings/${borrowingId}/return`);
        return data;
    },
    renewBook: async (borrowingId) => {
        const { data } = await api.put(`/borrowings/${borrowingId}/renew`);
        return data;
    },
    getMine: async () => {
        const { data } = await api.get("/borrowings/my");
        return Array.isArray(data) ? data : data.borrowings || [];
    },
    getAll: async () => {
        const { data } = await api.get("/borrowings");
        return Array.isArray(data) ? data : [];
    },
    adminReturn: async (borrowingId) => {
        const { data } = await api.put(`/borrowings/${borrowingId}/admin-return`);
        return data;
    },
    waiveFine: async (borrowingId) => {
        const { data } = await api.put(`/borrowings/${borrowingId}/waive-fine`);
        return data;
    },
    reserve: async (bookId) => {
        const { data } = await api.post(`/reservations/${bookId}`);
        return data;
    },
    getMyReservations: async () => {
        const { data } = await api.get("/reservations/my");
        return Array.isArray(data) ? data : [];
    },
    cancelReservation: async (reservationId) => {
        const { data } = await api.put(`/reservations/${reservationId}/cancel`);
        return data;
    },
};
