import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Library, BookOpen } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { bookService } from "../../services/bookService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import BookTable from "../../components/admin/BookTable";
import BookFormModal from "../../components/admin/BookFormModal";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import Pagination from "../../components/common/Pagination";
import BookQrModal from "../../components/books/BookQrModal";

const ManageBooks = () => {
    const { toast } = useToast();

    const [books, setBooks] = useState([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);

    const [formOpen, setFormOpen] = useState(false);
    const [editingBook, setEditingBook] = useState(null);
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [qrBook, setQrBook] = useState(null);

    const fetchBooks = useCallback(async (pageNum = page, searchVal = search) => {
        try {
            const data = await bookService.getAll({
                search: searchVal || undefined,
                page: pageNum,
                limit: 12,
            });
            setBooks(data.books || []);
            setTotalPages(data.totalPages || 1);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load books."));
        } finally {
            setLoading(false);
        }
    }, [page, search, toast]);

    useEffect(() => {
        let active = true;
        bookService
            .getAll({ search: search || undefined, page, limit: 12 })
            .then((data) => {
                if (active) {
                    setBooks(data.books || []);
                    setTotalPages(data.totalPages || 1);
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
    }, [page]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchBooks();
    };

    const handleSave = async (payload) => {
        try {
            setSaving(true);
            if (editingBook) {
                await bookService.update(editingBook._id, payload);
                toast.success("Book updated successfully!");
            } else {
                await bookService.create(payload);
                toast.success("Book added successfully!");
            }
            setFormOpen(false);
            setEditingBook(null);
            await fetchBooks();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to save book."));
        } finally {
            setSaving(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            await bookService.remove(deleteTarget._id);
            toast.success("Book deleted successfully!");
            setDeleteTarget(null);
            await fetchBooks();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to delete book."));
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Manage Books"
                subtitle="Add new titles, edit metadata, and control available inventory."
                icon={Library}
                actions={
                    <button
                        type="button"
                        onClick={() => {
                            setEditingBook(null);
                            setFormOpen(true);
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition"
                    >
                        <Plus size={18} />
                        Add Book
                    </button>
                }
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                <form onSubmit={handleSearch} className="sl-card rounded-2xl p-4 mb-6 flex gap-3">
                    <div className="relative flex-1">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 sl-text-muted" />
                        <input
                            id="manage-books-search"
                            name="search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by title, author, or ISBN..."
                            className="sl-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                    >
                        Search
                    </button>
                </form>

                {loading ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        Loading books...
                    </div>
                ) : books.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center">
                        <BookOpen size={46} className="mx-auto sl-text-muted opacity-50" />
                        <h2 className="text-lg font-bold mt-3">No books found</h2>
                    </div>
                ) : (
                    <>
                        <BookTable
                            books={books}
                            onShowQr={setQrBook}
                            onEdit={(book) => {
                                setEditingBook(book);
                                setFormOpen(true);
                            }}
                            onDelete={setDeleteTarget}
                        />
                        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
                    </>
                )}
            </main>

            {formOpen && (
                <BookFormModal
                    key={editingBook?._id || "new"}
                    open={formOpen}
                    editingBook={editingBook}
                    saving={saving}
                    onClose={() => {
                        setFormOpen(false);
                        setEditingBook(null);
                    }}
                    onSubmit={handleSave}
                />
            )}

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="Delete Book"
                message={`Are you sure you want to permanently remove "${deleteTarget?.title}" from the catalog?`}
                confirmLabel="Delete Book"
                danger
                loading={deleting}
                onConfirm={handleConfirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
            <BookQrModal book={qrBook} open={Boolean(qrBook)} onClose={() => setQrBook(null)} />
        </div>
    );
};

export default ManageBooks;
