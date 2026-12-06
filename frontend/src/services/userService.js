import api from "./api";

export const userService = {
    getAll: async (search = "") => {
        const { data } = await api.get("/users", {
            params: search ? { search } : undefined,
        });
        return Array.isArray(data) ? data : [];
    },
    toggleStatus: async (userId) => (await api.put(`/users/${userId}/toggle-status`)).data,
    updateRole: async (userId, role) => (await api.put(`/users/${userId}/role`, { role })).data,
};
