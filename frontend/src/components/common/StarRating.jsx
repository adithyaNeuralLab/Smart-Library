import { Star } from "lucide-react";

const StarRating = ({ value = 0, onChange, size = 16, interactive = false }) => {
    const rounded = Math.round(Number(value) || 0);

    if (!interactive) {
        return (
            <span className="inline-flex items-center gap-1 text-sm font-semibold">
                <Star size={size} fill="currentColor" className="text-amber-500" aria-hidden="true" />
                <span>{Number(value || 0).toFixed(1)}</span>
            </span>
        );
    }

    return (
        <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rounded === star}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    onClick={() => onChange?.(star)}
                    className="p-0.5 rounded hover:scale-110 transition"
                >
                    <Star
                        size={size}
                        fill={star <= rounded ? "currentColor" : "none"}
                        className={star <= rounded ? "text-amber-500" : "text-slate-400"}
                    />
                </button>
            ))}
        </div>
    );
};

export default StarRating;
