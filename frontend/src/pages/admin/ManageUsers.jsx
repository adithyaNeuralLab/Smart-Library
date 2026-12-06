import { useCallback, useEffect, useState } from "react";
import { Users, Search } from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { userService } from "../../services/userService";
import { extractApiError } from "../../utils/formatters";
import AppNavbar from "../../components/layout/AppNavbar";
import PageHeader from "../../components/layout/PageHeader";
import UsersTable from "../../components/admin/UsersTable";

const ManageUsers = () => {
    const { user: currentUser } = useAuth();
    const { toast } = useToast();

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);

    const loadUsers = useCallback(async (query = "") => {
        try {
            const data = await userService.getAll(query);
            setUsers(data);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to load members."));
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        let active = true;
        userService
            .getAll("")
            .then((data) => {
                if (active) setUsers(data);
            })
            .catch((err) => {
                if (active) toast.error(extractApiError(err, "Failed to load members."));
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [toast]);

    const handleSearch = (e) => {
        e.preventDefault();
        loadUsers(search);
    };

    const handleToggleStatus = async (userId) => {
        try {
            setBusyId(userId);
            const res = await userService.toggleStatus(userId);
            toast.success(res.message);
            await loadUsers(search);
        } catch (err) {
            toast.error(extractApiError(err, "Failed to update account status."));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="min-h-screen">
            <AppNavbar />
            <PageHeader
                title="Member Directory"
                subtitle="Monitor student activity and manage account access."
                icon={Users}
            />

            <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
                <form onSubmit={handleSearch} className="sl-card rounded-2xl p-4 flex gap-3">
                    <div className="relative flex-1">
                        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 sl-text-muted" />
                        <input
                            id="manage-users-search"
                            name="search"
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search members by name or email..."
                            className="sl-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition"
                    >
                        Search
                    </button>
                </form>

                {loading ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        Loading members...
                    </div>
                ) : users.length === 0 ? (
                    <div className="sl-card rounded-2xl p-12 text-center sl-text-muted">
                        No members found.
                    </div>
                ) : (
                    <UsersTable
                        users={users}
                        currentUserId={currentUser?.id}
                        busyId={busyId}
                        onToggleStatus={handleToggleStatus}
                    />
                )}
            </main>
        </div>
    );
};

export default ManageUsers;
