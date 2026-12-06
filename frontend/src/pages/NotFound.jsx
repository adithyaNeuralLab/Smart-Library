import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";

const NotFound = () => {
    return (
        <main className="min-h-screen flex items-center justify-center px-4">
            <div className="sl-card rounded-2xl p-10 text-center max-w-md w-full shadow-sm">
                <BookOpen size={48} className="mx-auto text-blue-600 mb-4" aria-hidden="true" />
                <h1 className="text-3xl font-bold">404</h1>
                <p className="sl-text-muted mt-2 mb-6">
                    The page you are looking for does not exist or has moved.
                </p>
                <Link
                    to="/login"
                    className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                >
                    Go to Home
                </Link>
            </div>
        </main>
    );
};

export default NotFound;
