import { useCallback, useEffect, useState } from "react";
import { Heart, BookOpen } from "lucide-react";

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

const Wishlist = () => {
    const { wishlistIds, toggleWishlistBook } = useAuth();
    const { toast } = useToast();

    const [books, setBooks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [selectedBook, setSelectedBook] = useState(null);

    const loadWishlist = useCallback(async () => {
        try {
            const data = await bookService.getWishlist();
            setBooks(Array.isArray(data) ? data : []);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load wishlist."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        bookService
            .getWishlist()
            .then((data) => {
                if (active) setBooks(Array.isArray(data) ? data : []);
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load wishlist."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleToggleWishlist = async (bookId) => {
        try {
            const res = await toggleWishlistBook(bookId);
            toast.info(res.message);
            await loadWishlist();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update wishlist."));
        }
    };

    const handleBorrow = async (bookId) => {
        try {
            setBusyId(bookId);
            await borrowingService.borrow(bookId);
            toast.success("Book borrowed successfully!");
            await loadWishlist();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to borrow book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleReserve = async (bookId) => {
        try {
            setBusyId(bookId);
            const res = await borrowingService.reserve(bookId);
            toast.success(res.message);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to reserve book."));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Saved Reading List"
                subtitle="Books you have bookmarked to read or borrow later."
                icon={Heart}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {loading ? (
                    <CardSkeletonGrid count={4} />
                ) : books.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center">
                        <BookOpen size={48} className="mx-auto sl-text-muted opacity-50" />
                        <h2 className="text-xl font-bold mt-4">Your wishlist is empty</h2>
                        <p className="text-sm sl-text-muted mt-1">
                            Tap the heart icon on any book to save it here.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {books.map((book) => (
                            <BookCard
                                key={book._id}
                                book={book}
                                isWishlisted={wishlistIds.has(String(book._id))}
                                onToggleWishlist={handleToggleWishlist}
                                onBorrow={handleBorrow}
                                onReserve={handleReserve}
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
                onToggleWishlist={handleToggleWishlist}
                onBorrow={handleBorrow}
                onReserve={handleReserve}
                onRefreshBook={loadWishlist}
                busyId={busyId}
            />
        </div>
    );
};

export default Wishlist;
