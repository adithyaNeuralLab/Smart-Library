import { useCallback, useEffect, useState } from "react";
import { BookOpen, Library, Star, ArrowRight, AlertTriangle, Heart } from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { bookService } from "../../services/bookService";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import StatCard from "../../components/admin/StatCard";
import BookCard from "../../components/books/BookCard";
import BookDetailsModal from "../../components/books/BookDetailsModal";
import StatusBadge from "../../components/common/StatusBadge";
import { CardSkeletonGrid, StatSkeletonRow } from "../../components/common/LoadingSkeleton";

const StudentDashboard = () => {
    const { user, wishlistIds, toggleWishlistBook } = useAuth();
    const { toast } = useToast();

    const [totalBooks, setTotalBooks] = useState(0);
    const [borrowings, setBorrowings] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [selectedBook, setSelectedBook] = useState(null);

    const loadDashboard = useCallback(async () => {
        try {
            const [booksRes, borrowingsRes, recRes] = await Promise.all([
                bookService.getAll({ limit: 1 }),
                borrowingService.getMine(),
                bookService.getRecommendations(),
            ]);
            setTotalBooks(booksRes.totalBooks || 0);
            setBorrowings(borrowingsRes);
            setRecommendations(recRes.recommendations || []);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load dashboard."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        Promise.all([
            bookService.getAll({ limit: 1 }),
            borrowingService.getMine(),
            bookService.getRecommendations(),
        ])
            .then(([booksRes, borrowingsRes, recRes]) => {
                if (active) {
                    setTotalBooks(booksRes.totalBooks || 0);
                    setBorrowings(borrowingsRes);
                    setRecommendations(recRes.recommendations || []);
                }
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load dashboard."));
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
            await loadDashboard();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to borrow book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleReserve = async (bookId) => {
        try {
            setBusyId(bookId);
            await borrowingService.reserve(bookId);
            toast.success("Added to reservation waitlist!");
        } catch (err) {
            toast.error(extractApiError(err, "Failed to reserve book."));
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

    const activeBorrowings = borrowings.filter((b) => b.status === "borrowed" || b.status === "overdue");
    const overdueCount = borrowings.filter((b) => b.status === "overdue").length;

    return (
        <div className="min-h-screen">
            <AppNavbar />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                <section>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Welcome back, {user?.name || "Reader"}!
                    </h1>
                    <p className="sl-text-muted mt-1">
                        Track your active loans, manage due dates, and explore curated picks.
                    </p>
                </section>

                {overdueCount > 0 && (
                    <div
                        role="alert"
                        className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                        <div className="flex items-center gap-3 text-red-700 dark:text-red-300">
                            <AlertTriangle size={20} className="shrink-0" />
                            <span className="text-sm font-semibold">
                                You have {overdueCount} overdue book{overdueCount > 1 ? "s" : ""}. Please return soon to stop daily late fees.
                            </span>
                        </div>
                        <Link
                            to="/my-books"
                            className="text-xs font-semibold px-3.5 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 transition"
                        >
                            View My Books
                        </Link>
                    </div>
                )}

                {loading ? (
                    <StatSkeletonRow count={4} />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard label="Catalog Size" value={totalBooks} icon={Library} color="blue" />
                        <StatCard label="Active Loans" value={activeBorrowings.length} icon={BookOpen} color="green" />
                        <StatCard label="Saved Wishlist" value={wishlistIds.size} icon={Heart} color="purple" />
                        <StatCard label="Recommendations" value={recommendations.length} icon={Star} color="orange" />
                    </div>
                )}

                {activeBorrowings.length > 0 && (
                    <section className="sl-card rounded-2xl p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold">Currently Borrowed</h2>
                            <Link to="/my-books" className="text-sm text-blue-600 dark:text-blue-400 font-medium inline-flex items-center gap-1 hover:underline">
                                Manage All <ArrowRight size={15} />
                            </Link>
                        </div>
                        <div className="divide-y sl-border">
                            {activeBorrowings.slice(0, 3).map((item) => (
                                <div key={item._id} className="py-3 flex items-center justify-between gap-4">
                                    <div>
                                        <p className="font-semibold text-sm">{item.book?.title || "Unknown Book"}</p>
                                        <p className="text-xs sl-text-muted">Due {formatDate(item.dueDate)}</p>
                                    </div>
                                    <StatusBadge status={item.status} />
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                <section>
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-2xl font-bold">Recommended for You</h2>
                            <p className="text-sm sl-text-muted mt-0.5">
                                Tailored to your favorite topics and reading history.
                            </p>
                        </div>
                        <Link
                            to="/recommendations"
                            className="inline-flex items-center gap-1 text-sm text-blue-600 dark:text-blue-400 font-semibold hover:underline"
                        >
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>

                    {loading ? (
                        <CardSkeletonGrid count={4} />
                    ) : recommendations.length === 0 ? (
                        <div className="sl-card rounded-2xl p-10 text-center">
                            <p className="sl-text-muted">Browse the catalog to start getting personalized recommendations.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {recommendations.slice(0, 4).map((book) => (
                                <BookCard
                                    key={book._id}
                                    book={book}
                                    isWishlisted={wishlistIds.has(String(book._id))}
                                    onToggleWishlist={handleWishlist}
                                    onBorrow={handleBorrow}
                                    onReserve={handleReserve}
                                    onOpenDetails={setSelectedBook}
                                    busyId={busyId}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </main>

            <BookDetailsModal
                book={selectedBook}
                open={Boolean(selectedBook)}
                onClose={() => setSelectedBook(null)}
                isWishlisted={selectedBook ? wishlistIds.has(String(selectedBook._id)) : false}
                onToggleWishlist={handleWishlist}
                onBorrow={handleBorrow}
                onReserve={handleReserve}
                onRefreshBook={loadDashboard}
                busyId={busyId}
            />
        </div>
    );
};

export default StudentDashboard;
