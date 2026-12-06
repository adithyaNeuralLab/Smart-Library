import { useCallback, useEffect, useState } from "react";
import { Sparkles, BookOpen } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { bookService } from "../../services/bookService";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import BookCard from "../../components/books/BookCard";
import BookDetailsModal from "../../components/books/BookDetailsModal";
import { CardSkeletonGrid } from "../../components/common/LoadingSkeleton";

const Recommendations = () => {
    const { wishlistIds, toggleWishlistBook } = useAuth();
    const { toast } = useToast();

    const [books, setBooks] = useState([]);
    const [basedOn, setBasedOn] = useState({});
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [selectedBook, setSelectedBook] = useState(null);

    const fetchRecommendations = useCallback(async () => {
        try {
            const data = await bookService.getRecommendations();
            setBooks(data.recommendations || []);
            setBasedOn(data.basedOn || {});
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load recommendations."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        bookService
            .getRecommendations()
            .then((data) => {
                if (active) {
                    setBooks(data.recommendations || []);
                    setBasedOn(data.basedOn || {});
                }
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load recommendations."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleBorrow = async (bookId) => {
        try {
            setBusyId(bookId);
            await borrowingService.borrow(bookId);
            toast.success("Book borrowed successfully!");
            await fetchRecommendations();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to borrow book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleWishlist = async (bookId) => {
        try {
            const res = await toggleWishlistBook(bookId);
            toast.info(res.message);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update wishlist."));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Recommended for You"
                subtitle="Personalized picks curated from your interests and borrowing history."
                icon={Sparkles}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {(basedOn.favoriteCategory || basedOn.previousCategories?.length > 0) && (
                    <div className="sl-card rounded-2xl p-5 mb-8 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium sl-text-muted mr-2">Based on:</span>
                        {basedOn.favoriteCategory && (
                            <span className="bg-blue-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                                {basedOn.favoriteCategory}
                            </span>
                        )}
                        {basedOn.previousCategories?.map((cat) => (
                            <span
                                key={cat}
                                className="bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-semibold px-3 py-1 rounded-full"
                            >
                                {cat}
                            </span>
                        ))}
                    </div>
                )}

                {loading ? (
                    <CardSkeletonGrid count={4} />
                ) : books.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center">
                        <BookOpen size={48} className="mx-auto sl-text-muted opacity-50" />
                        <h2 className="text-xl font-bold mt-4">No recommendations available yet</h2>
                        <p className="text-sm sl-text-muted mt-1">
                            Borrow books or set a favorite category in your profile.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {books.map((book) => (
                            <BookCard
                                key={book._id}
                                book={book}
                                isWishlisted={wishlistIds.has(String(book._id))}
                                onToggleWishlist={handleWishlist}
                                onBorrow={handleBorrow}
                                onOpenDetails={setSelectedBook}
                                busyId={busyId}
                            />
                        ))}
                    </div>
                )}
            </main>

            <BookDetailsModal
                book={selectedBook}
                open={Boolean(selectedBook)}
                onClose={() => setSelectedBook(null)}
                isWishlisted={selectedBook ? wishlistIds.has(String(selectedBook._id)) : false}
                onToggleWishlist={handleWishlist}
                onBorrow={handleBorrow}
                onRefreshBook={fetchRecommendations}
                busyId={busyId}
            />
        </div>
    );
};

export default Recommendations;
