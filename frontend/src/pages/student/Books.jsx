import { useCallback, useEffect, useState } from "react";
import { BookOpen, Library } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { bookService } from "../../services/bookService";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import BookFilters from "../../components/books/BookFilters";
import BookCard from "../../components/books/BookCard";
import BookDetailsModal from "../../components/books/BookDetailsModal";
import Pagination from "../../components/common/Pagination";
import { CardSkeletonGrid } from "../../components/common/LoadingSkeleton";

const Books = () => {
    const { wishlistIds, toggleWishlistBook } = useAuth();
    const { toast } = useToast();

    const [books, setBooks] = useState([]);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [minRating, setMinRating] = useState("");
    const [sort, setSort] = useState("newest");
    const [availableOnly, setAvailableOnly] = useState(false);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalBooks, setTotalBooks] = useState(0);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [selectedBook, setSelectedBook] = useState(null);

    const fetchBooks = useCallback(async () => {
        try {
            const data = await bookService.getAll({
                search: search || undefined,
                category: category || undefined,
                minRating: minRating || undefined,
                sort,
                availableOnly: availableOnly ? "true" : undefined,
                page,
                limit: 12,
            });
            setBooks(data.books || []);
            setTotalPages(data.totalPages || 1);
            setTotalBooks(data.totalBooks || 0);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load books."));
        } finally {
            setLoading(false);
        }
    }, [search, category, minRating, sort, availableOnly, page, toast]);

    useEffect(() => {
        let active = true;
        bookService
            .getAll({
                search: search || undefined,
                category: category || undefined,
                minRating: minRating || undefined,
                sort,
                availableOnly: availableOnly ? "true" : undefined,
                page,
                limit: 12,
            })
            .then((data) => {
                if (active) {
                    setBooks(data.books || []);
                    setTotalPages(data.totalPages || 1);
                    setTotalBooks(data.totalBooks || 0);
                }
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load books."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, category, minRating, sort, availableOnly]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setPage(1);
        fetchBooks();
    };

    const handleReset = () => {
        setSearch("");
        setCategory("");
        setMinRating("");
        setSort("newest");
        setAvailableOnly(false);
        setPage(1);
    };

    const handleBorrow = async (bookId) => {
        try {
            setBusyId(bookId);
            await borrowingService.borrow(bookId);
            toast.success("Book borrowed! Due in 14 days.");
            await fetchBooks();
            if (selectedBook?._id === bookId) {
                const fresh = await bookService.getById(bookId);
                setSelectedBook(fresh);
            }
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
            toast.success(res.message || "Book reserved!");
        } catch (err) {
            toast.error(extractApiError(err, "Failed to reserve book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleToggleWishlist = async (bookId) => {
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
                title="Browse Library Catalog"
                subtitle={`${totalBooks} titles available to explore, borrow, review, and save.`}
                icon={Library}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <BookFilters
                    search={search}
                    onSearchChange={setSearch}
                    category={category}
                    onCategoryChange={(val) => {
                        setCategory(val);
                        setPage(1);
                    }}
                    minRating={minRating}
                    onMinRatingChange={(val) => {
                        setMinRating(val);
                        setPage(1);
                    }}
                    sort={sort}
                    onSortChange={(val) => {
                        setSort(val);
                        setPage(1);
                    }}
                    availableOnly={availableOnly}
                    onAvailableOnlyChange={(checked) => {
                        setAvailableOnly(checked);
                        setPage(1);
                    }}
                    onSubmit={handleSearchSubmit}
                    onReset={handleReset}
                />

                {loading ? (
                    <CardSkeletonGrid count={8} />
                ) : books.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center">
                        <BookOpen size={48} className="mx-auto sl-text-muted opacity-50" />
                        <h2 className="text-xl font-bold mt-4">No matching books found</h2>
                        <p className="text-sm sl-text-muted mt-1">
                            Try adjusting your search query or clearing active filters.
                        </p>
                    </div>
                ) : (
                    <>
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
                        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                    </>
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
                onRefreshBook={fetchBooks}
                busyId={busyId}
            />
        </div>
    );
};

export default Books;
