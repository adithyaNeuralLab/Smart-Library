import { useEffect, useState } from "react";
import {
    BookOpen,
    BarChart3,
    Library,
    PieChart,
    Heart,
    Sparkles,
    User,
    Users,
    ClipboardList,
    LogOut,
    Menu,
    X,
    Sun,
    Moon,
    Bell,
    FileText,
    GraduationCap,
    Trophy,
    CreditCard,
    CalendarDays,
    QrCode,
    Settings,
    ShieldCheck,
    ChevronDown,
    Download,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { usePreferences } from "../../context/PreferencesContext";
import { platformService } from "../../services/platformService";

const STAFF_ROLES = new Set(["super_admin", "librarian", "assistant_librarian", "admin"]);

const AppNavbar = () => {
    const { user, logout } = useAuth();
    const { resolvedTheme, toggleComfortTheme } = useTheme();
    const { language, setLanguage, canInstallPwa, triggerPwaInstall, t } = usePreferences();
    const navigate = useNavigate();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const isStaff = STAFF_ROLES.has(user?.role);
    const homeRoute = isStaff ? "/admin" : "/student";

    const primaryLinks = isStaff
        ? [
              { to: "/admin", label: t("dashboard"), icon: BarChart3, end: true },
              { to: "/admin/books", label: t("manageBooks"), icon: Library },
              { to: "/admin/borrowings", label: t("borrowings"), icon: ClipboardList },
              { to: "/admin/scan", label: t("scanAudit"), icon: QrCode },
              { to: "/admin/analytics", label: t("analytics"), icon: PieChart },
          ]
        : [
              { to: "/student", label: t("dashboard"), icon: BarChart3, end: true },
              { to: "/books", label: t("books"), icon: Library },
              { to: "/my-books", label: t("myBooks"), icon: BookOpen },
              { to: "/digital-library", label: t("digitalLibrary"), icon: FileText },
              { to: "/syllabus", label: t("vtuSyllabus"), icon: GraduationCap },
          ];

    const secondaryLinks = isStaff
        ? [
              { to: "/admin/users", label: t("members"), icon: Users },
              { to: "/admin/operations", label: t("operations"), icon: Settings },
              { to: "/admin/governance", label: t("governance"), icon: ShieldCheck },
              { to: "/digital-library", label: t("digitalLibrary"), icon: FileText },
              { to: "/syllabus", label: t("vtuSyllabus"), icon: GraduationCap },
              { to: "/community", label: t("community"), icon: CalendarDays },
          ]
        : [
              { to: "/recommendations", label: t("recommendations"), icon: Sparkles },
              { to: "/wishlist", label: t("wishlist"), icon: Heart },
              { to: "/reading-analytics", label: t("readingStats"), icon: Trophy },
              { to: "/fines", label: t("fines"), icon: CreditCard },
              { to: "/community", label: t("community"), icon: CalendarDays },
          ];

    useEffect(() => {
        if (!user) return undefined;
        let active = true;
        platformService
            .getNotifications()
            .then((res) => {
                if (active) {
                    setNotifications(res.notifications || []);
                    setUnreadCount(res.unreadCount || 0);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [user]);

    const handleMarkRead = async () => {
        try {
            await platformService.markNotificationsRead();
            setUnreadCount(0);
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        } catch {
            // Ignore
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${
            isActive
                ? "bg-blue-600/10 text-blue-600 dark:text-blue-400"
                : "sl-text-muted hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
        }`;

    return (
        <header className="sl-card border-b sl-border sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
                <Link to={homeRoute} className="flex items-center gap-2.5 shrink-0">
                    <div className="bg-blue-600 text-white p-2 rounded-xl shadow-sm">
                        <BookOpen size={20} aria-hidden="true" />
                    </div>
                    <div className="leading-tight">
                        <span className="text-base sm:text-lg font-bold tracking-tight block">
                            {t("brand")}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider sl-text-muted font-semibold">
                            {isStaff ? `${user?.role?.replace("_", " ")}` : user?.role || "Reader"}
                        </span>
                    </div>
                </Link>

                {/* Desktop Nav */}
                <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
                    {primaryLinks.map(({ to, label, icon: Icon, end }) => (
                        <NavLink key={to} to={to} end={end} className={navLinkClass}>
                            {({ isActive }) => (
                                <>
                                    <Icon size={15} aria-hidden="true" />
                                    <span aria-current={isActive ? "page" : undefined}>{label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}

                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => setMoreOpen((prev) => !prev)}
                            aria-expanded={moreOpen}
                            className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-sm font-medium sl-text-muted hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition"
                        >
                            <span>More</span>
                            <ChevronDown size={14} />
                        </button>
                        {moreOpen && (
                            <div
                                onMouseLeave={() => setMoreOpen(false)}
                                className="absolute right-0 mt-1.5 w-56 sl-card rounded-xl shadow-xl border sl-border p-1.5 z-50 space-y-0.5"
                            >
                                {secondaryLinks.map(({ to, label, icon: Icon }) => (
                                    <NavLink
                                        key={to}
                                        to={to}
                                        onClick={() => setMoreOpen(false)}
                                        className={navLinkClass}
                                    >
                                        <Icon size={15} aria-hidden="true" />
                                        <span>{label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        )}
                    </div>
                </nav>

                {/* Right Controls */}
                <div className="flex items-center gap-1.5">
                    {canInstallPwa && (
                        <button
                            type="button"
                            onClick={triggerPwaInstall}
                            title="Install App"
                            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-semibold"
                        >
                            <Download size={14} />
                            Install
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => setLanguage(language === "en" ? "kn" : "en")}
                        aria-label="Toggle language between English and Kannada"
                        className="px-2.5 py-1.5 rounded-lg sl-card border sl-border text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        {language === "en" ? "ಕನ್ನಡ" : "EN"}
                    </button>

                    {/* Notifications */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setNotifOpen((prev) => !prev);
                                if (!notifOpen && unreadCount > 0) void handleMarkRead();
                            }}
                            aria-label="Notifications"
                            className="relative p-2 rounded-lg sl-card border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        >
                            <Bell size={17} aria-hidden="true" />
                            {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                        {notifOpen && (
                            <div className="absolute right-0 mt-2 w-80 sl-card rounded-2xl shadow-xl border sl-border p-3 z-50">
                                <div className="flex items-center justify-between pb-2 border-b sl-border">
                                    <span className="text-sm font-bold">Notifications</span>
                                    <button
                                        type="button"
                                        onClick={() => setNotifOpen(false)}
                                        className="text-xs text-blue-600 font-semibold"
                                    >
                                        Close
                                    </button>
                                </div>
                                <div className="max-h-64 overflow-y-auto divide-y sl-border mt-1">
                                    {notifications.length === 0 ? (
                                        <p className="text-xs sl-text-muted py-4 text-center">
                                            You are all caught up!
                                        </p>
                                    ) : (
                                        notifications.slice(0, 8).map((n) => (
                                            <div key={n._id} className="py-2.5 text-xs">
                                                <p className="font-semibold">{n.title}</p>
                                                <p className="sl-text-muted mt-0.5">{n.message}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={toggleComfortTheme}
                        aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
                        className="p-2 rounded-lg sl-card border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        {resolvedTheme === "dark" ? (
                            <Sun size={17} aria-hidden="true" className="text-amber-400" />
                        ) : (
                            <Moon size={17} aria-hidden="true" className="text-slate-700" />
                        )}
                    </button>

                    <Link
                        to="/profile"
                        className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg sl-card border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs font-semibold"
                    >
                        <User size={15} aria-hidden="true" />
                        <span className="max-w-24 truncate">{user?.name || t("profile")}</span>
                    </Link>

                    <button
                        type="button"
                        onClick={handleLogout}
                        aria-label={t("logout")}
                        className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                    >
                        <LogOut size={15} aria-hidden="true" />
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-nav-menu"
                        aria-label="Toggle menu"
                        className="lg:hidden p-2 rounded-lg sl-card border sl-border"
                    >
                        {mobileOpen ? <X size={19} /> : <Menu size={19} />}
                    </button>
                </div>
            </div>

            {mobileOpen && (
                <nav
                    id="mobile-nav-menu"
                    aria-label="Mobile navigation"
                    className="lg:hidden border-t sl-border px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-1 sl-card max-h-[75vh] overflow-y-auto"
                >
                    {[...primaryLinks, ...secondaryLinks].map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onClick={() => setMobileOpen(false)}
                            className={navLinkClass}
                        >
                            <Icon size={16} aria-hidden="true" />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                    <NavLink
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className={navLinkClass}
                    >
                        <User size={16} aria-hidden="true" />
                        <span>{t("profile")}</span>
                    </NavLink>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                        <LogOut size={16} aria-hidden="true" />
                        <span>{t("logout")}</span>
                    </button>
                </nav>
            )}
        </header>
    );
};

export default AppNavbar;
