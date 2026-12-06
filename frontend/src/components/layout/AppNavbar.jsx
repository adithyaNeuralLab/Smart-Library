import { useState } from "react";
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
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const STUDENT_LINKS = [
    { to: "/student", label: "Dashboard", icon: BarChart3, end: true },
    { to: "/books", label: "Browse Books", icon: Library },
    { to: "/my-books", label: "My Books", icon: BookOpen },
    { to: "/wishlist", label: "Wishlist", icon: Heart },
    { to: "/recommendations", label: "For You", icon: Sparkles },
];

const ADMIN_LINKS = [
    { to: "/admin", label: "Dashboard", icon: BarChart3, end: true },
    { to: "/admin/books", label: "Books", icon: Library },
    { to: "/admin/borrowings", label: "Borrowings", icon: ClipboardList },
    { to: "/admin/users", label: "Members", icon: Users },
    { to: "/admin/analytics", label: "Analytics", icon: PieChart },
];

const AppNavbar = () => {
    const { user, logout } = useAuth();
    const { resolvedTheme, toggleComfortTheme } = useTheme();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const isAdmin = user?.role === "admin";
    const links = isAdmin ? ADMIN_LINKS : STUDENT_LINKS;
    const homeRoute = isAdmin ? "/admin" : "/student";

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const navLinkClass = ({ isActive }) =>
        `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
            isActive
                ? "bg-blue-600/10 text-blue-600 dark:text-blue-400"
                : "sl-text-muted hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800/70"
        }`;

    return (
        <header className="sl-card border-b sl-border sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
                <Link to={homeRoute} className="flex items-center gap-2.5 shrink-0">
                    <div className="bg-blue-600 text-white p-2 rounded-xl shadow-sm">
                        <BookOpen size={20} aria-hidden="true" />
                    </div>
                    <div className="leading-tight">
                        <span className="text-lg font-bold tracking-tight block">
                            Smart Library
                        </span>
                        <span className="text-[11px] uppercase tracking-wider sl-text-muted font-semibold">
                            {isAdmin ? "Admin Console" : "Reader Portal"}
                        </span>
                    </div>
                </Link>

                {/* Desktop Nav */}
                <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
                    {links.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={navLinkClass}
                        >
                            {({ isActive }) => (
                                <>
                                    <Icon size={16} aria-hidden="true" />
                                    <span aria-current={isActive ? "page" : undefined}>{label}</span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Right Actions */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={toggleComfortTheme}
                        aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
                        title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
                        className="p-2 rounded-lg sl-card border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    >
                        {resolvedTheme === "dark" ? (
                            <Sun size={18} aria-hidden="true" className="text-amber-400" />
                        ) : (
                            <Moon size={18} aria-hidden="true" className="text-slate-700" />
                        )}
                    </button>

                    <Link
                        to="/profile"
                        className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border sl-border hover:bg-slate-100 dark:hover:bg-slate-800 transition text-sm font-medium"
                    >
                        <User size={16} aria-hidden="true" />
                        <span className="max-w-32 truncate">{user?.name || "Profile"}</span>
                    </Link>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                    >
                        <LogOut size={16} aria-hidden="true" />
                        Logout
                    </button>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-nav-menu"
                        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
                        className="md:hidden p-2 rounded-lg border sl-border"
                    >
                        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileOpen && (
                <nav
                    id="mobile-nav-menu"
                    aria-label="Mobile navigation"
                    className="md:hidden border-t sl-border px-4 py-3 space-y-1 sl-card"
                >
                    {links.map(({ to, label, icon: Icon, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onClick={() => setMobileOpen(false)}
                            className={navLinkClass}
                        >
                            <Icon size={17} aria-hidden="true" />
                            <span>{label}</span>
                        </NavLink>
                    ))}
                    <NavLink
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className={navLinkClass}
                    >
                        <User size={17} aria-hidden="true" />
                        <span>Profile ({user?.name})</span>
                    </NavLink>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                        <LogOut size={17} aria-hidden="true" />
                        Logout
                    </button>
                </nav>
            )}
        </header>
    );
};

export default AppNavbar;
