import { createContext, useContext, useEffect, useState } from "react";
import { TRANSLATIONS } from "../i18n/translations";

const PreferencesContext = createContext(null);

const readStored = (key, fallback) => {
    try {
        return localStorage.getItem(key) || fallback;
    } catch {
        return fallback;
    }
};

export const PreferencesProvider = ({ children }) => {
    const [language, setLanguageState] = useState(() => readStored("sl-lang", "en"));
    const [fontScale, setFontScaleState] = useState(() => readStored("sl-font-scale", "normal"));
    const [contrast, setContrastState] = useState(() => readStored("sl-contrast", "normal"));
    const [installPrompt, setInstallPrompt] = useState(null);

    useEffect(() => {
        const handler = (e) => {
            e.preventDefault();
            setInstallPrompt(e);
        };
        window.addEventListener("beforeinstallprompt", handler);
        return () => window.removeEventListener("beforeinstallprompt", handler);
    }, []);

    const setLanguage = (lang) => {
        const next = lang === "kn" ? "kn" : "en";
        try {
            localStorage.setItem("sl-lang", next);
        } catch {
            // Ignore
        }
        setLanguageState(next);
    };

    const setFontScale = (scale) => {
        const next = ["normal", "lg", "xl"].includes(scale) ? scale : "normal";
        document.documentElement.dataset.fontScale = next;
        try {
            localStorage.setItem("sl-font-scale", next);
        } catch {
            // Ignore
        }
        setFontScaleState(next);
    };

    const setContrast = (mode) => {
        const next = mode === "high" ? "high" : "normal";
        document.documentElement.dataset.contrast = next;
        try {
            localStorage.setItem("sl-contrast", next);
        } catch {
            // Ignore
        }
        setContrastState(next);
    };

    const triggerPwaInstall = async () => {
        if (!installPrompt) return false;
        await installPrompt.prompt();
        setInstallPrompt(null);
        return true;
    };

    const t = (key) => TRANSLATIONS[language]?.[key] || TRANSLATIONS.en[key] || key;

    return (
        <PreferencesContext.Provider
            value={{
                language,
                setLanguage,
                fontScale,
                setFontScale,
                contrast,
                setContrast,
                canInstallPwa: Boolean(installPrompt),
                triggerPwaInstall,
                t,
            }}
        >
            {children}
        </PreferencesContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePreferences = () => useContext(PreferencesContext);
