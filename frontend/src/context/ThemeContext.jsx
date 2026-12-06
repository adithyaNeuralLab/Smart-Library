import { createContext, useCallback, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

const getSystemDark = () =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;

const readStoredTheme = () => {
    try {
        const stored = localStorage.getItem("color-scheme");
        if (stored === "light" || stored === "dark") return stored;
    } catch {
        // Ignore storage errors
    }
    return "system";
};

const applyMetaScheme = (preference) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
        meta.content = preference === "system" ? "light dark" : preference;
    }
};

export const ThemeProvider = ({ children }) => {
    const [preference, setPreference] = useState(readStoredTheme);
    const [systemDark, setSystemDark] = useState(getSystemDark);

    const resolvedTheme =
        preference === "system" ? (systemDark ? "dark" : "light") : preference;

    useEffect(() => {
        applyMetaScheme(preference);
    }, [preference]);

    useEffect(() => {
        const media = window.matchMedia?.("(prefers-color-scheme: dark)");
        if (!media) return;
        const handleMedia = (e) => setSystemDark(e.matches);
        media.addEventListener("change", handleMedia);

        const handleStorage = (e) => {
            if (e.key === "color-scheme") {
                setPreference(readStoredTheme());
            }
        };
        window.addEventListener("storage", handleStorage);

        return () => {
            media.removeEventListener("change", handleMedia);
            window.removeEventListener("storage", handleStorage);
        };
    }, []);

    const setThemePreference = useCallback((next) => {
        try {
            if (next === "system") {
                localStorage.removeItem("color-scheme");
            } else {
                localStorage.setItem("color-scheme", next);
            }
        } catch {
            // Ignore storage errors
        }
        setPreference(next);
    }, []);

    // Two-state navbar toggle: switches to opposite of currently rendered scheme,
    // reverting to "system" when target matches OS default.
    const toggleComfortTheme = useCallback(() => {
        const target = resolvedTheme === "dark" ? "light" : "dark";
        const systemScheme = systemDark ? "dark" : "light";
        setThemePreference(target === systemScheme ? "system" : target);
    }, [resolvedTheme, systemDark, setThemePreference]);

    return (
        <ThemeContext.Provider
            value={{
                preference,
                resolvedTheme,
                systemDark,
                setThemePreference,
                toggleComfortTheme,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
