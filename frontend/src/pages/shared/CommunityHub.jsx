import { useEffect, useState } from "react";
import { CalendarDays, MessageSquareWarning, ShoppingBag, Plus } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { platformService } from "../../services/platformService";
import { extractApiError, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";

const STAFF_ROLES = new Set(["super_admin", "librarian", "assistant_librarian", "admin"]);

const CommunityHub = () => {
    const { user } = useAuth();
    const { toast } = useToast();
    const isStaff = STAFF_ROLES.has(user?.role);

    const [events, setEvents] = useState([]);
    const [grievances, setGrievances] = useState([]);
    const [requests, setRequests] = useState([]);

    const [evTitle, setEvTitle] = useState("");
    const [evDate, setEvDate] = useState("");
    const [evVenue, setEvVenue] = useState("");

    const [grSubject, setGrSubject] = useState("");
    const [grDesc, setGrDesc] = useState("");

    const [reqTitle, setReqTitle] = useState("");
    const [reqAuthor, setReqAuthor] = useState("");

    const loadAll = async () => {
        try {
            const [ev, gr, pr] = await Promise.all([
                platformService.listEvents(),
                platformService.listGrievances(),
                platformService.listProcurement(),
            ]);
            setEvents(ev);
            setGrievances(gr);
            setRequests(pr.requests || []);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    useEffect(() => {
        let active = true;
        Promise.all([
            platformService.listEvents(),
            platformService.listGrievances(),
            platformService.listProcurement(),
        ])
            .then(([ev, gr, pr]) => {
                if (active) {
                    setEvents(ev);
                    setGrievances(gr);
                    setRequests(pr.requests || []);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const handleRsvp = async (id) => {
        try {
            const res = await platformService.toggleEventRsvp(id);
            toast.success(res.message);
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleCreateEvent = async (e) => {
        e.preventDefault();
        try {
            await platformService.createEvent({ title: evTitle, eventDate: evDate, venue: evVenue });
            toast.success("Event published!");
            setEvTitle("");
            setEvDate("");
            setEvVenue("");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleSubmitGrievance = async (e) => {
        e.preventDefault();
        try {
            await platformService.submitGrievance({ subject: grSubject, description: grDesc });
            toast.success("Feedback submitted!");
            setGrSubject("");
            setGrDesc("");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleResolve = async (id) => {
        try {
            await platformService.resolveGrievance(id, {
                status: "resolved",
                adminResponse: "Resolved by library staff.",
            });
            toast.success("Marked as resolved!");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleBookRequest = async (e) => {
        e.preventDefault();
        try {
            await platformService.createProcurement({ title: reqTitle, author: reqAuthor });
            toast.success("Book acquisition recommendation submitted!");
            setReqTitle("");
            setReqAuthor("");
            await loadAll();
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Events, Book Requests & Helpdesk"
                subtitle="Register for library workshops, suggest new books to buy, or report issues."
                icon={CalendarDays}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
                {/* Events */}
                <section className="space-y-4">
                    <h2 className="text-xl font-bold flex items-center gap-2"><CalendarDays size={20} /> Library Events & Clubs</h2>
                    {isStaff && (
                        <form onSubmit={handleCreateEvent} className="sl-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <input type="text" required placeholder="Event title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} className="sl-input rounded-xl px-3 py-2 text-sm" />
                            <input type="date" required value={evDate} onChange={(e) => setEvDate(e.target.value)} className="sl-input rounded-xl px-3 py-2 text-sm" />
                            <input type="text" placeholder="Venue" value={evVenue} onChange={(e) => setEvVenue(e.target.value)} className="sl-input rounded-xl px-3 py-2 text-sm" />
                            <button type="submit" className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-semibold inline-flex items-center justify-center gap-1">
                                <Plus size={15} /> Create Event
                            </button>
                        </form>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {events.map((ev) => {
                            const registered = (ev.attendees || []).some((id) => String(id) === String(user?.id));
                            return (
                                <div key={ev._id} className="sl-card rounded-2xl p-5 flex flex-col justify-between">
                                    <div>
                                        <span className="text-xs uppercase font-bold text-blue-600">{ev.type.replace("_", " ")}</span>
                                        <h3 className="font-bold text-base mt-1">{ev.title}</h3>
                                        <p className="text-xs sl-text-muted mt-1">{formatDate(ev.eventDate)} · {ev.venue}</p>
                                        <p className="text-sm sl-text-muted mt-2">{ev.description}</p>
                                    </div>
                                    <div className="mt-4 flex items-center justify-between">
                                        <span className="text-xs sl-text-muted">{ev.attendees?.length || 0} / {ev.capacity} registered</span>
                                        <button
                                            type="button"
                                            onClick={() => handleRsvp(ev._id)}
                                            className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
                                                registered ? "border sl-border" : "bg-blue-600 text-white"
                                            }`}
                                        >
                                            {registered ? "Cancel RSVP" : "Register"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Book Acquisition Suggestion & Grievances */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2"><ShoppingBag size={18} /> Suggest New Books to Purchase</h2>
                        <form onSubmit={handleBookRequest} className="space-y-3">
                            <input type="text" required placeholder="Book Title" value={reqTitle} onChange={(e) => setReqTitle(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            <input type="text" required placeholder="Author" value={reqAuthor} onChange={(e) => setReqAuthor(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">
                                Submit Purchase Suggestion
                            </button>
                        </form>
                        <div className="divide-y sl-border">
                            {requests.slice(0, 5).map((r) => (
                                <div key={r._id} className="py-2.5 flex items-center justify-between text-sm">
                                    <div>
                                        <p className="font-semibold">{r.title}</p>
                                        <p className="text-xs sl-text-muted">{r.author}</p>
                                    </div>
                                    <StatusBadge status={r.status === "received" ? "active" : "waiting"} label={r.status} />
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="sl-card rounded-2xl p-6 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2"><MessageSquareWarning size={18} /> Feedback & Grievances</h2>
                        <form onSubmit={handleSubmitGrievance} className="space-y-3">
                            <input type="text" required placeholder="Issue or Feedback Subject" value={grSubject} onChange={(e) => setGrSubject(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            <textarea rows={2} required placeholder="Describe your feedback or issue..." value={grDesc} onChange={(e) => setGrDesc(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            <button type="submit" className="bg-slate-800 dark:bg-slate-700 text-white px-4 py-2 rounded-xl text-sm font-semibold">
                                Submit Ticket
                            </button>
                        </form>
                        <div className="divide-y sl-border">
                            {grievances.slice(0, 5).map((g) => (
                                <div key={g._id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                                    <div>
                                        <p className="font-semibold">{g.subject}</p>
                                        <p className="text-xs sl-text-muted">{g.adminResponse || g.description}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <StatusBadge status={g.status === "resolved" ? "active" : "overdue"} label={g.status} />
                                        {isStaff && g.status !== "resolved" && (
                                            <button type="button" onClick={() => handleResolve(g._id)} className="text-xs text-blue-600 font-semibold">
                                                Resolve
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
};

export default CommunityHub;
