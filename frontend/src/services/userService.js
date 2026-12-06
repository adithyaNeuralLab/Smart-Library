import api from "./api";

export const userService = {
    getAll: async (search = "") => {
        const { data } = await api.get("/users", {
            params: search ? { search } : undefined,
        });
        return Array.isArray(data) ? data : [];
    },
    toggleStatus: async (userId) => {
        const { data } = await api.put(`/users/${userId}/toggle-status`);
        return data;
    },
};
