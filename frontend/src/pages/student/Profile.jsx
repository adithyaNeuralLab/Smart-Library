import { useState } from "react";
import { User, Lock, Monitor, Sun, Moon } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { authService } from "../../services/authService";
import { BOOK_CATEGORIES } from "../../constants/categories";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";

const Profile = () => {
    const { user, updateUserState } = useAuth();
    const { preference, systemDark, setThemePreference } = useTheme();
    const { toast } = useToast();

    const [name, setName] = useState(user?.name || "");
    const [favoriteCategory, setFavoriteCategory] = useState(user?.favoriteCategory || "");
    const [savingProfile, setSavingProfile] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);

    const handleProfileSave = async (e) => {
        e.preventDefault();
        try {
            setSavingProfile(true);
            const data = await authService.updateProfile({ name, favoriteCategory });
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

    const themeOptions = [
        {
            value: "system",
            label: `System (${systemDark ? "Currently dark" : "Currently light"})`,
            icon: Monitor,
        },
        { value: "light", label: "Light", icon: Sun },
        { value: "dark", label: "Dark", icon: Moon },
    ];

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Account & Preferences"
                subtitle="Manage your profile details, security credentials, and appearance."
                icon={User}
            />

            <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <section className="sl-card rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold mb-4">Profile Details</h2>
                    <form onSubmit={handleProfileSave} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Full Name</label>
                                <input
                                    type="text"
                                    required
                                    minLength={2}
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Email</label>
                                <input
                                    type="email"
                                    disabled
                                    value={user?.email || ""}
                                    className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm opacity-60 cursor-not-allowed"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-1">Favorite Book Category</label>
                            <select
                                value={favoriteCategory}
                                onChange={(e) => setFavoriteCategory(e.target.value)}
                                className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                            >
                                <option value="">None selected</option>
                                {BOOK_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <button
                            type="submit"
                            disabled={savingProfile}
                            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                        >
                            {savingProfile ? "Saving..." : "Save Changes"}
                        </button>
                    </form>
                </section>

                <section className="sl-card rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold mb-2">Appearance</h2>
                    <p className="text-sm sl-text-muted mb-4">
                        Choose how Smart Library adapts to your system color scheme.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Color theme">
                        {themeOptions.map(({ value, label, icon: Icon }) => {
                            const active = preference === value;
                            return (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={active}
                                    onClick={() => setThemePreference(value)}
                                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium transition ${
                                        active
                                            ? "border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400"
                                            : "sl-border hover:bg-slate-100 dark:hover:bg-slate-800"
                                    }`}
                                >
                                    <Icon size={17} aria-hidden="true" />
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section className="sl-card rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <Lock size={18} /> Change Password
                    </h2>
                    <form onSubmit={handlePasswordSave} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Current Password</label>
                                <input
                                    type="password"
                                    required
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">New Password</label>
                                <input
                                    type="password"
                                    required
                                    minLength={8}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="Min 8 chars, letters & numbers"
                                    className="sl-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={savingPassword}
                            className="bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                        >
                            {savingPassword ? "Updating..." : "Update Password"}
                        </button>
                    </form>
                </section>
            </main>
        </div>
    );
};

export default Profile;
