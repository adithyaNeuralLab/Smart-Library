import { useCallback, useEffect, useState } from "react";
import { BookOpen, Calendar, RotateCcw, RefreshCw, Clock, XCircle } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError, formatCurrency, formatDate, getDaysRemaining } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { CardSkeletonGrid } from "../../components/common/LoadingSkeleton";

const TABS = [
    { key: "all", label: "All" },
    { key: "borrowed", label: "Active" },
    { key: "overdue", label: "Overdue" },
    { key: "returned", label: "Returned" },
];

const MyBooks = () => {
    const { toast } = useToast();

    const [borrowings, setBorrowings] = useState([]);
    const [reservations, setReservations] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    const loadData = useCallback(async () => {
        try {
            const [borrowingData, reservationData] = await Promise.all([
                borrowingService.getMine(),
                borrowingService.getMyReservations(),
            ]);
            setBorrowings(borrowingData);
            setReservations(reservationData.filter((r) => r.status === "waiting" || r.status === "ready"));
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load your books."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        Promise.all([
            borrowingService.getMine(),
            borrowingService.getMyReservations(),
        ])
            .then(([borrowingData, reservationData]) => {
                if (active) {
                    setBorrowings(borrowingData);
                    setReservations(reservationData.filter((r) => r.status === "waiting" || r.status === "ready"));
                }
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load your books."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleReturn = async (id) => {
        try {
            setBusyId(id);
            await borrowingService.returnBook(id);
            toast.success("Book returned successfully!");
            await loadData();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to return book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleRenew = async (id) => {
        try {
            setBusyId(id);
            await borrowingService.renewBook(id);
            toast.success("Due date extended by 7 days!");
            await loadData();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to renew book."));
        } finally {
            setBusyId(null);
        }
    };

    const handleCancelReservation = async (id) => {
        try {
            setBusyId(id);
            await borrowingService.cancelReservation(id);
            toast.info("Reservation cancelled.");
            await loadData();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to cancel reservation."));
        } finally {
            setBusyId(null);
        }
    };

    const filtered =
        activeTab === "all"
            ? borrowings
            : borrowings.filter((b) => b.status === activeTab);

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="My Books & Loans"
                subtitle="Manage borrowed books, renew loans, track fines, and view waitlist reservations."
                icon={BookOpen}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
                <section>
                    <div className="flex flex-wrap items-center gap-2 mb-6" role="tablist" aria-label="Filter borrowings">
                        {TABS.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                                    activeTab === tab.key
                                        ? "bg-blue-600 text-white shadow-sm"
                                        : "sl-card border sl-border sl-text-muted hover:text-blue-600"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <CardSkeletonGrid count={3} />
                    ) : filtered.length === 0 ? (
                        <div className="sl-card rounded-2xl p-12 text-center">
                            <BookOpen size={48} className="mx-auto sl-text-muted opacity-50" />
                            <h2 className="text-xl font-bold mt-4">No borrowings in this view</h2>
                            <p className="text-sm sl-text-muted mt-1">
                                Browse the library catalog to borrow your next book.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filtered.map((borrowing) => {
                                const book = borrowing.book;
                                const isReturned = borrowing.status === "returned";
                                const isOverdue = borrowing.status === "overdue";
                                const daysLeft = getDaysRemaining(borrowing.dueDate);
                                const isBusy = busyId === borrowing._id;

                                return (
                                    <article key={borrowing._id} className="sl-card rounded-2xl overflow-hidden shadow-sm flex flex-col">
                                        <div className="h-40 sl-surface-muted flex items-center justify-center overflow-hidden">
                                            {book?.image ? (
                                                <img src={book.image} alt={book.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <BookOpen size={44} className="sl-text-muted opacity-50" />
                                            )}
                                        </div>

                                        <div className="p-5 flex-1 flex flex-col">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <h2 className="font-bold text-base leading-snug">
                                                        {book?.title || "Unknown Book"}
                                                    </h2>
                                                    <p className="text-xs sl-text-muted mt-0.5">
                                                        {book?.author || "Unknown Author"}
                                                    </p>
                                                </div>
                                                <StatusBadge status={borrowing.status} />
                                            </div>

                                            <div className="mt-4 space-y-2 text-xs">
                                                <div className="flex items-center gap-2">
                                                    <Calendar size={14} className="text-blue-500" />
                                                    <span className="sl-text-muted">Issued:</span>
                                                    <span className="font-medium">{formatDate(borrowing.issueDate)}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Calendar size={14} className="text-amber-500" />
                                                    <span className="sl-text-muted">Due:</span>
                                                    <span className="font-medium">{formatDate(borrowing.dueDate)}</span>
                                                    {!isReturned && daysLeft !== null && (
                                                        <span className={isOverdue ? "text-red-500 font-semibold" : "sl-text-muted"}>
                                                            ({isOverdue ? `${Math.abs(daysLeft)}d late` : `${daysLeft}d left`})
                                                        </span>
                                                    )}
                                                </div>
                                                {borrowing.returnDate && (
                                                    <div className="flex items-center gap-2">
                                                        <RotateCcw size={14} className="text-emerald-500" />
                                                        <span className="sl-text-muted">Returned:</span>
                                                        <span className="font-medium">{formatDate(borrowing.returnDate)}</span>
                                                    </div>
                                                )}
                                                {borrowing.fineAmount > 0 && !borrowing.finePaid && (
                                                    <p className="text-red-600 dark:text-red-400 font-semibold pt-1">
                                                        Late Fee: {formatCurrency(borrowing.fineAmount)}
                                                    </p>
                                                )}
                                            </div>

                                            {!isReturned && (
                                                <div className="mt-auto pt-4 flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleReturn(borrowing._id)}
                                                        className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                                                    >
                                                        <RotateCcw size={14} />
                                                        Return
                                                    </button>
                                                    {!isOverdue && borrowing.renewalCount < 1 && (
                                                        <button
                                                            type="button"
                                                            disabled={isBusy}
                                                            onClick={() => handleRenew(borrowing._id)}
                                                            className="px-3 py-2 rounded-xl border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1 transition"
                                                        >
                                                            <RefreshCw size={14} />
                                                            Renew +7d
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>

                {reservations.length > 0 && (
                    <section>
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            <Clock size={20} className="text-amber-500" />
                            Active Reservations
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {reservations.map((res) => (
                                <div key={res._id} className="sl-card rounded-2xl p-4 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-sm">{res.book?.title || "Book"}</p>
                                        <p className="text-xs sl-text-muted">{res.book?.author}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                            <StatusBadge
                                                status={res.status}
                                                label={res.status === "ready" ? "Ready to Borrow!" : "On Waitlist"}
                                            />
                                            {res.status === "waiting" && res.queuePosition > 0 && (
                                                <span className="text-[11px] sl-text-muted">
                                                    Queue #{res.queuePosition} · ~{res.estimatedWaitDays}d wait
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busyId === res._id}
                                        onClick={() => handleCancelReservation(res._id)}
                                        aria-label="Cancel reservation"
                                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                                    >
                                        <XCircle size={18} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
};

export default MyBooks;
