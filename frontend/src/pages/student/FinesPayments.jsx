import { useEffect, useState } from "react";
import { CreditCard, Receipt, Printer } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { extractApiError, formatCurrency, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import ModalDialog from "../../components/common/ModalDialog";
import StatusBadge from "../../components/common/StatusBadge";

const FinesPayments = () => {
    const { toast } = useToast();
    const [fineData, setFineData] = useState({ totalDue: 0, unpaidBorrowings: [], transactions: [] });
    const [loading, setLoading] = useState(true);
    const [payingId, setPayingId] = useState(null);
    const [receipt, setReceipt] = useState(null);

    const loadFines = async () => {
        try {
            const data = await platformService.getMyFines();
            setFineData(data);
        } catch (err) {
            toast.error(extractApiError(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        platformService
            .getMyFines()
            .then((data) => {
                if (active) setFineData(data);
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handlePayOnline = async (borrowingId) => {
        try {
            setPayingId(borrowingId);
            const order = await platformService.createFineOrder(borrowingId);
            const verified = await platformService.verifyFinePayment({
                transactionId: order.transactionId,
                razorpayOrderId: order.orderId,
            });
            toast.success(verified.message);
            await loadFines();
        } catch (err) {
            toast.error(extractApiError(err, "Payment failed."));
        } finally {
            setPayingId(null);
        }
    };

    const handleViewReceipt = async (receiptNumber) => {
        try {
            const data = await platformService.getReceipt(receiptNumber);
            setReceipt(data);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Fines & Digital Receipts"
                subtitle="View accrued overdue fines, pay online via Razorpay/Sandbox, and download digital receipts."
                icon={CreditCard}
            />

            <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <section className="sl-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm sl-text-muted">Total Outstanding Fine</p>
                        <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-1">
                            {formatCurrency(fineData.totalDue)}
                        </p>
                    </div>
                    <span className="text-xs sl-text-muted">
                        Gateway: {fineData.razorpayConfigured ? "Razorpay Live/Test" : "Built-in Sandbox Checkout"}
                    </span>
                </section>

                <section className="sl-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold">Unpaid Overdue Fines</h2>
                    {loading ? (
                        <p className="text-sm sl-text-muted">Loading fines...</p>
                    ) : fineData.unpaidBorrowings.length === 0 ? (
                        <p className="text-sm sl-text-muted">You have zero unpaid fines. Keep up the great reading habit!</p>
                    ) : (
                        <div className="divide-y sl-border">
                            {fineData.unpaidBorrowings.map((b) => (
                                <div key={b._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="font-semibold text-sm">{b.book?.title || "Book"}</p>
                                        <p className="text-xs sl-text-muted">Due {formatDate(b.dueDate)}</p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-bold text-red-600">{formatCurrency(b.fineAmount)}</span>
                                        <button
                                            type="button"
                                            disabled={payingId === b._id}
                                            onClick={() => handlePayOnline(b._id)}
                                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold"
                                        >
                                            {payingId === b._id ? "Processing..." : "Pay Now"}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="sl-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold">Transaction History</h2>
                    {fineData.transactions.length === 0 ? (
                        <p className="text-sm sl-text-muted">No payment transactions recorded yet.</p>
                    ) : (
                        <div className="divide-y sl-border">
                            {fineData.transactions.map((tx) => (
                                <div key={tx._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                                    <div>
                                        <p className="font-mono font-semibold text-xs">{tx.receiptNumber}</p>
                                        <p className="text-xs sl-text-muted">
                                            {tx.borrowing?.book?.title || "Book Fine"} · {formatDate(tx.paidAt || tx.createdAt)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <StatusBadge status={tx.status === "paid" ? "active" : "overdue"} label={tx.status} />
                                        <span className="font-bold">{formatCurrency(tx.amount)}</span>
                                        {tx.status === "paid" && (
                                            <button
                                                type="button"
                                                onClick={() => handleViewReceipt(tx.receiptNumber)}
                                                className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold"
                                            >
                                                <Receipt size={14} /> Receipt
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>

            <ModalDialog open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Digital Payment Receipt" maxWidthClass="max-w-md">
                {receipt && (
                    <div className="space-y-3 text-sm">
                        <p className="font-mono text-xs sl-text-muted">Receipt No: {receipt.receiptNumber}</p>
                        <p><strong>Student:</strong> {receipt.user?.name} ({receipt.user?.email})</p>
                        <p><strong>Book:</strong> {receipt.borrowing?.book?.title}</p>
                        <p><strong>Amount Paid:</strong> {formatCurrency(receipt.amount)}</p>
                        <p><strong>Gateway:</strong> {receipt.gateway}</p>
                        <p><strong>Paid On:</strong> {formatDate(receipt.paidAt)}</p>
                        <button type="button" onClick={() => window.print()} className="mt-2 inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">
                            <Printer size={14} /> Print Receipt
                        </button>
                    </div>
                )}
            </ModalDialog>
        </div>
    );
};

export default FinesPayments;
