import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/common/ProtectedRoute";
import ToastContainer from "./components/common/ToastContainer";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import StudentDashboard from "./pages/student/StudentDashboard";
import Books from "./pages/student/Books";
import MyBooks from "./pages/student/MyBooks";
import Recommendations from "./pages/student/Recommendations";
import Wishlist from "./pages/student/Wishlist";
import Profile from "./pages/student/Profile";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageBooks from "./pages/admin/ManageBooks";
import ManageBorrowings from "./pages/admin/ManageBorrowings";
import ManageUsers from "./pages/admin/ManageUsers";
import NotFound from "./pages/NotFound";

const Analytics = lazy(() => import("./pages/admin/Analytics"));

const App = () => {
    return (
        <>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Student Routes */}
                <Route
                    path="/student"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <StudentDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/books"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <Books />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/my-books"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <MyBooks />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/recommendations"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <Recommendations />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/wishlist"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <Wishlist />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute allowedRoles={["student", "admin"]}>
                            <Profile />
                        </ProtectedRoute>
                    }
                />

                {/* Admin Routes */}
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/books"
                    element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                            <ManageBooks />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/borrowings"
                    element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                            <ManageBorrowings />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/users"
                    element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                            <ManageUsers />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/analytics"
                    element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                            <Suspense fallback={<div className="min-h-screen flex items-center justify-center sl-text-muted">Loading analytics...</div>}>
                                <Analytics />
                            </Suspense>
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<NotFound />} />
            </Routes>
            <ToastContainer />
        </>
    );
};

export default App;
