import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/common/ProtectedRoute";
import ToastContainer from "./components/common/ToastContainer";
import AiAssistantWidget from "./components/ai/AiAssistantWidget";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import StudentDashboard from "./pages/student/StudentDashboard";
import Books from "./pages/student/Books";
import MyBooks from "./pages/student/MyBooks";
import Recommendations from "./pages/student/Recommendations";
import Wishlist from "./pages/student/Wishlist";
import Profile from "./pages/student/Profile";
import ReadingAnalytics from "./pages/student/ReadingAnalytics";
import FinesPayments from "./pages/student/FinesPayments";
import DigitalLibrary from "./pages/shared/DigitalLibrary";
import SyllabusDiscovery from "./pages/shared/SyllabusDiscovery";
import CommunityHub from "./pages/shared/CommunityHub";
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageBooks from "./pages/admin/ManageBooks";
import ManageBorrowings from "./pages/admin/ManageBorrowings";
import ManageUsers from "./pages/admin/ManageUsers";
import ScanAndAudit from "./pages/admin/ScanAndAudit";
import OperationsHub from "./pages/admin/OperationsHub";
import GovernanceCenter from "./pages/admin/GovernanceCenter";
import NotFound from "./pages/NotFound";

const Analytics = lazy(() => import("./pages/admin/Analytics"));

const ALL_AUTHENTICATED = ["super_admin", "librarian", "assistant_librarian", "admin", "faculty", "student", "guest"];
const STAFF_ROLES = ["super_admin", "librarian", "assistant_librarian", "admin"];

const App = () => {
    return (
        <>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Reader / Faculty / Shared Routes */}
                <Route path="/student" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><StudentDashboard /></ProtectedRoute>} />
                <Route path="/books" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><Books /></ProtectedRoute>} />
                <Route path="/my-books" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><MyBooks /></ProtectedRoute>} />
                <Route path="/recommendations" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><Recommendations /></ProtectedRoute>} />
                <Route path="/wishlist" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><Wishlist /></ProtectedRoute>} />
                <Route path="/reading-analytics" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><ReadingAnalytics /></ProtectedRoute>} />
                <Route path="/fines" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><FinesPayments /></ProtectedRoute>} />
                <Route path="/digital-library" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><DigitalLibrary /></ProtectedRoute>} />
                <Route path="/syllabus" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><SyllabusDiscovery /></ProtectedRoute>} />
                <Route path="/community" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><CommunityHub /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute allowedRoles={ALL_AUTHENTICATED}><Profile /></ProtectedRoute>} />

                {/* Staff & Admin Routes */}
                <Route path="/admin" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/books" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><ManageBooks /></ProtectedRoute>} />
                <Route path="/admin/borrowings" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><ManageBorrowings /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><ManageUsers /></ProtectedRoute>} />
                <Route path="/admin/scan" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><ScanAndAudit /></ProtectedRoute>} />
                <Route path="/admin/operations" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><OperationsHub /></ProtectedRoute>} />
                <Route path="/admin/governance" element={<ProtectedRoute allowedRoles={STAFF_ROLES}><GovernanceCenter /></ProtectedRoute>} />
                <Route
                    path="/admin/analytics"
                    element={
                        <ProtectedRoute allowedRoles={STAFF_ROLES}>
                            <Suspense fallback={<div className="min-h-screen flex items-center justify-center sl-text-muted">Loading analytics...</div>}>
                                <Analytics />
                            </Suspense>
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<NotFound />} />
            </Routes>
            <AiAssistantWidget />
            <ToastContainer />
        </>
    );
};

export default App;
