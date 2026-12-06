import api from "./api";

export const authService = {
    login: async (email, password, totpCode) => {
        const { data } = await api.post("/auth/login", { email, password, totpCode });
        return data;
    },
    register: async (payload) => {
        const { data } = await api.post("/auth/register", payload);
        return data;
    },
    logout: async () => {
        try {
            await api.post("/auth/logout");
        } catch {
            // Ignore
        }
    },
    getProfile: async () => (await api.get("/auth/profile")).data,
    updateProfile: async (payload) => (await api.put("/auth/profile", payload)).data,
    changePassword: async (payload) => (await api.put("/auth/password", payload)).data,
    forgotPassword: async (email) => (await api.post("/auth/forgot-password", { email })).data,
    resetPassword: async (payload) => (await api.post("/auth/reset-password", payload)).data,
    setup2fa: async () => (await api.post("/auth/2fa/setup")).data,
    enable2fa: async (code) => (await api.post("/auth/2fa/enable", { code })).data,
    disable2fa: async () => (await api.post("/auth/2fa/disable")).data,
    getSessions: async () => (await api.get("/auth/sessions")).data,
    revokeSession: async (id) => (await api.delete(`/auth/sessions/${id}`)).data,
};
