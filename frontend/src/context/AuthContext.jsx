import { createContext, useContext, useEffect, useState } from "react";
import { authService } from "../services/authService";
import { bookService } from "../services/bookService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem("token")));

    useEffect(() => {
        let active = true;
        const token = localStorage.getItem("token");
        if (!token) return undefined;

        authService
            .getProfile()
            .then((profile) => {
                if (active) setUser(profile.user || profile);
            })
            .catch(() => {
                localStorage.removeItem("token");
                if (active) setUser(null);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    const login = async (email, password, totpCode) => {
        const data = await authService.login(email, password, totpCode);
        if (data.requiresTwoFactor) {
            return data;
        }
        localStorage.setItem("token", data.token);
        const loggedInUser = data.user || data;
        setUser(loggedInUser);
        return { ...data, user: loggedInUser };
    };

    const register = async (userData) => authService.register(userData);

    const logout = async () => {
        await authService.logout();
        localStorage.removeItem("token");
        setUser(null);
    };

    const updateUserState = (updatedUser) => {
        setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
    };

    const toggleWishlistBook = async (bookId) => {
        const result = await bookService.toggleWishlist(bookId);
        setUser((prev) => (prev ? { ...prev, wishlist: result.wishlist } : prev));
        return result;
    };

    const wishlistIds = new Set((user?.wishlist || []).map((id) => String(id)));

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                register,
                logout,
                updateUserState,
                toggleWishlistBook,
                wishlistIds,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
