import { ShieldAlert, UserCheck } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { formatDate } from "../../utils/formatters";

const UsersTable = ({ users, currentUserId, busyId, onToggleStatus }) => {
    return (
        <div
            tabIndex={0}
            role="region"
            aria-label="Registered library members"
            className="sl-table-wrapper sl-card rounded-2xl shadow-sm"
        >
            <table className="sl-table sl-table--responsive text-sm">
                <thead>
                    <tr className="border-b sl-border text-left text-xs uppercase tracking-wider sl-text-muted">
                        <th scope="col" className="px-5 py-3.5">Member</th>
                        <th scope="col" className="px-5 py-3.5">Role</th>
                        <th scope="col" className="px-5 py-3.5">Interest</th>
                        <th scope="col" className="px-5 py-3.5">Active / Overdue</th>
                        <th scope="col" className="px-5 py-3.5">Joined</th>
                        <th scope="col" className="px-5 py-3.5">Status</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y sl-border">
                    {users.map((u) => {
                        const isSelf = String(u.id) === String(currentUserId);
                        const isBusy = busyId === u.id;
                        return (
                            <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td data-label="Member" className="px-5 py-3.5">
                                    <div className="font-semibold">{u.name}</div>
                                    <div className="text-xs sl-text-muted">{u.email}</div>
                                </td>
                                <td data-label="Role" className="px-5 py-3.5 capitalize font-medium">
                                    {u.role}
                                </td>
                                <td data-label="Interest" className="px-5 py-3.5 sl-text-muted">
                                    {u.favoriteCategory || "—"}
                                </td>
                                <td data-label="Active / Overdue" className="px-5 py-3.5">
                                    <span className="font-semibold">{u.activeBorrowings}</span>
                                    <span className="sl-text-muted"> active</span>
                                    {u.overdueCount > 0 && (
                                        <span className="ml-2 text-xs font-semibold text-red-600 dark:text-red-400">
                                            ({u.overdueCount} overdue)
                                        </span>
                                    )}
                                </td>
                                <td data-label="Joined" className="px-5 py-3.5 sl-text-muted">
                                    {formatDate(u.createdAt)}
                                </td>
                                <td data-label="Status" className="px-5 py-3.5">
                                    <StatusBadge
                                        status={u.isActive ? "active" : "suspended"}
                                        label={u.isActive ? "Active" : "Suspended"}
                                    />
                                </td>
                                <td data-label="Action" className="px-5 py-3.5 text-right">
                                    {isSelf ? (
                                        <span className="text-xs sl-text-muted">Current Admin</span>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => onToggleStatus(u.id)}
                                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                                                u.isActive
                                                    ? "border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                                                    : "border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                            }`}
                                        >
                                            {u.isActive ? (
                                                <>
                                                    <ShieldAlert size={14} /> Suspend
                                                </>
                                            ) : (
                                                <>
                                                    <UserCheck size={14} /> Activate
                                                </>
                                            )}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default UsersTable;
