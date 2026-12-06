import { ChevronLeft, ChevronRight } from "lucide-react";

const Pagination = ({ page, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;

    return (
        <nav aria-label="Pagination" className="flex justify-center items-center gap-4 mt-10">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="flex items-center gap-1 px-4 py-2 border sl-border rounded-xl sl-card text-sm font-medium disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
                <ChevronLeft size={18} aria-hidden="true" />
                Previous
            </button>

            <span className="text-sm font-medium sl-text-muted">
                Page {page} of {totalPages}
            </span>

            <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
                className="flex items-center gap-1 px-4 py-2 border sl-border rounded-xl sl-card text-sm font-medium disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
                Next
                <ChevronRight size={18} aria-hidden="true" />
            </button>
        </nav>
    );
};

export default Pagination;
