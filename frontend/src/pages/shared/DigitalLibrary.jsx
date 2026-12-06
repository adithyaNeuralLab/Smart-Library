import { useCallback, useEffect, useState } from "react";
import { FileText, Upload, Sparkles, Bookmark, MessageSquare, Download, CheckCircle2 } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { BOOK_CATEGORIES } from "../../constants/categories";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import ModalDialog from "../../components/common/ModalDialog";

const DigitalLibrary = () => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [resources, setResources] = useState([]);
    const [q, setQ] = useState("");
    const [loading, setLoading] = useState(true);

    const [uploadOpen, setUploadOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [author, setAuthor] = useState("");
    const [category, setCategory] = useState("Programming");
    const [type, setType] = useState("pdf");
    const [subjectCode, setSubjectCode] = useState("");
    const [contentText, setContentText] = useState("");
    const [file, setFile] = useState(null);
    const [allowDownload, setAllowDownload] = useState(true);
    const [uploading, setUploading] = useState(false);

    const [activeDoc, setActiveDoc] = useState(null);
    const [aiResult, setAiResult] = useState(null);
    const [aiLoading, setAiLoading] = useState(false);
    const [quizAnswers, setQuizAnswers] = useState({});

    const [bookmarkPage, setBookmarkPage] = useState(1);
    const [bookmarkNote, setBookmarkNote] = useState("");
    const [annotationText, setAnnotationText] = useState("");
    const [progressPage, setProgressPage] = useState(1);
    const [totalPages, setTotalPages] = useState(20);

    const loadResources = useCallback(async (search = "") => {
        try {
            const data = await platformService.listDigital(search ? { q: search } : {});
            setResources(Array.isArray(data) ? data : []);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load digital resources."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        platformService
            .listDigital({})
            .then((data) => {
                if (active) setResources(Array.isArray(data) ? data : []);
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const handleUpload = async (e) => {
        e.preventDefault();
        try {
            setUploading(true);
            const fd = new FormData();
            fd.append("title", title);
            fd.append("author", author || user?.name || "");
            fd.append("category", category);
            fd.append("type", type);
            fd.append("subjectCode", subjectCode);
            fd.append("contentText", contentText);
            fd.append("allowDownload", String(allowDownload));
            if (file) fd.append("file", file);

            await platformService.uploadDigital(fd);
            toast.success("Digital resource published!");
            setUploadOpen(false);
            setTitle("");
            setContentText("");
            setFile(null);
            await loadResources(q);
        } catch (err) {
            toast.error(extractApiError(err, "Upload failed."));
        } finally {
            setUploading(false);
        }
    };

    const handleSummarize = async (doc) => {
        try {
            setActiveDoc(doc);
            setAiResult(null);
            setQuizAnswers({});
            setAiLoading(true);
            const res = await platformService.summarizeResource(doc._id);
            setAiResult(res);
        } catch (err) {
            toast.error(extractApiError(err, "AI analysis failed."));
        } finally {
            setAiLoading(false);
        }
    };

    const handleSaveBookmark = async () => {
        if (!activeDoc) return;
        try {
            const res = await platformService.addBookmark(activeDoc._id, {
                page: Number(bookmarkPage) || 1,
                note: bookmarkNote,
            });
            setActiveDoc((prev) => ({ ...prev, bookmarks: res.bookmarks }));
            setBookmarkNote("");
            toast.success("Bookmark saved!");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleSaveAnnotation = async () => {
        if (!activeDoc || !annotationText.trim()) return;
        try {
            const res = await platformService.addAnnotation(activeDoc._id, {
                page: Number(bookmarkPage) || 1,
                highlight: annotationText,
                comment: "Study highlight",
            });
            setActiveDoc((prev) => ({ ...prev, annotations: res.annotations }));
            setAnnotationText("");
            toast.success("Annotation saved!");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleSaveProgress = async () => {
        if (!activeDoc) return;
        try {
            const res = await platformService.updateProgress(activeDoc._id, {
                currentPage: Number(progressPage) || 1,
                totalPages: Number(totalPages) || 20,
            });
            toast.success(`Reading progress saved: ${res.percent}%`);
            await loadResources(q);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const apiOrigin = window.location.port === "5173" ? "http://localhost:5000/api" : "/api";

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Digital Library & AI Study Hub"
                subtitle="Access authorized PDFs, research papers, VTU notes, bookmarks, and AI-generated summaries & quizzes."
                icon={FileText}
                actions={
                    <button
                        type="button"
                        onClick={() => setUploadOpen(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                    >
                        <Upload size={16} /> Upload Material
                    </button>
                }
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        loadResources(q);
                    }}
                    className="sl-card rounded-2xl p-4 flex gap-3"
                >
                    <input
                        id="digital-search"
                        name="q"
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search inside digital titles, subject codes, or full document content..."
                        className="sl-input flex-1 rounded-xl px-4 py-2.5 text-sm"
                    />
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
                    >
                        Search Content
                    </button>
                </form>

                {loading ? (
                    <div className="sl-card rounded-2xl p-10 text-center sl-text-muted">Loading digital library...</div>
                ) : resources.length === 0 ? (
                    <div className="sl-card rounded-2xl p-10 text-center sl-text-muted">
                        No digital resources match your search.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {resources.map((doc) => {
                            const myProgress = (doc.progress || []).find(
                                (p) => String(p.user) === String(user?.id)
                            );
                            return (
                                <article key={doc._id} className="sl-card rounded-2xl p-5 flex flex-col justify-between shadow-sm">
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 uppercase">
                                                {doc.type.replace("_", " ")}
                                            </span>
                                            {doc.subjectCode && (
                                                <span className="text-xs font-mono sl-text-muted">{doc.subjectCode}</span>
                                            )}
                                        </div>
                                        <h2 className="font-bold text-base">{doc.title}</h2>
                                        <p className="text-xs sl-text-muted mt-1">{doc.author} · {doc.department}</p>
                                        <p className="text-sm sl-text-muted mt-3 line-clamp-3">{doc.description}</p>

                                        {myProgress && (
                                            <div className="mt-3">
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span>Reading Progress</span>
                                                    <span className="font-semibold">{myProgress.percent}%</span>
                                                </div>
                                                <div className="w-full sl-surface-muted h-2 rounded-full overflow-hidden">
                                                    <div
                                                        className="bg-emerald-500 h-full"
                                                        style={{ width: `${myProgress.percent}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="pt-4 mt-4 border-t sl-border flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => handleSummarize(doc)}
                                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                                        >
                                            <Sparkles size={14} /> Open Reader & AI Quiz
                                        </button>
                                        {doc.filePath && doc.allowDownload && (
                                            <a
                                                href={`${apiOrigin}/digital/${doc._id}/file?download=true`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="px-3 py-2 rounded-xl border sl-border text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
                                            >
                                                <Download size={14} /> PDF
                                            </a>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* Upload Modal */}
            <ModalDialog open={uploadOpen} onClose={() => setUploadOpen(false)} title="Publish Digital Resource">
                <form onSubmit={handleUpload} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium mb-1">Title *</label>
                            <input
                                type="text"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Author</label>
                            <input
                                type="text"
                                value={author}
                                onChange={(e) => setAuthor(e.target.value)}
                                className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div>
                            <label className="block text-xs font-medium mb-1">Type</label>
                            <select value={type} onChange={(e) => setType(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm">
                                <option value="pdf">PDF</option>
                                <option value="ebook">E-Book</option>
                                <option value="research_paper">Research Paper</option>
                                <option value="journal">Journal</option>
                                <option value="notes">Notes</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Category</label>
                            <select value={category} onChange={(e) => setCategory(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm">
                                {BOOK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-medium mb-1">Subject Code</label>
                            <input
                                type="text"
                                value={subjectCode}
                                onChange={(e) => setSubjectCode(e.target.value)}
                                placeholder="e.g. BCS403"
                                className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1">Attach PDF / Text File (Max 15MB)</label>
                        <input
                            type="file"
                            accept=".pdf,.txt,.md"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium mb-1">Content / Study Notes (optional if PDF uploaded)</label>
                        <textarea
                            rows={4}
                            value={contentText}
                            onChange={(e) => setContentText(e.target.value)}
                            placeholder="Paste key chapter text or summary for AI indexing..."
                            className="sl-input w-full rounded-xl px-3 py-2 text-sm"
                        />
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} />
                        <span>Allow students to download file</span>
                    </label>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setUploadOpen(false)} className="px-4 py-2 rounded-xl border sl-border text-sm">Cancel</button>
                        <button type="submit" disabled={uploading} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-semibold">
                            {uploading ? "Uploading..." : "Publish"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* Reader, Bookmarks, Annotations & AI Summary/Quiz Modal */}
            <ModalDialog
                open={Boolean(activeDoc)}
                onClose={() => setActiveDoc(null)}
                title={activeDoc?.title || "Digital Reader"}
            >
                {activeDoc && (
                    <div className="space-y-5 text-sm">
                        <div className="sl-surface-muted rounded-xl p-4 space-y-2 max-h-48 overflow-y-auto">
                            <p className="text-xs font-bold uppercase sl-text-muted">Document Excerpt</p>
                            <p className="leading-relaxed">
                                {activeDoc.extractedText || activeDoc.description || "No text excerpt available."}
                            </p>
                        </div>

                        {/* Progress Tracker */}
                        <div className="grid grid-cols-3 gap-2 items-end">
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Current Page</label>
                                <input type="number" min={1} value={progressPage} onChange={(e) => setProgressPage(e.target.value)} className="sl-input w-full rounded-lg px-2.5 py-1.5 text-xs" />
                            </div>
                            <div>
                                <label className="block text-xs sl-text-muted mb-1">Total Pages</label>
                                <input type="number" min={1} value={totalPages} onChange={(e) => setTotalPages(e.target.value)} className="sl-input w-full rounded-lg px-2.5 py-1.5 text-xs" />
                            </div>
                            <button type="button" onClick={handleSaveProgress} className="bg-emerald-600 text-white py-1.5 px-3 rounded-lg text-xs font-semibold">
                                Update Progress
                            </button>
                        </div>

                        {/* Bookmarks & Annotations */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="border sl-border rounded-xl p-3 space-y-2">
                                <p className="font-semibold text-xs flex items-center gap-1"><Bookmark size={14} /> Bookmarks ({activeDoc.bookmarks?.length || 0})</p>
                                <div className="flex gap-1.5">
                                    <input type="number" min={1} value={bookmarkPage} onChange={(e) => setBookmarkPage(e.target.value)} className="sl-input w-14 rounded-lg px-2 py-1 text-xs" />
                                    <input type="text" value={bookmarkNote} onChange={(e) => setBookmarkNote(e.target.value)} placeholder="Bookmark note..." className="sl-input flex-1 rounded-lg px-2 py-1 text-xs" />
                                    <button type="button" onClick={handleSaveBookmark} className="bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs">Add</button>
                                </div>
                            </div>
                            <div className="border sl-border rounded-xl p-3 space-y-2">
                                <p className="font-semibold text-xs flex items-center gap-1"><MessageSquare size={14} /> Annotations ({activeDoc.annotations?.length || 0})</p>
                                <div className="flex gap-1.5">
                                    <input type="text" value={annotationText} onChange={(e) => setAnnotationText(e.target.value)} placeholder="Highlight quote..." className="sl-input flex-1 rounded-lg px-2 py-1 text-xs" />
                                    <button type="button" onClick={handleSaveAnnotation} className="bg-blue-600 text-white px-2.5 py-1 rounded-lg text-xs">Save</button>
                                </div>
                            </div>
                        </div>

                        {/* AI Summary, Concepts & Interactive Quiz */}
                        <div className="border-t sl-border pt-4 space-y-3">
                            <h2 className="font-bold flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                                <Sparkles size={16} /> AI Document Summary & Practice Quiz
                            </h2>
                            {aiLoading ? (
                                <p className="sl-text-muted text-xs">Analyzing document content...</p>
                            ) : aiResult ? (
                                <>
                                    <p className="leading-relaxed">{aiResult.summary}</p>
                                    {aiResult.concepts?.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                            {aiResult.concepts.map((c) => (
                                                <span key={c} className="text-xs px-2 py-0.5 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 font-medium">
                                                    #{c}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    {aiResult.questionBank?.length > 0 && (
                                        <div>
                                            <p className="font-semibold text-xs uppercase sl-text-muted mb-1">Question Bank</p>
                                            <ul className="list-disc pl-5 space-y-1 text-xs">
                                                {aiResult.questionBank.map((qItem) => (
                                                    <li key={qItem.id}>{qItem.question}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {aiResult.quiz?.length > 0 && (
                                        <div className="space-y-3 pt-2">
                                            <p className="font-semibold text-xs uppercase sl-text-muted">Practice Quiz</p>
                                            {aiResult.quiz.map((qz) => {
                                                const chosen = quizAnswers[qz.id];
                                                return (
                                                    <div key={qz.id} className="sl-surface-muted rounded-xl p-3 space-y-2 text-xs">
                                                        <p className="font-medium">{qz.id}. {qz.prompt}</p>
                                                        <div className="flex flex-wrap gap-2">
                                                            {qz.options.map((opt) => (
                                                                <button
                                                                    key={opt}
                                                                    type="button"
                                                                    onClick={() => setQuizAnswers((p) => ({ ...p, [qz.id]: opt }))}
                                                                    className={`px-2.5 py-1 rounded-lg border ${
                                                                        chosen === opt
                                                                            ? opt === qz.correctAnswer
                                                                                ? "bg-emerald-600 text-white border-emerald-600"
                                                                                : "bg-red-600 text-white border-red-600"
                                                                            : "sl-border sl-card"
                                                                    }`}
                                                                >
                                                                    {opt}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        {chosen && (
                                                            <p className="inline-flex items-center gap-1 font-semibold">
                                                                <CheckCircle2 size={13} />
                                                                {chosen === qz.correctAnswer ? "Correct!" : `Answer: ${qz.correctAnswer}`}
                                                            </p>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    </div>
                )}
            </ModalDialog>
        </div>
    );
};

export default DigitalLibrary;
