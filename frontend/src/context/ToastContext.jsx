import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(null);

let toastSeq = 0;

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const [announcement, setAnnouncement] = useState("");

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const addToast = useCallback((message, type = "info") => {
        const id = ++toastSeq;
        setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

        if (typeof document !== "undefined" && typeof document.ariaNotify === "function") {
            document.ariaNotify(message);
        } else {
            setAnnouncement("");
            requestAnimationFrame(() => setAnnouncement(message));
        }

        return id;
    }, []);

    const toast = {
        success: (msg) => addToast(msg, "success"),
        error: (msg) => addToast(msg, "error"),
        info: (msg) => addToast(msg, "info"),
    };

    return (
        <ToastContext.Provider value={{ toasts, toast, dismissToast, announcement }}>
            {children}
        </ToastContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
