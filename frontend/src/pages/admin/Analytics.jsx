import { useEffect, useState } from "react";
import { BarChart3, Download } from "lucide-react";

import { analyticsService } from "../../services/analyticsService";
import { useToast } from "../../context/ToastContext";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import AnalyticsCharts from "../../components/admin/AnalyticsCharts";

const Analytics = () => {
    const { toast } = useToast();

    const [categoryStats, setCategoryStats] = useState([]);
    const [popularBooks, setPopularBooks] = useState([]);
    const [activeUsers, setActiveUsers] = useState([]);
    const [monthlyBorrowings, setMonthlyBorrowings] = useState([]);
    const [categoryRatings, setCategoryRatings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                setLoading(true);
                const [categories, popular, users, monthly, ratings] = await Promise.all([
                    analyticsService.getCategories(),
                    analyticsService.getPopularBooks(),
                    analyticsService.getActiveUsers(),
                    analyticsService.getMonthlyBorrowings(),
                    analyticsService.getCategoryRatings(),
                ]);
                setCategoryStats(categories || []);
                setPopularBooks(popular || []);
                setActiveUsers(users || []);
                setMonthlyBorrowings(monthly || []);
                setCategoryRatings(ratings || []);
            } catch (err) {
                toast.error(extractApiError(err, "Failed to load analytics."));
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, [toast]);

    const handleExportCsv = () => {
        const rows = [
            ["Section", "Name", "Metric", "Value"],
            ...categoryStats.map((c) => ["Category", c._id, "Books", c.totalBooks]),
            ...popularBooks.map((b) => ["Popular Book", b.title, "Borrowings", b.borrowCount]),
            ...activeUsers.map((u) => ["Active User", u.name, "Borrowings", u.borrowCount]),
            ...categoryRatings.map((r) => [
                "Category Rating",
                r._id,
                "Average Rating",
                Number(r.averageRating || 0).toFixed(2),
            ]),
        ];

        const csv = rows
            .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
            .join("\n");

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `smart-library-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success("Analytics CSV exported!");
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Library Analytics"
                subtitle="Visual insights across borrowing trends, popular titles, and reader ratings."
                icon={BarChart3}
                actions={
                    <button
                        type="button"
                        onClick={handleExportCsv}
                        disabled={loading}
                        className="border sl-border sl-card px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>
                }
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                {loading ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        Loading analytics...
                    </div>
                ) : (
                    <AnalyticsCharts
                        monthlyBorrowings={monthlyBorrowings}
                        categoryStats={categoryStats}
                        popularBooks={popularBooks}
                        activeUsers={activeUsers}
                        categoryRatings={categoryRatings}
                    />
                )}
            </main>
        </div>
    );
};

export default Analytics;
