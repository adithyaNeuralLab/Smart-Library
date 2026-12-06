const COLOR_MAP = {
    blue: "bg-blue-600/10 text-blue-600 dark:text-blue-400",
    purple: "bg-purple-600/10 text-purple-600 dark:text-purple-400",
    green: "bg-emerald-600/10 text-emerald-600 dark:text-emerald-400",
    orange: "bg-amber-600/10 text-amber-600 dark:text-amber-400",
    red: "bg-red-600/10 text-red-600 dark:text-red-400",
};

const StatCard = ({ label, value, icon: Icon, color = "blue", helper }) => {
    return (
        <div className="sl-card rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-sm font-medium sl-text-muted">{label}</p>
                    <p className="text-3xl font-bold mt-2 tracking-tight">{value}</p>
                    {helper && <p className="text-xs sl-text-muted mt-1">{helper}</p>}
                </div>
                {Icon && (
                    <div className={`p-3 rounded-xl shrink-0 ${COLOR_MAP[color] || COLOR_MAP.blue}`}>
                        <Icon size={22} aria-hidden="true" />
                    </div>
                )}
            </div>
        </div>
    );
};

export default StatCard;
