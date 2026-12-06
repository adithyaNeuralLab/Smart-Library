import { useEffect, useRef } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useToast } from "../../context/ToastContext";

const ToastItem = ({ item, onDismiss }) => {
    const ref = useRef(null);
    const timerRef = useRef(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (typeof el.showPopover === "function") {
            try {
                el.showPopover();
            } catch {
                // Ignore if already open
            }
        }

        const startTimer = () => {
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => onDismiss(item.id), 4500);
        };

        const pauseTimer = () => clearTimeout(timerRef.current);

        startTimer();
        el.addEventListener("focusin", pauseTimer);
        el.addEventListener("focusout", startTimer);
        el.addEventListener("mouseenter", pauseTimer);
        el.addEventListener("mouseleave", startTimer);

        return () => {
            clearTimeout(timerRef.current);
            el.removeEventListener("focusin", pauseTimer);
            el.removeEventListener("focusout", startTimer);
            el.removeEventListener("mouseenter", pauseTimer);
            el.removeEventListener("mouseleave", startTimer);
        };
    }, [item.id, onDismiss]);

    const styles = {
        success: "border-l-4 border-l-emerald-500",
        error: "border-l-4 border-l-red-500",
        info: "border-l-4 border-l-blue-500",
    };

    const Icon =
        item.type === "success"
            ? CheckCircle2
            : item.type === "error"
            ? AlertCircle
            : Info;

    const iconColor =
        item.type === "success"
            ? "text-emerald-500"
            : item.type === "error"
            ? "text-red-500"
            : "text-blue-500";

    return (
        <div
            ref={ref}
            popover="manual"
            className={`sl-toast rounded-xl shadow-lg px-4 py-3 flex items-start gap-3 ${styles[item.type] || styles.info}`}
        >
            <Icon size={18} className={`mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
            <p className="text-sm font-medium flex-1">{item.message}</p>
            <button
                type="button"
                onClick={() => onDismiss(item.id)}
                aria-label="Close notification"
                className="p-0.5 rounded hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
            >
                <X size={16} aria-hidden="true" />
            </button>
        </div>
    );
};

const ToastContainer = () => {
    const { toasts, dismissToast, announcement } = useToast();

    return (
        <>
            <p className="inclusively-hidden">Screen reader announcements</p>
            <div aria-live="assertive" className="inclusively-hidden">
                {announcement}
            </div>
            <div role="region" aria-label="Notifications" className="sl-toast-region">
                {toasts.map((item) => (
                    <ToastItem key={item.id} item={item} onDismiss={dismissToast} />
                ))}
            </div>
        </>
    );
};

export default ToastContainer;
