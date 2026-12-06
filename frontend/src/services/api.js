import axios from "axios";

const resolveBaseURL = () => {
    if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL;
    }
    if (typeof window !== "undefined" && window.location.port === "5173") {
        return "http://localhost:5000/api";
    }
    return "/api";
};

const api = axios.create({
    baseURL: resolveBaseURL(),
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Automatic refresh-token rotation when access token expires
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config;
        if (
            error.response?.status === 401 &&
            original &&
            !original._retry &&
            !original.url?.includes("/auth/login") &&
            !original.url?.includes("/auth/refresh")
        ) {
            original._retry = true;
            try {
                const { data } = await api.post("/auth/refresh");
                if (data?.token) {
                    localStorage.setItem("token", data.token);
                    original.headers.Authorization = `Bearer ${data.token}`;
                    return api(original);
                }
            } catch {
                localStorage.removeItem("token");
            }
        }
        return Promise.reject(error);
    }
);

export default api;
