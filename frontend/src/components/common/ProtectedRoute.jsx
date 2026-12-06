import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-3 border-blue-600 border-t-transparent animate-spin" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        const isStaff = ["super_admin", "librarian", "assistant_librarian", "admin"].includes(user.role);
        return <Navigate to={isStaff ? "/admin" : "/student"} replace />;
    }

    return children;
};

export default ProtectedRoute;
