import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Accessible native modal dialog wrapper using showModal().
 */
const ModalDialog = ({ open, onClose, title, children, maxWidthClass = "max-w-2xl" }) => {
    const dialogRef = useRef(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const handleClose = () => {
            dialog.returnValue = "";
            onClose?.();
        };

        // Light-dismiss fallback when closedby="any" is unsupported
        let pressedOutside = false;
        const isOutside = (e) => {
            const r = dialog.getBoundingClientRect();
            return (
                e.clientX < r.left ||
                e.clientX > r.right ||
                e.clientY < r.top ||
                e.clientY > r.bottom
            );
        };

        const handlePointerDown = (e) => {
            pressedOutside = isOutside(e);
        };
        const handlePointerUp = (e) => {
            if (pressedOutside && isOutside(e)) {
                dialog.close();
            }
        };

        dialog.addEventListener("close", handleClose);
        if (!("closedBy" in HTMLDialogElement.prototype)) {
            dialog.addEventListener("pointerdown", handlePointerDown);
            dialog.addEventListener("pointerup", handlePointerUp);
        }

        return () => {
            dialog.removeEventListener("close", handleClose);
            dialog.removeEventListener("pointerdown", handlePointerDown);
            dialog.removeEventListener("pointerup", handlePointerUp);
        };
    }, [onClose]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            closedby="any"
            className={`rounded-2xl shadow-2xl ${maxWidthClass}`}
        >
            <div className="flex items-center justify-between px-6 py-4 border-b sl-border sticky top-0 sl-card z-10">
                <h1 id={titleId} className="text-lg font-bold">
                    {title}
                </h1>
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition"
                >
                    <X size={20} aria-hidden="true" />
                </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
        </dialog>
    );
};

export default ModalDialog;
