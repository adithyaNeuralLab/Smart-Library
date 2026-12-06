import { useEffect, useState } from "react";
import { User, Lock, Monitor, Sun, Moon, ShieldCheck, Laptop, Accessibility, Globe } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { usePreferences } from "../../context/PreferencesContext";
import { useToast } from "../../context/ToastContext";
import { authService } from "../../services/authService";
import { BOOK_CATEGORIES } from "../../constants/categories";
import { extractApiError, formatDate } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";

const Profile = () => {
    const { user, updateUserState } = useAuth();
    const { preference, systemDark, setThemePreference } = useTheme();
    const { language, setLanguage, fontScale, setFontScale, contrast, setContrast } = usePreferences();
    const { toast } = useToast();

    const [name, setName] = useState(user?.name || "");
    const [favoriteCategory, setFavoriteCategory] = useState(user?.favoriteCategory || "");
    const [department, setDepartment] = useState(user?.department || "CSE");
    const [semester, setSemester] = useState(user?.semester || 1);
    const [usn, setUsn] = useState(user?.usn || "");
    const [monthlyGoal, setMonthlyGoal] = useState(user?.monthlyGoal || 4);
    const [savingProfile, setSavingProfile] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);

    const [twoFaSetup, setTwoFaSetup] = useState(null);
    const [totpCode, setTotpCode] = useState("");
    const [sessions, setSessions] = useState([]);
    const [loginHistory, setLoginHistory] = useState([]);

    useEffect(() => {
        let active = true;
        Promise.all([authService.getProfile(), authService.getSessions()])
            .then(([prof, sess]) => {
                if (active) {
                    setLoginHistory(prof.loginHistory || []);
                    setSessions(Array.isArray(sess) ? sess : []);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    const handleProfileSave = async (e) => {
        e.preventDefault();
        try {
            setSavingProfile(true);
            const data = await authService.updateProfile({
                name,
                favoriteCategory,
                department,
                semester: Number(semester),
                usn,
                monthlyGoal: Number(monthlyGoal),
                preferredLanguage: language,
            });
            updateUserState(data.user);
            toast.success("Profile updated!");
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update profile."));
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSave = async (e) => {
        e.preventDefault();
        try {
            setSavingPassword(true);
            await authService.changePassword({ currentPassword, newPassword });
            setCurrentPassword("");
            setNewPassword("");
            toast.success("Password updated successfully!");
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update password."));
        } finally {
            setSavingPassword(false);
        }
    };

    const handleInit2fa = async () => {
        try {
            const res = await authService.setup2fa();
            setTwoFaSetup(res);
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleEnable2fa = async (e) => {
        e.preventDefault();
        try {
            await authService.enable2fa(totpCode);
            updateUserState({ twoFactorEnabled: true });
            setTwoFaSetup(null);
            setTotpCode("");
            toast.success("Two-factor authentication enabled!");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleDisable2fa = async () => {
        try {
            await authService.disable2fa();
            updateUserState({ twoFactorEnabled: false });
            toast.info("Two-factor authentication disabled.");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const handleRevokeSession = async (id) => {
        try {
            await authService.revokeSession(id);
            setSessions((prev) => prev.filter((s) => s._id !== id));
            toast.success("Session revoked.");
        } catch (err) {
            toast.error(extractApiError(err));
        }
    };

    const themeOptions = [
        { value: "system", label: `System (${systemDark ? "Currently dark" : "Currently light"})`, icon: Monitor },
        { value: "light", label: "Light", icon: Sun },
        { value: "dark", label: "Dark", icon: Moon },
    ];

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Account, Security & Accessibility"
                subtitle="Manage your profile, 2FA security, active sessions, language, and reading accessibility."
                icon={User}
            />

            <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <section className="sl-card rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold mb-4">Profile & Academic Details</h2>
                    <form onSubmit={handleProfileSave} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Full Name</label>
                                <input type="text" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Email</label>
                                <input type="email" disabled value={user?.email || ""} className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm opacity-60 cursor-not-allowed" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                            <div>
                                <label className="block text-xs font-medium mb-1">Department</label>
                                <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">Semester</label>
                                <input type="number" min={1} max={8} value={semester} onChange={(e) => setSemester(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">USN / ID</label>
                                <input type="text" value={usn} onChange={(e) => setUsn(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">Monthly Reading Goal</label>
                                <input type="number" min={1} max={50} value={monthlyGoal} onChange={(e) => setMonthlyGoal(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2 text-sm" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Favorite Book Category</label>
                            <select value={favoriteCategory} onChange={(e) => setFavoriteCategory(e.target.value)} className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm">
                                <option value="">None selected</option>
                                {BOOK_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                        <button type="submit" disabled={savingProfile} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
                            {savingProfile ? "Saving..." : "Save Changes"}
                        </button>
                    </form>
                </section>

                {/* Appearance, Accessibility & Multilingual */}
                <section className="sl-card rounded-2xl p-6 shadow-sm space-y-5">
                    <h2 className="text-lg font-bold flex items-center gap-2"><Accessibility size={18} /> Accessibility, Theme & Language</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Color theme">
                        {themeOptions.map(({ value, label, icon: Icon }) => (
                            <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={preference === value}
                                onClick={() => setThemePreference(value)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium ${
                                    preference === value ? "border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400" : "sl-border"
                                }`}
                            >
                                <Icon size={16} /> <span>{label}</span>
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                            <label className="block text-xs sl-text-muted mb-1">Font Size</label>
                            <select value={fontScale} onChange={(e) => setFontScale(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2">
                                <option value="normal">Normal (16px)</option>
                                <option value="lg">Large (18px)</option>
                                <option value="xl">Extra Large (20px)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs sl-text-muted mb-1">Contrast Mode</label>
                            <select value={contrast} onChange={(e) => setContrast(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2">
                                <option value="normal">Standard Contrast</option>
                                <option value="high">High Contrast (WCAG AAA)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs sl-text-muted mb-1 flex items-center gap-1"><Globe size={12} /> Language</label>
                            <select value={language} onChange={(e) => setLanguage(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2">
                                <option value="en">English</option>
                                <option value="kn">ಕನ್ನಡ (Kannada)</option>
                            </select>
                        </div>
                    </div>
                </section>

                {/* Two-Factor Authentication */}
                <section className="sl-card rounded-2xl p-6 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold flex items-center gap-2"><ShieldCheck size={18} /> Two-Factor Authentication (TOTP)</h2>
                            <p className="text-xs sl-text-muted">Protect your account with an authenticator app code at sign-in.</p>
                        </div>
                        {user?.twoFactorEnabled ? (
                            <button type="button" onClick={handleDisable2fa} className="px-4 py-2 rounded-xl border border-red-300 text-red-600 text-xs font-semibold">
                                Disable 2FA
                            </button>
                        ) : (
                            <button type="button" onClick={handleInit2fa} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
                                Setup 2FA
                            </button>
                        )}
                    </div>

                    {twoFaSetup && (
                        <form onSubmit={handleEnable2fa} className="sl-surface-muted rounded-xl p-4 space-y-3 text-xs">
                            <p>Add this secret key to your authenticator app: <strong className="font-mono select-all">{twoFaSetup.secret}</strong></p>
                            <div className="flex gap-2">
                                <input type="text" required maxLength={6} value={totpCode} onChange={(e) => setTotpCode(e.target.value)} placeholder="Enter 6-digit code" className="sl-input rounded-lg px-3 py-2 text-sm" />
                                <button type="submit" className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-semibold">Verify & Enable</button>
                            </div>
                        </form>
                    )}
                </section>

                {/* Change Password */}
                <section className="sl-card rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2"><Lock size={18} /> Change Password</h2>
                    <form onSubmit={handlePasswordSave} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current Password" className="sl-input rounded-xl px-3.5 py-2.5 text-sm" />
                            <input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (8+ chars)" className="sl-input rounded-xl px-3.5 py-2.5 text-sm" />
                        </div>
                        <button type="submit" disabled={savingPassword} className="bg-slate-800 dark:bg-slate-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold">
                            {savingPassword ? "Updating..." : "Update Password"}
                        </button>
                    </form>
                </section>

                {/* Active Sessions & Login History */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <section className="sl-card rounded-2xl p-6 space-y-3">
                        <h2 className="text-base font-bold flex items-center gap-2"><Laptop size={17} /> Active Devices</h2>
                        {sessions.length === 0 ? (
                            <p className="text-xs sl-text-muted">No active refresh sessions.</p>
                        ) : (
                            <div className="divide-y sl-border text-xs">
                                {sessions.map((s) => (
                                    <div key={s._id} className="py-2 flex items-center justify-between gap-2">
                                        <span className="truncate">{s.userAgent}</span>
                                        <button type="button" onClick={() => handleRevokeSession(s._id)} className="text-red-500 font-semibold shrink-0">
                                            Revoke
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="sl-card rounded-2xl p-6 space-y-3">
                        <h2 className="text-base font-bold">Recent Login History</h2>
                        <div className="divide-y sl-border text-xs max-h-48 overflow-y-auto">
                            {loginHistory.slice(0, 6).map((h, i) => (
                                <div key={i} className="py-2 flex justify-between gap-2">
                                    <span className="truncate">{h.ip || "local"} {h.suspicious ? "⚠️ New device" : ""}</span>
                                    <span className="sl-text-muted shrink-0">{formatDate(h.timestamp)}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </main>
        </div>
    );
};

export default Profile;
