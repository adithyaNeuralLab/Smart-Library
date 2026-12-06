import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { BOOK_CATEGORIES } from "../../constants/categories";
import { extractApiError } from "../../utils/formatters";

const Register = () => {
    const navigate = useNavigate();
    const { user, register } = useAuth();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        favoriteCategory: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (user) {
            navigate(user.role === "admin" ? "/admin" : "/student", { replace: true });
        }
    }, [user, navigate]);

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const passwordStrong =
        formData.password.length >= 8 &&
        /[A-Za-z]/.test(formData.password) &&
        /\d/.test(formData.password);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        if (!passwordStrong) {
            setError("Password must be at least 8 characters with at least one letter and one number.");
            return;
        }

        setLoading(true);
        try {
            await register(formData);
            setSuccess("Account created! Redirecting to sign in...");
            setTimeout(() => navigate("/login"), 1200);
        } catch (err) {
            setError(extractApiError(err, "Registration failed"));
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

                <h1 className="text-2xl font-bold text-center">Create Account</h1>
                <p className="text-center text-sm sl-text-muted mt-1 mb-6">
                    Join Smart Library for personalized book recommendations
                </p>

                {error && (
                    <div
                        role="alert"
                        className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl mb-4 text-sm"
                    >
                        {error}
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 px-4 py-3 rounded-xl mb-4 text-sm"
                    >
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="reg-name" className="block text-sm font-medium mb-1">
                            Full Name
                        </label>
                        <input
                            id="reg-name"
                            type="text"
                            name="name"
                            autoComplete="name"
                            value={formData.name}
                            onChange={handleChange}
                            placeholder="Aarav Sharma"
                            required
                            minLength={2}
                            className="sl-input w-full rounded-xl px-4 py-3 text-sm"
                        />
                    </div>

                    <div>
                        <label htmlFor="reg-email" className="block text-sm font-medium mb-1">
                            Email Address
                        </label>
                        <input
                            id="reg-email"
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
                        <label htmlFor="reg-password" className="block text-sm font-medium mb-1">
                            Password
                        </label>
                        <div className="relative">
                            <input
                                id="reg-password"
                                type={showPassword ? "text" : "password"}
                                name="password"
                                autoComplete="new-password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Min 8 chars, letters & numbers"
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
                        <p className={`text-xs mt-1 ${passwordStrong ? "text-emerald-600 dark:text-emerald-400" : "sl-text-muted"}`}>
                            Use at least 8 characters with both letters and numbers.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="reg-category" className="block text-sm font-medium mb-1">
                            Favorite Category
                        </label>
                        <select
                            id="reg-category"
                            name="favoriteCategory"
                            value={formData.favoriteCategory}
                            onChange={handleChange}
                            className="sl-input w-full rounded-xl px-4 py-3 text-sm"
                        >
                            <option value="">Select category (optional)</option>
                            {BOOK_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-3 rounded-xl font-semibold transition"
                    >
                        {loading ? "Creating account..." : "Create Account"}
                    </button>
                </form>

                <p className="text-center text-sm sl-text-muted mt-6">
                    Already have an account?{" "}
                    <Link to="/login" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
                        Sign In
                    </Link>
                </p>
            </div>
        </main>
    );
};

export default Register;
