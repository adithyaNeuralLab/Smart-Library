import { useEffect, useState } from "react";
import { ShieldCheck, BrainCircuit, Database, BellRing, FileSpreadsheet, Printer } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { extractApiError, formatCurrency, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";

const GovernanceCenter = () => {
    const { toast } = useToast();

    const [predictive, setPredictive] = useState(null);
    const [report, setReport] = useState(null);
    const [auditLogs, setAuditLogs] = useState([]);
    const [backups, setBackups] = useState([]);
    const [health, setHealth] = useState(null);
    const [loading, setLoading] = useState(true);

    const loadAll = async () => {
        try {
            const [pred, rep, logs, bk] = await Promise.all([
                platformService.getPredictive(),
                platformService.getAdvancedReport(),
                platformService.listAuditLogs(),
                platformService.listBackups(),
            ]);
            setPredictive(pred);
            setReport(rep);
            setAuditLogs(logs);
            setBackups(bk.backups || []);
            setHealth(bk.health || null);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        Promise.all([
            platformService.getPredictive(),
            platformService.getAdvancedReport(),
            platformService.listAuditLogs(),
            platformService.listBackups(),
        ])
            .then(([pred, rep, logs, bk]) => {
                if (active) {
                    setPredictive(pred);
                    setReport(rep);
                    setAuditLogs(logs);
                    setBackups(bk.backups || []);
                    setHealth(bk.health || null);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleCreateBackup = async () => {
        try {
            await platformService.createBackup();
            toast.success("Database backup snapshot created!");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleRunReminders = async () => {
        try {
            const res = await platformService.triggerReminders();
            toast.success(`Reminders dispatched: ${res.remindersSent}`);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleExportExcel = () => {
        if (!report) return;
        const rows = [
            ["Metric", "Value"],
            ["Period Borrowings", report.totalBorrowingsInPeriod],
            ["Fines Collected (INR)", report.fineCollected],
            ["Inventory Valuation (INR)", report.inventoryValuation],
            ...(report.departmentBorrowings || []).map((d) => [`Dept: ${d.department}`, d.count]),
            ...(report.semesterUsage || []).map((s) => [`Semester: ${s.semester}`, s.count]),
        ];
        const tsv = rows.map((r) => r.join("\t")).join("\n");
        const blob = new Blob([tsv], { type: "application/vnd.ms-excel" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `smartlibrary-report-${new Date().toISOString().slice(0, 10)}.xls`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Excel report downloaded!");
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Predictive Intelligence, Audit Trail & Backups"
                subtitle="Demand forecasting, overdue risk alerts, compliance logs, automated reminders, and database snapshots."
                icon={ShieldCheck}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={handleRunReminders} className="border sl-border sl-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
                            <BellRing size={14} /> Run Reminders
                        </button>
                        <button type="button" onClick={handleExportExcel} className="border sl-border sl-card px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
                            <FileSpreadsheet size={14} /> Export Excel
                        </button>
                        <button type="button" onClick={() => window.print()} className="bg-blue-600 text-white px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
                            <Printer size={14} /> Print PDF
                        </button>
                    </div>
                }
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {loading ? (
                    <div className="sl-card rounded-2xl p-10 text-center sl-text-muted">Loading intelligence & governance...</div>
                ) : (
                    <>
                        {/* Predictive Intelligence */}
                        {predictive && (
                            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="sl-card rounded-2xl p-6 space-y-3">
                                    <h2 className="text-lg font-bold flex items-center gap-2">
                                        <BrainCircuit size={19} className="text-purple-600" />
                                        Procurement & Demand Forecast
                                    </h2>
                                    <p className="text-xs sl-text-muted">
                                        Total Inventory Valuation: <strong>{formatCurrency(predictive.inventoryValuation)}</strong>
                                    </p>
                                    {predictive.procurementSuggestions?.length === 0 ? (
                                        <p className="text-sm sl-text-muted">All requested titles have healthy copy availability.</p>
                                    ) : (
                                        <div className="divide-y sl-border">
                                            {predictive.procurementSuggestions.slice(0, 5).map((s) => (
                                                <div key={s.bookId} className="py-2 flex justify-between text-xs">
                                                    <span><strong>{s.title}</strong> ({s.waitlistCount} waiting)</span>
                                                    <span className="text-blue-600 font-semibold">+{s.recommendedAdditionalCopies} copies</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="sl-card rounded-2xl p-6 space-y-3">
                                    <h2 className="text-lg font-bold">Overdue Return Risk Predictions</h2>
                                    <div className="divide-y sl-border">
                                        {predictive.overdueRiskPredictions?.slice(0, 5).map((p) => (
                                            <div key={p.borrowingId} className="py-2 flex items-center justify-between text-xs">
                                                <div>
                                                    <p className="font-semibold">{p.bookTitle}</p>
                                                    <p className="sl-text-muted">{p.userName} · Risk {p.riskScore}%</p>
                                                </div>
                                                <StatusBadge
                                                    status={p.riskLevel === "High" ? "overdue" : p.riskLevel === "Medium" ? "waiting" : "active"}
                                                    label={`${p.riskLevel} Risk`}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* Backups & Health */}
                        <section className="sl-card rounded-2xl p-6 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold flex items-center gap-2"><Database size={18} /> Database Backups & System Health</h2>
                                    {health && (
                                        <p className="text-xs sl-text-muted mt-0.5">
                                            Status: <strong className="text-emerald-600 uppercase">{health.status}</strong> · Memory: {health.memoryMB?.rss} MB · Node {health.nodeVersion}
                                        </p>
                                    )}
                                </div>
                                <button type="button" onClick={handleCreateBackup} className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                                    Create Backup Now
                                </button>
                            </div>
                            <div className="divide-y sl-border">
                                {backups.slice(0, 5).map((b) => (
                                    <div key={b._id} className="py-2 flex justify-between text-xs">
                                        <span className="font-mono">{b.filename}</span>
                                        <span className="sl-text-muted">{b.recordCount} records · {Math.round(b.sizeBytes / 1024)} KB · {formatDate(b.createdAt)}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Audit Trail */}
                        <section className="sl-card rounded-2xl p-6 space-y-3">
                            <h2 className="text-lg font-bold">Administrative Audit Trail</h2>
                            <div className="max-h-72 overflow-y-auto divide-y sl-border text-xs">
                                {auditLogs.slice(0, 20).map((log) => (
                                    <div key={log._id} className="py-2 flex flex-wrap justify-between gap-2">
                                        <span>
                                            <strong className="font-mono text-blue-600 dark:text-blue-400 mr-2">{log.action}</strong>
                                            by {log.actorEmail} ({log.actorRole})
                                        </span>
                                        <span className="sl-text-muted">{new Date(log.createdAt).toLocaleString("en-IN")}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default GovernanceCenter;
