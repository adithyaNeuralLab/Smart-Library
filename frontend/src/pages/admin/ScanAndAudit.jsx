import { useEffect, useState } from "react";
import { QrCode, ScanLine, ClipboardCheck, ShieldAlert } from "lucide-react";

import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { bookService } from "../../services/bookService";
import { extractApiError, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";

const ScanAndAudit = () => {
    const { toast } = useToast();

    // QR/Barcode/RFID Issue-Return Station
    const [bookCode, setBookCode] = useState("");
    const [memberCode, setMemberCode] = useState("");
    const [scanAction, setScanAction] = useState("issue");
    const [scanning, setScanning] = useState(false);

    // OCR Registration Parser
    const [ocrText, setOcrText] = useState("");
    const [ocrResult, setOcrResult] = useState(null);

    // RFID/QR Inventory Audit
    const [scannedList, setScannedList] = useState("");
    const [branchName, setBranchName] = useState("Central Library");
    const [audits, setAudits] = useState([]);

    const loadAudits = async () => {
        try {
            const data = await platformService.listAudits();
            setAudits(Array.isArray(data) ? data : []);
        } catch {
            // Ignore
        }
    };

    useEffect(() => {
        let active = true;
        platformService
            .listAudits()
            .then((data) => {
                if (active) setAudits(Array.isArray(data) ? data : []);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const handleScanSubmit = async (e) => {
        e.preventDefault();
        try {
            setScanning(true);
            const res = await platformService.scanIssueOrReturn({
                bookCode,
                memberCode,
                action: scanAction,
            });
            toast.success(res.message || "Scan processed!");
            setBookCode("");
        } catch (err) {
            toast.error(extractApiError(err, "Scan failed."));
        } finally {
            setScanning(false);
        }
    };

    const handleOcrParse = async (e) => {
        e.preventDefault();
        try {
            const res = await platformService.parseOcrText(ocrText);
            setOcrResult(res.extracted);
            toast.success("Metadata extracted from OCR text!");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleQuickRegisterOcr = async () => {
        if (!ocrResult?.title) return;
        try {
            await bookService.create({
                title: ocrResult.title,
                author: ocrResult.author || "Unknown Author",
                category: "Programming",
                isbn: ocrResult.isbn,
                publisher: ocrResult.publisher,
                edition: ocrResult.edition,
                publishedYear: ocrResult.publishedYear || undefined,
                totalCopies: 1,
            });
            toast.success("Book registered directly from OCR metadata!");
            setOcrText("");
            setOcrResult(null);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleRunAudit = async (e) => {
        e.preventDefault();
        try {
            const codes = scannedList
                .split(/[\r\n,]+/)
                .map((s) => s.trim())
                .filter(Boolean);
            const res = await platformService.runAudit({
                branchName,
                method: "rfid",
                scannedCodes: codes,
                notes: "RFID/QR stock verification",
            });
            toast.success(`Audit complete: ${res.audit.totalVerified}/${res.audit.totalExpected} verified`);
            setScannedList("");
            await loadAudits();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="QR / RFID Scan Station, OCR & Stock Audit"
                subtitle="Fast issue/return scanning, OCR book registration, and automated RFID shelf verification."
                icon={QrCode}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Scan Issue/Return */}
                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2">
                            <ScanLine size={19} className="text-blue-600" />
                            QR / Barcode / RFID Issue & Return
                        </h2>
                        <form onSubmit={handleScanSubmit} className="space-y-3">
                            <div className="flex gap-2">
                                {["issue", "return"].map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => setScanAction(mode)}
                                        className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize ${
                                            scanAction === mode ? "bg-blue-600 text-white" : "sl-surface-muted sl-text-muted"
                                        }`}
                                    >
                                        {mode} Book
                                    </button>
                                ))}
                            </div>
                            <input
                                type="text"
                                required
                                value={bookCode}
                                onChange={(e) => setBookCode(e.target.value)}
                                placeholder="Scan Book QR JSON, ISBN, RFID Tag (e.g. RFID-SL-1001), or ID"
                                className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <input
                                type="text"
                                required
                                value={memberCode}
                                onChange={(e) => setMemberCode(e.target.value)}
                                placeholder="Member Email or USN (e.g. student1@smartlibrary.com)"
                                className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <button
                                type="submit"
                                disabled={scanning}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold"
                            >
                                {scanning ? "Processing Scan..." : `Complete ${scanAction.toUpperCase()}`}
                            </button>
                        </form>
                    </section>

                    {/* OCR Book Registration */}
                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2">
                            <ClipboardCheck size={19} className="text-emerald-600" />
                            OCR Cover Metadata Registration
                        </h2>
                        <form onSubmit={handleOcrParse} className="space-y-3">
                            <textarea
                                rows={4}
                                required
                                value={ocrText}
                                onChange={(e) => setOcrText(e.target.value)}
                                placeholder={"Paste OCR-scanned cover text:\nClean Code\nBy Robert C. Martin\nISBN 9780132350884\nPublisher: Prentice Hall 2008"}
                                className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                            />
                            <button
                                type="submit"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-sm font-semibold"
                            >
                                Extract Metadata
                            </button>
                        </form>
                        {ocrResult && (
                            <div className="sl-surface-muted rounded-xl p-3 text-xs space-y-1.5">
                                <p><strong>Title:</strong> {ocrResult.title}</p>
                                <p><strong>Author:</strong> {ocrResult.author}</p>
                                <p><strong>ISBN:</strong> {ocrResult.isbn || "—"} | <strong>Year:</strong> {ocrResult.publishedYear || "—"}</p>
                                <p><strong>Publisher:</strong> {ocrResult.publisher || "—"} | <strong>Edition:</strong> {ocrResult.edition || "—"}</p>
                                <button
                                    type="button"
                                    onClick={handleQuickRegisterOcr}
                                    className="mt-2 bg-blue-600 text-white px-3 py-1.5 rounded-lg font-semibold"
                                >
                                    Register Book to Catalog
                                </button>
                            </div>
                        )}
                    </section>
                </div>

                {/* RFID Inventory Audit */}
                <section className="sl-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <ShieldAlert size={19} className="text-amber-500" />
                        RFID / QR Shelf Stock Verification Audit
                    </h2>
                    <form onSubmit={handleRunAudit} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-start">
                        <input
                            type="text"
                            value={branchName}
                            onChange={(e) => setBranchName(e.target.value)}
                            placeholder="Branch (e.g. Central Library)"
                            className="sl-input rounded-xl px-3 py-2.5 text-sm"
                        />
                        <textarea
                            rows={2}
                            value={scannedList}
                            onChange={(e) => setScannedList(e.target.value)}
                            placeholder="Comma/newline-separated RFID tags or ISBNs scanned on shelf..."
                            className="md:col-span-2 sl-input rounded-xl px-3 py-2 text-sm"
                        />
                        <button
                            type="submit"
                            className="bg-amber-600 hover:bg-amber-700 text-white py-2.5 px-4 rounded-xl text-sm font-semibold"
                        >
                            Run Shelf Audit
                        </button>
                    </form>

                    {audits.length > 0 && (
                        <div className="divide-y sl-border pt-2">
                            {audits.slice(0, 5).map((a) => (
                                <div key={a._id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div>
                                        <span className="font-bold">{a.branchName}</span> ({a.method.toUpperCase()}) · {formatDate(a.createdAt)}
                                    </div>
                                    <div className="flex gap-3">
                                        <span className="text-emerald-600 font-semibold">Verified: {a.totalVerified}/{a.totalExpected}</span>
                                        <span className="text-red-600 font-semibold">Missing: {a.missingBookIds?.length || 0}</span>
                                        <span className="text-amber-600 font-semibold">Damaged/Lost: {a.damagedBookIds?.length || 0}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default ScanAndAudit;
