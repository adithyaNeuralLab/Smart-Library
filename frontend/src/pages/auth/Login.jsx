import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { extractApiError } from "../../utils/formatters";
import ModalDialog from "../../components/common/ModalDialog";

const STAFF_ROLES = new Set(["super_admin", "librarian", "assistant_librarian", "admin"]);

const Login = () => {
    const navigate = useNavigate();
    const { user, login } = useAuth();

    const [formData, setFormData] = useState({ email: "", password: "", totpCode: "" });
    const [needs2fa, setNeeds2fa] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const [forgotOpen, setForgotOpen] = useState(false);
    const [forgotEmail, setForgotEmail] = useState("");
    const [resetToken, setResetToken] = useState("");
    const [resetNewPass, setResetNewPass] = useState("");
    const [forgotMsg, setForgotMsg] = useState("");

    useEffect(() => {
        if (user) {
            navigate(STAFF_ROLES.has(user.role) ? "/admin" : "/student", { replace: true });
        }
    }, [user, navigate]);

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const data = await login(formData.email, formData.password, formData.totpCode || undefined);
            if (data.requiresTwoFactor) {
                setNeeds2fa(true);
                return;
            }
            navigate(STAFF_ROLES.has(data.user.role) ? "/admin" : "/student");
        } catch (err) {
            setError(extractApiError(err, "Invalid email or password"));
        } finally {
            setLoading(false);
        }
    };

    const handleForgot = async (e) => {
        e.preventDefault();
        try {
            const res = await authService.forgotPassword(forgotEmail);
            setForgotMsg(res.resetToken ? `Dev Reset Token: ${res.resetToken}` : res.message);
            if (res.resetToken) setResetToken(res.resetToken);
        } catch (err) {
            setForgotMsg(extractApiError(err));
        }
    };

    const handleReset = async (e) => {
        e.preventDefault();
        try {
            const res = await authService.resetPassword({ token: resetToken, newPassword: resetNewPass });
            setForgotMsg(res.message);
        } catch (err) {
            setForgotMsg(extractApiError(err));
        }
    };

    return (
        <main className="min-h-screen flex items-center justify-center px-4 py-10">
            <div className="sl-card w-full max-w-md rounded-2xl shadow-xl p-8">
                <div className="flex justify-center mb-5">
                    <div className="bg-blue-600 text-white p-3.5 rounded-2xl shadow-md">
                        <BookOpen size={28} aria-hidden="true" />
                    </div>
                </div>

                <h1 className="text-2xl font-bold text-center">Smart Library</h1>
                <p className="text-center text-sm sl-text-muted mt-1 mb-6">
                    AI-Powered Academic Digital Library Platform
                </p>

                {error && (
                    <div role="alert" className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl mb-4 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="login-email" className="block text-sm font-medium mb-1">Email Address</label>
                        <input id="login-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required className="sl-input w-full rounded-xl px-4 py-3 text-sm" />
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label htmlFor="login-password" className="block text-sm font-medium">Password</label>
                            <button type="button" onClick={() => setForgotOpen(true)} className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                                Forgot password?
                            </button>
                        </div>
                        <div className="relative">
                            <input id="login-password" type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" value={formData.password} onChange={handleChange} placeholder="Enter your password" required className="sl-input w-full rounded-xl pl-4 pr-11 py-3 text-sm" />
                            <button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 sl-text-muted hover:text-blue-600">
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    {needs2fa && (
                        <div>
                            <label htmlFor="login-totp" className="block text-sm font-medium mb-1">2FA Authenticator Code</label>
                            <input id="login-totp" type="text" name="totpCode" maxLength={6} value={formData.totpCode} onChange={handleChange} placeholder="6-digit code" required className="sl-input w-full rounded-xl px-4 py-3 text-sm font-mono" />
                        </div>
                    )}

                    <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 rounded-xl font-semibold transition">
                        {loading ? "Signing in..." : needs2fa ? "Verify & Sign In" : "Sign In"}
                    </button>
                </form>

                <p className="text-center text-sm sl-text-muted mt-6">
                    New to Smart Library?{" "}
                    <Link to="/register" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                        Create an account
                    </Link>
                </p>
            </div>

            <ModalDialog open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password" maxWidthClass="max-w-md">
                <div className="space-y-4 text-sm">
                    {forgotMsg && <p className="p-3 rounded-xl sl-surface-muted text-xs break-all">{forgotMsg}</p>}
                    <form onSubmit={handleForgot} className="flex gap-2">
                        <input type="email" required placeholder="Your email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} className="sl-input flex-1 rounded-xl px-3 py-2" />
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-semibold">Send Token</button>
                    </form>
                    <form onSubmit={handleReset} className="space-y-2 border-t sl-border pt-3">
                        <input type="text" required placeholder="Reset token" value={resetToken} onChange={(e) => setResetToken(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2" />
                        <input type="password" required minLength={8} placeholder="New password (8+ chars)" value={resetNewPass} onChange={(e) => setResetNewPass(e.target.value)} className="sl-input w-full rounded-xl px-3 py-2" />
                        <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded-xl text-xs font-semibold">Reset Password</button>
                    </form>
                </div>
            </ModalDialog>
        </main>
    );
};

export default Login;
