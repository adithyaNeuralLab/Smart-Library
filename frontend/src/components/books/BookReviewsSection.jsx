import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { bookService } from "../../services/bookService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { extractApiError, formatDate } from "../../utils/formatters";
import StarRating from "../common/StarRating";

const BookReviewsSection = ({ bookId, onRatingUpdated }) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const loadReviews = useCallback(async () => {
        try {
            const data = await bookService.getReviews(bookId);
            setReviews(data);
        } catch {
            // Silent fallback in modal
        } finally {
            setLoading(false);
        }
    }, [bookId]);

    useEffect(() => {
        if (!bookId) return undefined;
        let active = true;
        bookService
            .getReviews(bookId)
            .then((data) => {
                if (active) setReviews(data);
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [bookId]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            await bookService.submitReview(bookId, { rating, comment });
            toast.success("Your review has been saved!");
            setComment("");
            await loadReviews();
            onRatingUpdated?.();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to submit review."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (reviewId) => {
        try {
            await bookService.deleteReview(reviewId);
            toast.success("Review removed.");
            await loadReviews();
            onRatingUpdated?.();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to delete review."));
        }
    };

    return (
        <div className="mt-6 pt-5 border-t sl-border">
            <h2 className="text-base font-bold mb-3">Reader Reviews ({reviews.length})</h2>

            <form onSubmit={handleSubmit} className="sl-surface-muted rounded-xl p-4 mb-4 space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Rate this book</span>
                    <StarRating value={rating} onChange={setRating} interactive size={20} />
                </div>
                <textarea
                    id="review-comment"
                    name="comment"
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts with fellow readers..."
                    maxLength={1000}
                    className="sl-input w-full rounded-lg p-2.5 text-sm"
                />
                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={submitting}
                        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition"
                    >
                        {submitting ? "Saving..." : "Post Review"}
                    </button>
                </div>
            </form>

            {loading ? (
                <p className="text-sm sl-text-muted">Loading reviews...</p>
            ) : reviews.length === 0 ? (
                <p className="text-sm sl-text-muted">No reviews yet. Be the first to review!</p>
            ) : (
                <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                    {reviews.map((rev) => {
                        const isOwner = String(rev.user?._id || rev.user) === String(user?.id);
                        return (
                            <div key={rev._id} className="rounded-xl border sl-border p-3 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <span className="font-semibold">{rev.user?.name || "Reader"}</span>
                                        <span className="text-xs sl-text-muted ml-2">
                                            {formatDate(rev.updatedAt)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <StarRating value={rev.rating} size={14} />
                                        {(isOwner || user?.role === "admin") && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(rev._id)}
                                                aria-label="Delete review"
                                                className="text-red-500 hover:text-red-600 p-1"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {rev.comment && <p className="mt-1.5 sl-text-muted">{rev.comment}</p>}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default BookReviewsSection;
