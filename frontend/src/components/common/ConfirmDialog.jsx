import ModalDialog from "./ModalDialog";

const ConfirmDialog = ({
    open,
    title = "Confirm Action",
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    danger = false,
    loading = false,
    onConfirm,
    onCancel,
}) => {
    return (
        <ModalDialog open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
            <p className="text-sm sl-text-muted leading-relaxed">{message}</p>
            <div className="flex justify-end gap-3 mt-6">
                <button
                    type="button"
                    autoFocus
                    onClick={onCancel}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg border sl-border text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                    {cancelLabel}
                </button>
                <button
                    type="button"
                    onClick={onConfirm}
                    disabled={loading}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition ${
                        danger
                            ? "bg-red-600 hover:bg-red-700 disabled:bg-red-400"
                            : "bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400"
                    }`}
                >
                    {loading ? "Processing..." : confirmLabel}
                </button>
            </div>
        </ModalDialog>
    );
};

export default ConfirmDialog;
