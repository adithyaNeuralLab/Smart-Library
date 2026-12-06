import { useEffect, useState } from "react";
import { Trophy, Flame, Award, Target } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import StatCard from "../../components/admin/StatCard";

const ReadingAnalytics = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadStats = async () => {
        try {
            const res = await platformService.getReadingAnalytics();
            setData(res);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        platformService
            .getReadingAnalytics()
            .then((res) => {
                if (active) setData(res);
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleJoinChallenge = async (id) => {
        try {
            await platformService.joinChallenge(id);
            toast.success("Joined reading challenge!");
            await loadStats();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Reading Analytics & Gamification"
                subtitle="Track monthly reading streaks, earned badges, challenges, and department leaderboards."
                icon={Trophy}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {loading || !data ? (
                    <div className="sl-card rounded-2xl p-10 text-center sl-text-muted">Loading reading stats...</div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            <StatCard label="Reward Points" value={data.profile?.points || 0} icon={Trophy} color="orange" />
                            <StatCard label="Reading Streak" value={`${data.profile?.readingStreak || 0} days`} icon={Flame} color="red" />
                            <StatCard label="Books Completed" value={data.stats?.returnedCount || 0} icon={Award} color="green" />
                            <StatCard
                                label="Monthly Goal"
                                value={`${data.stats?.thisMonthCount || 0} / ${data.stats?.monthlyGoal || 4}`}
                                helper={`${data.stats?.goalProgressPct || 0}% complete`}
                                icon={Target}
                                color="blue"
                            />
                        </div>

                        {/* Badges */}
                        <section className="sl-card rounded-2xl p-6">
                            <h2 className="text-lg font-bold mb-3">Earned Achievement Badges</h2>
                            {data.profile?.badges?.length ? (
                                <div className="flex flex-wrap gap-2">
                                    {data.profile.badges.map((badge) => (
                                        <span key={badge} className="px-3.5 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs font-bold">
                                            🏅 {badge}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm sl-text-muted">Borrow and return books to unlock achievement badges!</p>
                            )}
                        </section>

                        {/* Challenges & Leaderboard */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <section className="sl-card rounded-2xl p-6 space-y-4">
                                <h2 className="text-lg font-bold">Active Reading Challenges</h2>
                                {data.challenges?.length === 0 ? (
                                    <p className="text-sm sl-text-muted">No active challenges right now.</p>
                                ) : (
                                    data.challenges.map((ch) => {
                                        const joined = (ch.participants || []).some(
                                            (p) => String(p.user) === String(user?.id)
                                        );
                                        return (
                                            <div key={ch._id} className="sl-surface-muted rounded-xl p-4 flex items-center justify-between gap-3">
                                                <div>
                                                    <p className="font-bold text-sm">{ch.title}</p>
                                                    <p className="text-xs sl-text-muted mt-0.5">{ch.description}</p>
                                                    <p className="text-xs font-semibold text-blue-600 mt-1">
                                                        Target: {ch.targetBooks} books · +{ch.pointsReward} pts
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    disabled={joined}
                                                    onClick={() => handleJoinChallenge(ch._id)}
                                                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 disabled:bg-slate-400 text-white text-xs font-semibold"
                                                >
                                                    {joined ? "Joined" : "Join"}
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </section>

                            <section className="sl-card rounded-2xl p-6 space-y-4">
                                <h2 className="text-lg font-bold">Top Readers & Department Competition</h2>
                                <div className="divide-y sl-border">
                                    {data.leaderboard?.slice(0, 6).map((reader, idx) => (
                                        <div key={reader._id} className="py-2.5 flex items-center justify-between text-sm">
                                            <span>
                                                <strong className="mr-2">#{idx + 1}</strong>
                                                {reader.name} <span className="text-xs sl-text-muted">({reader.department})</span>
                                            </span>
                                            <span className="font-bold text-blue-600">{reader.points} pts</span>
                                        </div>
                                    ))}
                                </div>

                                <div className="pt-2 border-t sl-border">
                                    <p className="text-xs font-bold uppercase sl-text-muted mb-2">Department Standings</p>
                                    <div className="flex flex-wrap gap-2">
                                        {data.departmentCompetition?.map((d) => (
                                            <span key={d._id} className="text-xs px-3 py-1 rounded-lg sl-surface-muted font-semibold">
                                                {d._id || "General"}: {d.totalPoints} pts
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
};

export default ReadingAnalytics;
