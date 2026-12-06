import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { extractApiError } from "../../utils/formatters";

const Login = () => {
    const navigate = useNavigate();
    const { user, login } = useAuth();

    const [formData, setFormData] = useState({ email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) {
            navigate(user.role === "admin" ? "/admin" : "/student", { replace: true });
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
            const data = await login(formData.email, formData.password);
            navigate(data.user.role === "admin" ? "/admin" : "/student");
        } catch (err) {
            setError(extractApiError(err, "Invalid email or password"));
        } finally {
            setLoading(false);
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
                    Sign in to manage books, borrowings, and recommendations
                </p>

                {error && (
                    <div
                        role="alert"
                        className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl mb-4 text-sm"
                    >
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="login-email" className="block text-sm font-medium mb-1">
                            Email Address
                        </label>
                        <input
                            id="login-email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="you@example.com"
                            required
                            className="sl-input w-full rounded-xl px-4 py-3 text-sm"
                        />
                    </div>

                    <div>
                        <label htmlFor="login-password" className="block text-sm font-medium mb-1">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                autoComplete="current-password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                required
                                className="sl-input w-full rounded-xl pl-4 pr-11 py-3 text-sm"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 sl-text-muted hover:text-blue-600"
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 rounded-xl font-semibold transition"
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                <p className="text-center text-sm sl-text-muted mt-6">
                    New to Smart Library?{" "}
                    <Link to="/register" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                        Create an account
                    </Link>
                </p>
            </div>
        </main>
    );
};

export default Login;
