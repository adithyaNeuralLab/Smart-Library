import { BookOpen, Clock, Heart } from "lucide-react";
import ModalDialog from "../common/ModalDialog";
import StarRating from "../common/StarRating";
import BookReviewsSection from "./BookReviewsSection";
import { formatCurrency } from "../../utils/formatters";

const BookDetailsModal = ({
    book,
    open,
    onClose,
    isWishlisted,
    onToggleWishlist,
    onBorrow,
    onReserve,
    onRefreshBook,
    busyId,
}) => {
    if (!book) return null;
    const isAvailable = book.availableCopies > 0;
    const isBusy = busyId === book._id;

    return (
        <ModalDialog open={open} onClose={onClose} title={book.title}>
            <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-full sm:w-40 h-52 sl-surface-muted rounded-xl overflow-hidden flex items-center justify-center shrink-0">
                    {book.image ? (
                        <img src={book.image} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                        <BookOpen size={44} className="sl-text-muted opacity-50" />
                    )}
                </div>

                <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold bg-blue-600/10 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full">
                            {book.category}
                        </span>
                        <StarRating value={book.rating} />
                    </div>

                    <p className="text-sm font-medium sl-text-muted">by {book.author}</p>
                    <p className="text-sm leading-relaxed pt-1">
                        {book.description || "No description provided for this title."}
                    </p>

                    <dl className="grid grid-cols-2 gap-2 pt-2 text-xs">
                        <div>
                            <dt className="sl-text-muted">ISBN</dt>
                            <dd className="font-semibold">{book.isbn || "N/A"}</dd>
                        </div>
                        <div>
                            <dt className="sl-text-muted">Published</dt>
                            <dd className="font-semibold">{book.publishedYear || "N/A"}</dd>
                        </div>
                        <div>
                            <dt className="sl-text-muted">Copies Available</dt>
                            <dd className="font-semibold">
                                {book.availableCopies} / {book.totalCopies}
                            </dd>
                        </div>
                        <div>
                            <dt className="sl-text-muted">Value</dt>
                            <dd className="font-semibold">{formatCurrency(book.price)}</dd>
                        </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-2 pt-3">
                        {isAvailable ? (
                            <button
                                type="button"
                                onClick={() => onBorrow?.(book._id)}
                                disabled={isBusy}
                                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
                            >
                                {isBusy ? "Borrowing..." : "Borrow Book"}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => onReserve?.(book._id)}
                                disabled={isBusy}
                                className="bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition"
                            >
                                <Clock size={15} />
                                {isBusy ? "Reserving..." : "Join Waitlist"}
                            </button>
                        )}

                        {onToggleWishlist && (
                            <button
                                type="button"
                                onClick={() => onToggleWishlist(book._id)}
                                className="px-4 py-2 rounded-xl border sl-border text-sm font-medium inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                                <Heart
                                    size={15}
                                    fill={isWishlisted ? "currentColor" : "none"}
                                    className={isWishlisted ? "text-rose-500" : ""}
                                />
                                {isWishlisted ? "Saved" : "Save"}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <BookReviewsSection bookId={book._id} onRatingUpdated={onRefreshBook} />
        </ModalDialog>
    );
};

export default BookDetailsModal;
