const STATUS_STYLES = {
    borrowed: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    returned: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    overdue: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    waiting: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    ready: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    fulfilled: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    cancelled: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
    active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    suspended: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const StatusBadge = ({ status, label }) => {
    const key = String(status || "").toLowerCase();
    const display = label || key.charAt(0).toUpperCase() + key.slice(1);
    return (
        <span
            className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full ${
                STATUS_STYLES[key] || STATUS_STYLES.returned
            }`}
        >
            {display}
        </span>
    );
};

export default StatusBadge;
