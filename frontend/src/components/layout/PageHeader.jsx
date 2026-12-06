const PageHeader = ({ title, subtitle, icon: Icon, actions }) => {
    return (
        <div className="sl-card border-b sl-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    {Icon && (
                        <div className="bg-blue-600/10 text-blue-600 dark:text-blue-400 p-3 rounded-xl shrink-0">
                            <Icon size={24} aria-hidden="true" />
                        </div>
                    )}
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
                        {subtitle && <p className="text-sm sl-text-muted mt-1">{subtitle}</p>}
                    </div>
                </div>
                {actions && <div className="flex items-center gap-3">{actions}</div>}
            </div>
        </div>
    );
};

export default PageHeader;
