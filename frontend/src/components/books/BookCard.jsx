import { useState } from "react";
import { BookOpen, Heart, Info, Clock } from "lucide-react";
import StarRating from "../common/StarRating";

const BookCard = ({
    book,
    isWishlisted = false,
    onToggleWishlist,
    onBorrow,
    onReserve,
    onOpenDetails,
    busyId,
}) => {
    const [imgError, setImgError] = useState(false);
    const isBusy = busyId === book._id;
    const isAvailable = book.availableCopies > 0;

    return (
        <article className="sl-card rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
            <div className="relative h-48 sl-surface-muted flex items-center justify-center overflow-hidden">
                {book.image && !imgError ? (
                    <img
                        src={book.image}
                        alt={book.title}
                        loading="lazy"
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <BookOpen size={48} className="sl-text-muted opacity-50" aria-hidden="true" />
                )}

                {onToggleWishlist && (
                    <button
                        type="button"
                        onClick={() => onToggleWishlist(book._id)}
                        aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                        className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition ${
                            isWishlisted
                                ? "bg-rose-600 text-white shadow"
                                : "bg-white/85 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:text-rose-500"
                        }`}
                    >
                        <Heart size={16} fill={isWishlisted ? "currentColor" : "none"} />
                    </button>
                )}
            </div>

            <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold bg-blue-600/10 text-blue-600 dark:text-blue-400 px-2.5 py-0.5 rounded-full truncate">
                        {book.category}
                    </span>
                    <StarRating value={book.rating} />
                </div>

                <h2 className="font-bold text-base line-clamp-2 leading-snug">{book.title}</h2>
                <p className="text-sm sl-text-muted mt-1 line-clamp-1">{book.author}</p>

                <div className="mt-3 text-xs font-medium">
                    {isAvailable ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                            {book.availableCopies} of {book.totalCopies} available
                        </span>
                    ) : (
                        <span className="text-red-600 dark:text-red-400">
                            All copies borrowed
                        </span>
                    )}
                </div>

                <div className="mt-auto pt-4 flex items-center gap-2">
                    {isAvailable ? (
                        <button
                            type="button"
                            onClick={() => onBorrow?.(book._id)}
                            disabled={isBusy}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-3 rounded-xl text-sm font-semibold transition"
                        >
                            {isBusy ? "Borrowing..." : "Borrow"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onReserve?.(book._id)}
                            disabled={isBusy}
                            className="flex-1 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white py-2 px-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition"
                        >
                            <Clock size={15} aria-hidden="true" />
                            {isBusy ? "Reserving..." : "Reserve"}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => onOpenDetails?.(book)}
                        aria-label={`View details for ${book.title}`}
                        className="p-2 rounded-xl border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <Info size={18} aria-hidden="true" />
                    </button>
                </div>
            </div>
        </article>
    );
};

export default BookCard;
