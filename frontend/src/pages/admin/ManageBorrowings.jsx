import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Search } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import BorrowingsTable from "../../components/admin/BorrowingsTable";

const STATUS_FILTERS = ["all", "borrowed", "overdue", "returned"];

const ManageBorrowings = () => {
    const { toast } = useToast();
    const [borrowings, setBorrowings] = useState([]);
    const [statusFilter, setStatusFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    const loadBorrowings = useCallback(async () => {
        try {
            const data = await borrowingService.getAll();
            setBorrowings(data);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load borrowing records."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        borrowingService
            .getAll()
            .then((data) => {
                if (active) setBorrowings(data);
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load borrowing records."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleAdminReturn = async (id) => {
        try {
            setBusyId(id);
            await borrowingService.adminReturn(id);
            toast.success("Marked as returned!");
            await loadBorrowings();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update return."));
        } finally {
            setBusyId(null);
        }
    };

    const handleWaiveFine = async (id) => {
        try {
            setBusyId(id);
            await borrowingService.waiveFine(id);
            toast.success("Fine cleared!");
            await loadBorrowings();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to clear fine."));
        } finally {
            setBusyId(null);
        }
    };

    const filtered = borrowings.filter((b) => {
        const matchesStatus = statusFilter === "all" || b.status === statusFilter;
        const q = search.trim().toLowerCase();
        const matchesSearch =
            !q ||
            b.user?.name?.toLowerCase().includes(q) ||
            b.user?.email?.toLowerCase().includes(q) ||
            b.book?.title?.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
    });

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Borrowings & Returns"
                subtitle="Track issued books, process returns, and manage overdue fines."
                icon={ClipboardList}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <div className="sl-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                        {STATUS_FILTERS.map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setStatusFilter(st)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                                    statusFilter === st
                                        ? "bg-blue-600 text-white"
                                        : "sl-surface-muted sl-text-muted hover:text-blue-600"
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>

                    <div className="relative sm:w-72">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 sl-text-muted" />
                        <input
                            id="manage-borrowings-search"
                            name="search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Filter by student or book..."
                            className="sl-input w-full rounded-xl py-2 pl-9 pr-3 text-sm"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        Loading borrowings...
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        No borrowing records match your current filter.
                    </div>
                ) : (
                    <BorrowingsTable
                        borrowings={filtered}
                        busyId={busyId}
                        onAdminReturn={handleAdminReturn}
                        onWaiveFine={handleWaiveFine}
                    />
                )}
            </main>
        </div>
    );
};

export default ManageBorrowings;
