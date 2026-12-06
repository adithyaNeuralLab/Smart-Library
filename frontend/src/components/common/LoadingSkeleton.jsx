export const CardSkeletonGrid = ({ count = 4 }) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
            {Array.from({ length: count }).map((_, idx) => (
                <div key={idx} className="sl-card rounded-2xl overflow-hidden animate-pulse">
                    <div className="h-44 sl-surface-muted" />
                    <div className="p-5 space-y-3">
                        <div className="h-4 w-3/4 rounded sl-surface-muted" />
                        <div className="h-3 w-1/2 rounded sl-surface-muted" />
                        <div className="h-8 w-full rounded sl-surface-muted mt-4" />
                    </div>
                </div>
            ))}
        </div>
    );
};

export const StatSkeletonRow = ({ count = 4 }) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
            {Array.from({ length: count }).map((_, idx) => (
                <div key={idx} className="sl-card rounded-2xl p-6 animate-pulse">
                    <div className="h-3 w-24 rounded sl-surface-muted" />
                    <div className="h-8 w-16 rounded sl-surface-muted mt-3" />
                </div>
            ))}
        </div>
    );
};
