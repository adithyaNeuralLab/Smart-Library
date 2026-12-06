import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import ModalDialog from "../common/ModalDialog";
import { platformService } from "../../services/platformService";

const BookQrModal = ({ book, open, onClose }) => {
    const [qrInfo, setQrInfo] = useState(null);

    useEffect(() => {
        if (!open || !book?._id) return undefined;
        let active = true;
        platformService
            .getBookQr(book._id)
            .then((data) => {
                if (active) setQrInfo(data);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [open, book]);

    return (
        <ModalDialog open={open} onClose={onClose} title="Book QR & RFID Label" maxWidthClass="max-w-sm">
            {qrInfo ? (
                <div className="text-center space-y-3">
                    <img
                        src={qrInfo.qrDataUrl}
                        alt={`QR code for ${qrInfo.title}`}
                        className="mx-auto rounded-xl border sl-border p-2 bg-white"
                    />
                    <p className="font-bold text-sm">{qrInfo.title}</p>
                    <p className="text-xs sl-text-muted font-mono">ID: {qrInfo.scanCode}</p>
                    {qrInfo.isbn && <p className="text-xs sl-text-muted font-mono">ISBN: {qrInfo.isbn}</p>}
                    {qrInfo.rfidTag && <p className="text-xs sl-text-muted font-mono">RFID: {qrInfo.rfidTag}</p>}
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="mt-2 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-semibold"
                    >
                        <Printer size={15} /> Print Label
                    </button>
                </div>
            ) : (
                <p className="text-sm sl-text-muted text-center py-6">Generating QR label...</p>
            )}
        </ModalDialog>
    );
};

export default BookQrModal;
