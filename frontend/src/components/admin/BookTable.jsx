import { Edit, Trash2, QrCode } from "lucide-react";
import StarRating from "../common/StarRating";

const BookTable = ({ books, onEdit, onDelete, onShowQr }) => {
    return (
        <div
            tabIndex={0}
            role="region"
            aria-label="Library books inventory"
            className="sl-table-wrapper sl-card rounded-2xl shadow-sm"
        >
            <table className="sl-table sl-table--responsive text-sm">
                <thead>
                    <tr className="border-b sl-border text-left text-xs uppercase tracking-wider sl-text-muted">
                        <th scope="col" className="px-5 py-3.5">Title & Author</th>
                        <th scope="col" className="px-5 py-3.5">Category</th>
                        <th scope="col" className="px-5 py-3.5">ISBN</th>
                        <th scope="col" className="px-5 py-3.5">Rating</th>
                        <th scope="col" className="px-5 py-3.5">Copies</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y sl-border">
                    {books.map((book) => (
                        <tr key={book._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td data-label="Title" className="px-5 py-3.5">
                                <div className="font-semibold">{book.title}</div>
                                <div className="text-xs sl-text-muted">{book.author}</div>
                            </td>
                            <td data-label="Category" className="px-5 py-3.5">
                                <span className="text-xs font-medium bg-blue-600/10 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-full">
                                    {book.category}
                                </span>
                            </td>
                            <td data-label="ISBN" className="px-5 py-3.5 sl-text-muted font-mono text-xs">
                                {book.isbn || "—"}
                            </td>
                            <td data-label="Rating" className="px-5 py-3.5">
                                <StarRating value={book.rating} />
                            </td>
                            <td data-label="Copies" className="px-5 py-3.5">
                                <span
                                    className={
                                        book.availableCopies > 0
                                            ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                                            : "text-red-600 dark:text-red-400 font-semibold"
                                    }
                                >
                                    {book.availableCopies}
                                </span>
                                <span className="sl-text-muted"> / {book.totalCopies}</span>
                            </td>
                            <td data-label="Actions" className="px-5 py-3.5 text-right">
                                <div className="inline-flex items-center gap-2">
                                    {onShowQr && (
                                        <button
                                            type="button"
                                            onClick={() => onShowQr(book)}
                                            aria-label={`QR Code for ${book.title}`}
                                            className="p-2 rounded-lg border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                                        >
                                            <QrCode size={16} />
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onEdit(book)}
                                        aria-label={`Edit ${book.title}`}
                                        className="p-2 rounded-lg border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-600 dark:text-blue-400 transition"
                                    >
                                        <Edit size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onDelete(book)}
                                        aria-label={`Delete ${book.title}`}
                                        className="p-2 rounded-lg border sl-border hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 transition"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default BookTable;
