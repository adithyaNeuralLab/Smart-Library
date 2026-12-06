import api from "./api";

export const authService = {
    login: async (email, password) => {
        const { data } = await api.post("/auth/login", { email, password });
        return data;
    },
    register: async (payload) => {
        const { data } = await api.post("/auth/register", payload);
        return data;
    },
    getProfile: async () => {
        const { data } = await api.get("/auth/profile");
        return data;
    },
    updateProfile: async (payload) => {
        const { data } = await api.put("/auth/profile", payload);
        return data;
    },
    changePassword: async (payload) => {
        const { data } = await api.put("/auth/password", payload);
        return data;
    },
};
