import { useEffect, useState } from "react";
import {
    BookOpen,
    Users,
    ClipboardList,
    BookMarked,
    Star,
    TrendingUp,
    AlertTriangle,
    ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

import { analyticsService } from "../../services/analyticsService";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import StatCard from "../../components/admin/StatCard";
import { StatSkeletonRow } from "../../components/common/LoadingSkeleton";

const AdminDashboard = () => {
    const { toast } = useToast();
    const [overview, setOverview] = useState(null);
    const [categoryStats, setCategoryStats] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboard = async () => {
            try {
                const [overviewData, categoryData] = await Promise.all([
                    analyticsService.getOverview(),
                    analyticsService.getCategories(),
                ]);
                setOverview(overviewData);
                setCategoryStats(categoryData || []);
            } catch (err) {
                toast.error(extractApiError(err, "Failed to load admin dashboard."));
            } finally {
                setLoading(false);
            }
        };
        fetchDashboard();
    }, [toast]);

    const maxCategoryBooks = Math.max(1, ...categoryStats.map((c) => c.totalBooks || 0));

    return (
        <div className="min-h-screen">
            <AppNavbar />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
                        <p className="sl-text-muted mt-1">
                            Monitor library inventory, active loans, overdue items, and member growth.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            to="/admin/books"
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                        >
                            Manage Books
                        </Link>
                        <Link
                            to="/admin/analytics"
                            className="border sl-border sl-card px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            Full Analytics <ArrowRight size={15} />
                        </Link>
                    </div>
                </div>

                {loading ? (
                    <StatSkeletonRow count={4} />
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard label="Total Books" value={overview?.totalBooks ?? 0} icon={BookOpen} color="blue" />
                            <StatCard label="Registered Students" value={overview?.totalStudents ?? 0} icon={Users} color="purple" />
                            <StatCard label="Active Borrowings" value={overview?.currentlyBorrowed ?? 0} icon={BookMarked} color="green" />
                            <StatCard
                                label="Overdue Loans"
                                value={overview?.overdueBooks ?? 0}
                                icon={AlertTriangle}
                                color={overview?.overdueBooks > 0 ? "red" : "orange"}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                            <StatCard label="Total Borrowings" value={overview?.totalBorrowings ?? 0} icon={ClipboardList} color="blue" />
                            <StatCard label="Returned Books" value={overview?.returnedBooks ?? 0} icon={TrendingUp} color="green" />
                            <StatCard
                                label="Average Rating"
                                value={Number(overview?.averageRating || 0).toFixed(2)}
                                icon={Star}
                                color="orange"
                            />
                        </div>

                        <section className="sl-card rounded-2xl p-6 shadow-sm">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-xl font-bold">Catalog Distribution by Category</h2>
                                    <p className="text-sm sl-text-muted mt-0.5">
                                        Book count across all library genres.
                                    </p>
                                </div>
                                <BookOpen className="text-blue-500" size={22} />
                            </div>

                            {categoryStats.length === 0 ? (
                                <p className="text-sm sl-text-muted">No books in catalog yet.</p>
                            ) : (
                                <div className="space-y-4">
                                    {categoryStats.map((item) => {
                                        const count = item.totalBooks || 0;
                                        const widthPct = Math.round((count / maxCategoryBooks) * 100);
                                        return (
                                            <div key={item._id}>
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span className="font-medium">{item._id}</span>
                                                    <span className="sl-text-muted">
                                                        {count} {count === 1 ? "book" : "books"}
                                                    </span>
                                                </div>
                                                <div className="w-full sl-surface-muted rounded-full h-2.5 overflow-hidden">
                                                    <div
                                                        className="bg-blue-600 h-full rounded-full transition-all"
                                                        style={{ width: `${widthPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default AdminDashboard;
