import {
    ResponsiveContainer,
    BarChart,
    Bar,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from "recharts";
import { BarChart3, Users, Star, TrendingUp, Layers } from "lucide-react";
import { formatMonthLabel } from "../../utils/formatters";

const ChartCard = ({ title, subtitle, icon: Icon, iconColor, children }) => (
    <section className="sl-card rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-5">
            <Icon className={iconColor} size={22} aria-hidden="true" />
            <div>
                <h2 className="text-lg font-bold">{title}</h2>
                <p className="text-xs sl-text-muted">{subtitle}</p>
            </div>
        </div>
        {children}
    </section>
);

const AnalyticsCharts = ({
    monthlyBorrowings,
    categoryStats,
    popularBooks,
    activeUsers,
    categoryRatings,
}) => {
    const monthlyFormatted = monthlyBorrowings.map((item) => ({
        month: formatMonthLabel(item._id.year, item._id.month),
        totalBorrowings: item.totalBorrowings,
    }));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard
                    title="Monthly Borrowing Trends"
                    subtitle="Borrowing volume over time"
                    icon={TrendingUp}
                    iconColor="text-blue-600"
                >
                    <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={monthlyFormatted}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                            <XAxis dataKey="month" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Line
                                type="monotone"
                                dataKey="totalBorrowings"
                                name="Borrowings"
                                stroke="#2563eb"
                                strokeWidth={3}
                                dot={{ r: 4 }}
                                isAnimationActive={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    title="Catalog by Category"
                    subtitle="Number of books per category"
                    icon={Layers}
                    iconColor="text-emerald-600"
                >
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={categoryStats}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                            <XAxis
                                dataKey="_id"
                                angle={-25}
                                textAnchor="end"
                                height={75}
                                interval={0}
                                fontSize={11}
                            />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="totalBooks" name="Books" fill="#10b981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard
                    title="Most Popular Books"
                    subtitle="Top borrowed titles"
                    icon={BarChart3}
                    iconColor="text-purple-600"
                >
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={popularBooks} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                            <XAxis type="number" allowDecimals={false} />
                            <YAxis type="category" dataKey="title" width={140} fontSize={11} />
                            <Tooltip />
                            <Bar dataKey="borrowCount" name="Borrowings" fill="#7c3aed" radius={[0, 6, 6, 0]} isAnimationActive={false} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard
                    title="Most Active Readers"
                    subtitle="Students with the highest borrowing activity"
                    icon={Users}
                    iconColor="text-amber-600"
                >
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={activeUsers}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                            <XAxis dataKey="name" fontSize={12} />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="borrowCount" name="Borrowings" fill="#f59e0b" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            <ChartCard
                title="Average Rating by Category"
                subtitle="Reader satisfaction across genres"
                icon={Star}
                iconColor="text-yellow-500"
            >
                <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={categoryRatings}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                        <XAxis
                            dataKey="_id"
                            angle={-25}
                            textAnchor="end"
                            height={85}
                            interval={0}
                            fontSize={11}
                        />
                        <YAxis domain={[0, 5]} />
                        <Tooltip />
                        <Bar dataKey="averageRating" name="Average Rating" fill="#eab308" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartCard>
        </div>
    );
};

export default AnalyticsCharts;
