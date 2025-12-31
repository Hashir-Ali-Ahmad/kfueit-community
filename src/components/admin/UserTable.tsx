"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import UserRow from "./UserRow";
import { Search, Shield, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { useSocket } from "@/components/SocketContext";
import { toast } from "sonner";

type RoleFilter = "ALL" | "USER" | "ADMIN" | "MODERATOR" | "SUPER_ADMIN" | "OWNER";

export default function UserTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  // URL-driven states
  const currentPage = Number(searchParams.get("page")) || 1;
  const urlSearch = searchParams.get("search") || "";
  const urlRole = (searchParams.get("role") as RoleFilter) || "ALL";
  
  // Local state for immediate UI feedback
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalUsers: 0,
    currentPage: 1
  });

  const { socket } = useSocket();

  const roles: Array<RoleFilter> = ["ALL", "USER", "ADMIN", "MODERATOR", "SUPER_ADMIN", "OWNER"];

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (urlSearch) params.set("search", urlSearch);
      if (urlRole !== "ALL") params.set("role", urlRole);
      params.set("page", currentPage.toString());
      params.set("limit", "10");

      const res = await fetch(`/api/super-admin/users?${params.toString()}`);
      const data = await res.json();
      
      if (data.success) {
        setUsers(data.data.users || []);
        setPagination(data.data.pagination || { totalPages: 1, totalUsers: 0, currentPage: 1 });
      } else {
        // Only clear if explicit failure, but usually we'd want to keep stale data or show error
         setUsers([]); 
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
      // Don't clear users on error to prevent flash, just stop loading
    } finally {
      setLoading(false);
    }
  }, [urlSearch, urlRole, currentPage]);

  // Fetch users whenever URL parameters change
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Real-time updates
  useEffect(() => {
    if (!socket) {
        console.log("UserTable: Socket not available yet");
        return;
    }
    
    console.log("UserTable: Joining admin_dashboard room");
    // Join the admin dashboard room for real-time updates
    // Use a timeout to detect if the server is acknowledging the join
    let joined = false;
    const joinTimeout = setTimeout(() => {
        if (!joined) {
             console.warn("UserTable: Server did not acknowledge join-admin-room. Restart required?");
             toast.warning("Real-time updates inactive. Please restart the dev server to apply server.ts changes.");
        }
    }, 2000);

    socket.emit("join-admin-room", (ack: boolean) => {
        joined = true;
        clearTimeout(joinTimeout);
        console.log("UserTable: Successfully joined admin_dashboard room (Ack received)");
    });

    const handleNewUser = () => {
      console.log("UserTable: new-user event received");
      toast.info("New user registered. Updating list...");
      fetchUsers();
    };

    const handleUserUpdated = (updatedUser: any) => {
      console.log("UserTable: user-updated received", updatedUser);
      setUsers((prev) => {
        // Robust ID comparison helper
        const isMatch = (u: any) => {
          const uId = typeof u._id === 'object' ? u._id.toString() : u._id;
          const upId = typeof updatedUser._id === 'object' ? updatedUser._id.toString() : updatedUser._id;
          return uId === upId;
        };

        // If filtering by specific role, and the updated user's new role doesn't match, remove them
        if (urlRole !== "ALL" && updatedUser.role !== urlRole) {
           // Also verify the user was actually in the list before checking strictly? 
           // Filter removes them if they match ID.
           return prev.filter(u => !isMatch(u));
        }

        return prev.map((u) => {
          return isMatch(u) ? updatedUser : u;
        });
      });
    };

    const handleUserDeleted = ({ userId }: { userId: string }) => {
      console.log("UserTable: user-deleted received", userId);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      // Optional: Update total count if we want strictly accurate numbers without refetch
      setPagination(prev => ({
        ...prev,
        totalUsers: Math.max(0, prev.totalUsers - 1)
      }));
    };

    socket.on("new-user", handleNewUser);
    socket.on("user-updated", handleUserUpdated);
    socket.on("user-deleted", handleUserDeleted);
    
    return () => {
      socket.off("new-user", handleNewUser);
      socket.off("user-updated", handleUserUpdated);
      socket.off("user-deleted", handleUserDeleted);
    };
  }, [socket, fetchUsers]);

  // Update URL for search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== urlSearch) {
        const params = new URLSearchParams(searchParams);
        if (searchInput) params.set("search", searchInput);
        else params.delete("search");
        params.set("page", "1"); // Search always resets to page 1
        router.replace(`${pathname}?${params.toString()}`);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, pathname, router, searchParams]);

  const handleRoleChange = (role: RoleFilter) => {
    const params = new URLSearchParams(searchParams);
    if (role !== "ALL") params.set("role", role);
    else params.delete("role");
    params.set("page", "1"); // Filter always resets to page 1
    router.replace(`${pathname}?${params.toString()}`);
  }
  
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
  };

  function updateUser(updatedUser: any) {
    if (!updatedUser || !updatedUser._id) return;
    setUsers((prev) =>
      prev.map((u) => (u._id === updatedUser._id ? updatedUser : u))
    );
  }

  function deleteUser(userId: string) {
    setUsers((prev) => prev.filter((u) => u._id !== userId));
    // Optionally refresh pagination info
    fetchUsers();
  }

  const roleLabels: Record<string, string> = {
    ALL: "All",
    USER: "Student",
    ADMIN: "Faculty",
    MODERATOR: "Moderator",
    SUPER_ADMIN: "Admin",
    OWNER: "Owner",
  };

  return (
    <>
      {/* Filter Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Search Field */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Search className="w-3 h-3" /> Search Directory
              </h3>
              {urlSearch && !loading && (
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                  Global Search Active
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Search users by name, email or badges..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Role Filter */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Shield className="w-3 h-3" /> Filter by Role
            </h3>
            <div className="flex gap-2 flex-wrap">
              {roles.map((role) => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(role)}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer border ${
                    urlRole === role
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {roleLabels[role] || role}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Info */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-50 flex items-center gap-4 text-xs font-medium text-slate-400 min-h-[45px]">
        {!loading && (
          <>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Total: <span className="text-slate-900">{pagination.totalUsers}</span> users found</span>
            </div>
            {urlSearch && (
              <div className="flex items-center gap-1.5 border-l border-slate-100 pl-4">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                <span>Showing results for "{urlSearch}"</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto relative min-h-[400px]">
        {loading && (
          <div className="absolute inset-0 bg-white/50 backdrop-blur-[2px] z-10 flex items-center justify-center">
             <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
                <span className="text-xs font-bold text-slate-500 tracking-wide uppercase">Updating...</span>
             </div>
          </div>
        )}
        
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Created By</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 && !loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-slate-50 rounded-full">
                      <Search className="w-6 h-6 text-slate-300" />
                    </div>
                    <p>No users found matching your criteria</p>
                    {urlSearch && (
                      <button 
                        onClick={() => setSearchInput("")}
                        className="text-xs font-bold text-slate-900 underline underline-offset-4"
                      >
                        Clear search
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <UserRow
                  key={user._id}
                  user={user}
                  onUpdate={updateUser}
                  onDelete={deleteUser}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Controls */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
        <div className="text-sm text-slate-500">
          Showing <span className="font-bold text-slate-900">{users.length}</span> of <span className="font-bold text-slate-900">{pagination.totalUsers}</span> users
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="p-2 cursor-pointer rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-600"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-sm font-medium text-slate-700 px-2">
            Page {currentPage} of {pagination.totalPages}
          </span>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= pagination.totalPages || loading}
            className="p-2 cursor-pointer rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-slate-600"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );
}
