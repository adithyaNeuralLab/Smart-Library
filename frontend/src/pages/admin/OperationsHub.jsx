import { useEffect, useState } from "react";
import { Settings, Building2, ShoppingCart, Shield } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";

const OperationsHub = () => {
    const { toast } = useToast();

    const [branches, setBranches] = useState([]);
    const [branchName, setBranchName] = useState("");
    const [branchCode, setBranchCode] = useState("");

    const [procRequests, setProcRequests] = useState([]);
    const [totalExpenditure, setTotalExpenditure] = useState(0);
    const [roles, setRoles] = useState([]);
    const [config, setConfig] = useState(null);

    const loadAll = async () => {
        try {
            const [br, pr, rl, cfg] = await Promise.all([
                platformService.listBranches(),
                platformService.listProcurement(),
                platformService.listRoles(),
                platformService.getConfig(),
            ]);
            setBranches(br);
            setProcRequests(pr.requests || []);
            setTotalExpenditure(pr.totalExpenditure || 0);
            setRoles(rl);
            setConfig(cfg);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    useEffect(() => {
        let active = true;
        Promise.all([
            platformService.listBranches(),
            platformService.listProcurement(),
            platformService.listRoles(),
            platformService.getConfig(),
        ])
            .then(([br, pr, rl, cfg]) => {
                if (active) {
                    setBranches(br);
                    setProcRequests(pr.requests || []);
                    setTotalExpenditure(pr.totalExpenditure || 0);
                    setRoles(rl);
                    setConfig(cfg);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const handleAddBranch = async (e) => {
        e.preventDefault();
        try {
            await platformService.createBranch({ name: branchName, code: branchCode });
            toast.success("Branch created!");
            setBranchName("");
            setBranchCode("");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleProcurementAction = async (id, status) => {
        try {
            await platformService.updateProcurement(id, { status });
            toast.success(`Request marked as ${status}`);
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleSaveConfig = async (e) => {
        e.preventDefault();
        try {
            await platformService.updateConfig(config);
            toast.success("System policy configuration saved!");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Operations, Branches, Procurement & System Config"
                subtitle="Configure library policies, approve acquisitions, manage multi-branch sections, and inspect RBAC roles."
                icon={Settings}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* System Config */}
                {config && (
                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2"><Settings size={18} /> Library Policy & Fine Configuration</h2>
                        <form onSubmit={handleSaveConfig} className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Daily Fine (₹)</label>
                                <input
                                    type="number"
                                    value={config.dailyFineAmount}
                                    onChange={(e) => setConfig({ ...config, dailyFineAmount: Number(e.target.value) })}
                                    className="sl-input w-full rounded-xl px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Grace Period (Days)</label>
                                <input
                                    type="number"
                                    value={config.gracePeriodDays}
                                    onChange={(e) => setConfig({ ...config, gracePeriodDays: Number(e.target.value) })}
                                    className="sl-input w-full rounded-xl px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Max Fine Cap (₹)</label>
                                <input
                                    type="number"
                                    value={config.maxFineLimit}
                                    onChange={(e) => setConfig({ ...config, maxFineLimit: Number(e.target.value) })}
                                    className="sl-input w-full rounded-xl px-3 py-2"
                                />
                            </div>
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Student Loan Limit</label>
                                <input
                                    type="number"
                                    value={config.borrowingLimitsByRole?.student || 5}
                                    onChange={(e) =>
                                        setConfig({
                                            ...config,
                                            borrowingLimitsByRole: { ...config.borrowingLimitsByRole, student: Number(e.target.value) },
                                        })
                                    }
                                    className="sl-input w-full rounded-xl px-3 py-2"
                                />
                            </div>
                            <div className="col-span-2 md:col-span-4 flex justify-end">
                                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl font-semibold">
                                    Save Policy Settings
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* Multi-Branch & Procurement */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2"><Building2 size={18} /> Multi-Library Branches</h2>
                        <form onSubmit={handleAddBranch} className="flex gap-2">
                            <input type="text" required placeholder="Branch Name" value={branchName} onChange={(e) => setBranchName(e.target.value)} className="sl-input flex-1 rounded-xl px-3 py-2 text-sm" />
                            <input type="text" required placeholder="Code (e.g. ECE)" value={branchCode} onChange={(e) => setBranchCode(e.target.value)} className="sl-input w-28 rounded-xl px-3 py-2 text-sm" />
                            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">Add</button>
                        </form>
                        <div className="divide-y sl-border">
                            {branches.map((b) => (
                                <div key={b._id} className="py-2.5 flex justify-between text-sm">
                                    <span><strong>{b.name}</strong> <span className="text-xs sl-text-muted">({b.campus})</span></span>
                                    <span className="font-mono text-xs bg-blue-600/10 text-blue-600 px-2 py-0.5 rounded">{b.code}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingCart size={18} /> Procurement & POs</h2>
                            <span className="text-xs font-semibold sl-text-muted">Spend: ₹{totalExpenditure}</span>
                        </div>
                        <div className="divide-y sl-border">
                            {procRequests.length === 0 ? (
                                <p className="text-sm sl-text-muted">No pending procurement requests.</p>
                            ) : (
                                procRequests.slice(0, 6).map((pr) => (
                                    <div key={pr._id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                                        <div>
                                            <p className="font-semibold">{pr.title}</p>
                                            <p className="text-xs sl-text-muted">{pr.author} {pr.poNumber ? `· ${pr.poNumber}` : ""}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <StatusBadge status={pr.status === "received" ? "active" : "waiting"} label={pr.status} />
                                            {pr.status === "requested" && (
                                                <button type="button" onClick={() => handleProcurementAction(pr._id, "approved")} className="text-xs text-blue-600 font-semibold">
                                                    Approve
                                                </button>
                                            )}
                                            {pr.status === "approved" && (
                                                <button type="button" onClick={() => handleProcurementAction(pr._id, "received")} className="text-xs text-emerald-600 font-semibold">
                                                    Receive
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>
                </div>

                {/* Role & Permission Matrix */}
                <section className="sl-card rounded-2xl p-6 space-y-3">
                    <h2 className="text-lg font-bold flex items-center gap-2"><Shield size={18} /> Role & Permission Matrix</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {roles.map((r) => (
                            <div key={r.role} className="sl-surface-muted rounded-xl p-3 text-xs">
                                <p className="font-bold uppercase text-blue-600 dark:text-blue-400">{r.role.replace("_", " ")}</p>
                                <p className="sl-text-muted mt-1">{r.permissions?.join(", ")}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default OperationsHub;
