import { RotateCcw, CheckCircle } from "lucide-react";
import StatusBadge from "../common/StatusBadge";
import { formatCurrency, formatDate } from "../../utils/formatters";

const BorrowingsTable = ({ borrowings, busyId, onAdminReturn, onWaiveFine }) => {
    return (
        <div
            tabIndex={0}
            role="region"
            aria-label="Library borrowings"
            className="sl-table-wrapper sl-card rounded-2xl shadow-sm"
        >
            <table className="sl-table sl-table--responsive text-sm">
                <thead>
                    <tr className="border-b sl-border text-left text-xs uppercase tracking-wider sl-text-muted">
                        <th scope="col" className="px-5 py-3.5">Student</th>
                        <th scope="col" className="px-5 py-3.5">Book</th>
                        <th scope="col" className="px-5 py-3.5">Issued</th>
                        <th scope="col" className="px-5 py-3.5">Due Date</th>
                        <th scope="col" className="px-5 py-3.5">Status</th>
                        <th scope="col" className="px-5 py-3.5">Fine</th>
                        <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y sl-border">
                    {borrowings.map((item) => {
                        const isReturned = item.status === "returned";
                        const hasFine = item.fineAmount > 0 && !item.finePaid;
                        const isBusy = busyId === item._id;

                        return (
                            <tr key={item._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td data-label="Student" className="px-5 py-3.5">
                                    <div className="font-semibold">{item.user?.name || "Unknown"}</div>
                                    <div className="text-xs sl-text-muted">{item.user?.email}</div>
                                </td>
                                <td data-label="Book" className="px-5 py-3.5">
                                    <div className="font-medium">{item.book?.title || "Deleted Book"}</div>
                                    <div className="text-xs sl-text-muted">{item.book?.category}</div>
                                </td>
                                <td data-label="Issued" className="px-5 py-3.5 sl-text-muted">
                                    {formatDate(item.issueDate)}
                                </td>
                                <td data-label="Due Date" className="px-5 py-3.5 sl-text-muted">
                                    {formatDate(item.dueDate)}
                                </td>
                                <td data-label="Status" className="px-5 py-3.5">
                                    <StatusBadge status={item.status} />
                                </td>
                                <td data-label="Fine" className="px-5 py-3.5">
                                    {hasFine ? (
                                        <span className="font-semibold text-red-600 dark:text-red-400">
                                            {formatCurrency(item.fineAmount)}
                                        </span>
                                    ) : (
                                        <span className="sl-text-muted">₹0</span>
                                    )}
                                </td>
                                <td data-label="Actions" className="px-5 py-3.5 text-right">
                                    <div className="inline-flex items-center gap-2">
                                        {!isReturned && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => onAdminReturn(item._id)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-semibold transition"
                                            >
                                                <RotateCcw size={13} />
                                                Mark Returned
                                            </button>
                                        )}
                                        {hasFine && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => onWaiveFine(item._id)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border sl-border hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold transition"
                                            >
                                                <CheckCircle size={13} />
                                                Clear Fine
                                            </button>
                                        )}
                                        {isReturned && !hasFine && (
                                            <span className="text-xs sl-text-muted">Completed</span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

export default BorrowingsTable;
