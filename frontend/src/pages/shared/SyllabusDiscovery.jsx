import { useEffect, useState } from "react";
import { GraduationCap, BookOpen, Plus } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { borrowingService } from "../../services/borrowingService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import ModalDialog from "../../components/common/ModalDialog";

const SyllabusDiscovery = () => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [department, setDepartment] = useState("All");
    const [semester, setSemester] = useState("");
    const [syllabusList, setSyllabusList] = useState([]);
    const [collections, setCollections] = useState([]);
    const [loading, setLoading] = useState(true);

    const [colOpen, setColOpen] = useState(false);
    const [colTitle, setColTitle] = useState("");
    const [colCode, setColCode] = useState("");
    const [colDesc, setColDesc] = useState("");

    const canPublishCollection = ["faculty", "librarian", "admin", "super_admin"].includes(user?.role);

    const loadData = async (dept = department, sem = semester) => {
        try {
            const [syl, cols] = await Promise.all([
                platformService.listVtuSyllabus({
                    department: dept !== "All" ? dept : undefined,
                    semester: sem || undefined,
                }),
                platformService.listCollections(dept !== "All" ? dept : undefined),
            ]);
            setSyllabusList(syl);
            setCollections(cols);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load syllabus."));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        Promise.all([platformService.listVtuSyllabus({}), platformService.listCollections()])
            .then(([syl, cols]) => {
                if (active) {
                    setSyllabusList(syl);
                    setCollections(cols);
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

    const handleBorrow = async (bookId) => {
        try {
            await borrowingService.borrow(bookId);
            toast.success("Textbook borrowed!");
            await loadData();
        } catch (err) {
            toast.error(extractApiError(err, "Failed to borrow book."));
        }
    };

    const handleCreateCollection = async (e) => {
        e.preventDefault();
        try {
            await platformService.createCollection({
                title: colTitle,
                courseCode: colCode,
                description: colDesc,
                department: user?.department || "CSE",
                semester: Number(semester) || 5,
            });
            toast.success("Course reading collection published!");
            setColOpen(false);
            setColTitle("");
            setColCode("");
            setColDesc("");
            await loadData();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="VTU Syllabus & Faculty Collections"
                subtitle="Discover VTU scheme subjects, module topics, and mapped textbooks by semester."
                icon={GraduationCap}
                actions={
                    canPublishCollection && (
                        <button
                            type="button"
                            onClick={() => setColOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
                        >
                            <Plus size={16} /> New Course Collection
                        </button>
                    )
                }
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                <div className="sl-card rounded-2xl p-4 flex flex-wrap gap-3 items-center">
                    <select
                        value={department}
                        onChange={(e) => {
                            setDepartment(e.target.value);
                            loadData(e.target.value, semester);
                        }}
                        aria-label="Filter by department"
                        className="sl-input rounded-xl px-3.5 py-2 text-sm"
                    >
                        <option value="All">All Departments</option>
                        <option value="CSE">CSE</option>
                        <option value="AIML">AIML</option>
                        <option value="ISE">ISE</option>
                        <option value="ECE">ECE</option>
                    </select>

                    <select
                        value={semester}
                        onChange={(e) => {
                            setSemester(e.target.value);
                            loadData(department, e.target.value);
                        }}
                        aria-label="Filter by semester"
                        className="sl-input rounded-xl px-3.5 py-2 text-sm"
                    >
                        <option value="">All Semesters</option>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                            <option key={s} value={s}>Semester {s}</option>
                        ))}
                    </select>
                </div>

                {loading ? (
                    <div className="sl-card rounded-2xl p-10 text-center sl-text-muted">Loading VTU syllabus...</div>
                ) : (
                    <section className="space-y-4">
                        <h2 className="text-xl font-bold">VTU Subject Mappings</h2>
                        {syllabusList.map((item) => (
                            <div key={item._id} className="sl-card rounded-2xl p-6 space-y-4 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 mr-2">
                                            {item.subjectCode}
                                        </span>
                                        <span className="text-lg font-bold">{item.subjectName}</span>
                                    </div>
                                    <span className="text-xs sl-text-muted font-medium">
                                        {item.scheme} · {item.department} · Semester {item.semester}
                                    </span>
                                </div>

                                {item.modules?.length > 0 && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {item.modules.map((mod) => (
                                            <div key={mod.number} className="sl-surface-muted rounded-xl p-3 text-xs">
                                                <p className="font-semibold">Module {mod.number}: {mod.title}</p>
                                                <p className="sl-text-muted mt-1">{mod.topics?.join(" · ")}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div>
                                    <p className="text-xs font-bold uppercase sl-text-muted mb-2">Mapped Library Textbooks</p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {item.recommendedBooks?.map((book) => (
                                            <div key={book._id} className="border sl-border rounded-xl p-3 flex items-center justify-between gap-3">
                                                <div>
                                                    <p className="font-semibold text-sm flex items-center gap-1.5">
                                                        <BookOpen size={14} className="text-blue-500" />
                                                        {book.title}
                                                    </p>
                                                    <p className="text-xs sl-text-muted">{book.author} · {book.availableCopies} avail</p>
                                                </div>
                                                {book.availableCopies > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleBorrow(book._id)}
                                                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                                                    >
                                                        Borrow
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </section>
                )}

                {collections.length > 0 && (
                    <section className="space-y-4">
                        <h2 className="text-xl font-bold">Faculty Course Collections</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {collections.map((c) => (
                                <div key={c._id} className="sl-card rounded-2xl p-5">
                                    <span className="text-xs font-mono font-bold text-blue-600">{c.courseCode}</span>
                                    <h3 className="font-bold text-base mt-1">{c.title}</h3>
                                    <p className="text-xs sl-text-muted">Curated by {c.faculty?.name} ({c.department})</p>
                                    {c.description && <p className="text-sm mt-2 sl-text-muted">{c.description}</p>}
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>

            <ModalDialog open={colOpen} onClose={() => setColOpen(false)} title="Create Faculty Reading Collection" maxWidthClass="max-w-md">
                <form onSubmit={handleCreateCollection} className="space-y-3">
                    <input type="text" required placeholder="Collection Title" value={colTitle} onChange={(e) => setColTitle(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                    <input type="text" required placeholder="Course Code (e.g. BCS502)" value={colCode} onChange={(e) => setColCode(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                    <textarea rows={3} placeholder="Reading list notes for students..." value={colDesc} onChange={(e) => setColDesc(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setColOpen(false)} className="px-4 py-2 rounded-xl border sl-border text-sm">Cancel</button>
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">Publish</button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
};

export default SyllabusDiscovery;
