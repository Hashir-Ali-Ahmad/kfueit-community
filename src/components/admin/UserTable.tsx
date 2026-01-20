"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import UserRow from "./UserRow";
import BadgeModal from "./BadgeModal";
import { Search, Shield, ChevronLeft, ChevronRight, ChevronDown, Users, Trash2, X, Check } from "lucide-react";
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

  // Bulk Selection State
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [bulkActionModal, setBulkActionModal] = useState(false);
  // Separate modal for selecting badges before confirmation
  const [badgeSelectionModal, setBadgeSelectionModal] = useState(false);
  
  // Custom Dropdown State
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const [pendingBulkAction, setPendingBulkAction] = useState<{ action: "DELETE" | "UPDATE_ROLE" | "UPDATE_STATUS" | "ADD_BADGES" | "REMOVE_BADGES"; value?: string | string[] } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const { data: session } = useSession();
  const currentUserRole = session?.user?.role;
  const isOwner = currentUserRole === "OWNER";

  const { socket } = useSocket();

  const roles: Array<RoleFilter> = ["ALL", "USER", "ADMIN", "MODERATOR", "SUPER_ADMIN", "OWNER"];

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setSelectedUsers(new Set()); // Reset selection on fetch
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
         setUsers([]); 
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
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
    if (!socket) return;
    
    // Join room logic (existing) ...
    let joined = false;
    const joinTimeout = setTimeout(() => {
        if (!joined) {
             // console.warn("UserTable: Server did not acknowledge join-admin-room");
        }
    }, 2000);

    socket.emit("join-admin-room", (ack: boolean) => {
        joined = true;
        clearTimeout(joinTimeout);
    });

    const handleNewUser = () => {
      toast.info("New user registered. Updating list...");
      fetchUsers();
    };

    const handleUserUpdated = (updatedUser: any) => {
      setUsers((prev) => {
        const isMatch = (u: any) => {
          const uId = typeof u._id === 'object' ? u._id.toString() : u._id;
          const upId = typeof updatedUser._id === 'object' ? updatedUser._id.toString() : updatedUser._id;
          return uId === upId;
        };
        if (urlRole !== "ALL" && updatedUser.role !== urlRole) {
           return prev.filter(u => !isMatch(u));
        }
        return prev.map((u) => {
          return isMatch(u) ? updatedUser : u;
        });
      });
    };

    const handleUserDeleted = ({ userId }: { userId: string }) => {
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      setSelectedUsers(prev => {
         const next = new Set(prev);
         next.delete(userId);
         return next;
      });
      setPagination(prev => ({ ...prev, totalUsers: Math.max(0, prev.totalUsers - 1) }));
    };

    // Bulk update handler
    const handleBulkUpdate = () => {
        toast.info("Bulk update detected. Refreshing list...");
        fetchUsers();
    };

    socket.on("new-user", handleNewUser);
    socket.on("user-updated", handleUserUpdated);
    socket.on("user-deleted", handleUserDeleted);
    socket.on("bulk-users-updated", handleBulkUpdate);
    
    return () => {
      socket.off("new-user", handleNewUser);
      socket.off("user-updated", handleUserUpdated);
      socket.off("user-deleted", handleUserDeleted);
      socket.off("bulk-users-updated", handleBulkUpdate);
    };
  }, [socket, fetchUsers, urlRole]);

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

  // Bulk Selection Logic
  const handleSelectAll = () => {
    if (selectedUsers.size === users.length && users.length > 0) {
      setSelectedUsers(new Set());
    } else {
      // Only select users that are NOT the current user
      const validUsers = users.filter(u => u._id !== session?.user?.id).map(u => u._id);
      setSelectedUsers(new Set(validUsers));
    }
  };

  const handleSelectOne = (id: string) => {
    if (id === session?.user?.id) return; // Cannot select self
    setSelectedUsers(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openBulkModal = (action: "DELETE" | "UPDATE_ROLE" | "UPDATE_STATUS", value?: string) => {
      setPendingBulkAction({ action, value });
      setBulkActionModal(true);
  };

  const proceedWithBadges = (action: "ADD_BADGES" | "REMOVE_BADGES", badges: string[]) => {
      if (badges.length === 0) {
          toast.error("Please select at least one badge");
          return;
      }
      setPendingBulkAction({ 
          action, 
          value: badges 
      });
      setBadgeSelectionModal(false);
      setBulkActionModal(true);
  };

  const confirmBulkAction = async () => {
      if (!pendingBulkAction) return;
      setBulkLoading(true);

      try {
          const res = await fetch("/api/super-admin/users/batch", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                  userIds: Array.from(selectedUsers),
                  action: pendingBulkAction.action,
                  value: pendingBulkAction.value
              })
          });

          const data = await res.json();
          if (!res.ok) {
              toast.error(data.message || "Bulk action failed");
          } else {
              toast.success(data.message);
              setSelectedUsers(new Set());
              fetchUsers();
          }
      } catch (err) {
          console.error(err);
          toast.error("An error occurred");
      } finally {
          setBulkLoading(false);
          setBulkActionModal(false);
          setPendingBulkAction(null);
      }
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
      <div className="p-6 border-b border-border bg-secondary/50 space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          {/* Search Field */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Search className="w-3 h-3" /> Search Directory
              </h3>
              {urlSearch && !loading && (
                <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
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
                className="w-full pl-10 pr-10 py-2.5 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all text-sm text-foreground"
              />
              <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
              {searchInput && (
                <button
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-2.5 p-1 rounded-md cursor-pointer hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Role Filter */}
          <div>
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Shield className="w-3 h-3" /> Filter by Role
            </h3>
            <div className="flex gap-2 flex-wrap">
              {roles.map((role) => (
                <button
                  key={role}
                  onClick={() => handleRoleChange(role)}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer border ${
                    urlRole === role
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card border-border text-muted-foreground hover:border-accent hover:text-foreground"
                  }`}
                >
                  {roleLabels[role] || role}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bulk Actions Toolbar */}
        {selectedUsers.size > 0 && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-card border border-border shadow-sm p-4 rounded-xl">
                   
                   {/* Selection Count */}
                   <div className="flex items-center gap-3 min-w-fit">
                       <div className="bg-secondary text-foreground px-3 py-1 rounded-lg text-sm font-bold border border-border">
                         {selectedUsers.size} Selected
                       </div>
                       <span className="text-xs text-muted-foreground hidden sm:inline">Apply actions to all selected users</span>
                   </div>
                   
                   {/* Actions Group */}
                   <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
                        
                        {/* Role Assignment Custom Dropdown */}
                        <div className="relative">
                            <button 
                                onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                                className="flex cursor-pointer items-center gap-2 px-3 py-2 rounded-lg bg-card text-muted-foreground border border-border hover:bg-secondary hover:text-foreground text-xs font-medium transition-all shadow-sm w-36 justify-between"
                            >
                                <span>Assign Role</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${roleDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>
                            
                            {roleDropdownOpen && (
                                <>
                                    <div 
                                        className="fixed inset-0 z-10" 
                                        onClick={() => setRoleDropdownOpen(false)}
                                    ></div>
                                    <div className="absolute right-0 top-full mt-2 w-48 bg-card rounded-xl shadow-xl border border-border py-1 z-20 animate-in fade-in zoom-in-95 duration-150 overflow-hidden">
                                        <div className="px-3 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border mb-1 bg-secondary/50">
                                            Select Role
                                        </div>
                                        {["USER", "ADMIN", "MODERATOR", ...(isOwner ? ["SUPER_ADMIN"] : [])].map((role) => (
                                            <button
                                                key={role}
                                                onClick={() => {
                                                    openBulkModal("UPDATE_ROLE", role);
                                                    setRoleDropdownOpen(false);
                                                }}
                                                className="w-full cursor-pointer text-left px-3 py-2.5 text-xs font-medium text-muted-foreground hover:bg-accent/10 hover:text-foreground transition-colors flex items-center gap-3"
                                            >
                                                <div className={`w-2 h-2 rounded-full ${
                                                    role === "USER" ? "bg-muted-foreground" :
                                                    role === "ADMIN" ? "bg-blue-500" :
                                                    role === "MODERATOR" ? "bg-purple-500" : "bg-destructive"
                                                }`}></div>
                                                {role === "USER" ? "Student" : 
                                                 role === "ADMIN" ? "Faculty" : 
                                                 role === "SUPER_ADMIN" ? "Admin" : 
                                                 role.charAt(0) + role.slice(1).toLowerCase()}
                                            </button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Badges */}
                        <button 
                            onClick={() => setBadgeSelectionModal(true)}
                            className="flex items-center cursor-pointer gap-2 px-3 py-2 rounded-lg bg-card text-muted-foreground border border-border hover:bg-secondary hover:text-foreground text-xs font-medium transition-all shadow-sm"
                        >
                            <Shield className="w-3.5 h-3.5" />
                            <span>Badges</span>
                        </button>

                        <div className="h-6 w-px bg-border hidden sm:block"></div>

                        {/* Status Actions */}
                        <div className="flex bg-secondary/50 p-1 rounded-lg border border-border">
                            <button 
                                onClick={() => openBulkModal("UPDATE_STATUS", "ACTIVE")}
                                className="px-3 cursor-pointer py-1.5 rounded-md text-muted-foreground hover:bg-card hover:text-green-600 hover:shadow-sm text-xs font-medium transition-all"
                            >
                                Activate
                            </button>
                            <div className="w-px bg-border my-1 mx-1"></div>
                            <button 
                                onClick={() => openBulkModal("UPDATE_STATUS", "BLOCKED")}
                                className="px-3 cursor-pointer py-1.5 rounded-md text-muted-foreground hover:bg-card hover:text-destructive hover:shadow-sm text-xs font-medium transition-all"
                            >
                                Block
                            </button>
                        </div>

                        {/* Delete Action */}
                        <button 
                            onClick={() => openBulkModal("DELETE")}
                            className="ml-auto cursor-pointer sm:ml-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 text-xs font-medium transition-all shadow-sm flex items-center gap-2"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Delete</span>
                        </button>
                   </div>
                </div>
            </div>
        )}
      </div>

      {/* Summary Info */}
      <div className="px-6 py-3 bg-secondary/50 border-b border-border flex items-center gap-4 text-xs font-medium text-muted-foreground min-h-[45px]">
        {!loading && (
          <>
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>Total: <span className="text-foreground">{pagination.totalUsers}</span> users found</span>
            </div>
            {urlSearch && (
              <div className="flex items-center gap-1.5 border-l border-border pl-4">
                <span className="w-1.5 h-1.5 rounded-full bg-accent"></span>
                <span>Showing results for "{urlSearch}"</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto relative min-h-[400px]">
        {loading && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] z-10 flex items-center justify-center">
             <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-border border-t-accent rounded-full animate-spin"></div>
                <span className="text-xs font-bold text-muted-foreground tracking-wide uppercase">Updating...</span>
             </div>
          </div>
        )}
        
        <table className="w-full">
          <thead className="bg-secondary/50 border-b border-border">
            <tr>
              <th className="px-6 py-4 w-[50px]">
                <input 
                    type="checkbox"
                    className="rounded border-border text-accent focus:ring-accent w-4 h-4 cursor-pointer"
                    checked={users.length > 0 && selectedUsers.size === users.filter(u => u._id !== session?.user?.id).length}
                    onChange={handleSelectAll}
                    disabled={users.length === 0}
                />
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">User</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Created By</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {users.length === 0 && !loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-secondary rounded-full">
                      <Search className="w-6 h-6 text-muted-foreground/30" />
                    </div>
                    <p>No users found matching your criteria</p>
                    {urlSearch && (
                      <button 
                        onClick={() => setSearchInput("")}
                        className="text-xs font-bold text-foreground underline underline-offset-4 cursor-pointer hover:text-accent transition-colors"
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
                  renderPrefix={() => (
                      <td className={`px-6 py-4 ${selectedUsers.has(user._id) ? "bg-accent/5" : ""}`}>
                        <input 
                            type="checkbox"
                            className="rounded border-border text-accent focus:ring-accent w-4 h-4 cursor-pointer disabled:opacity-50"
                            checked={selectedUsers.has(user._id)}
                            onChange={() => handleSelectOne(user._id)}
                            disabled={user._id === session?.user?.id}
                        />
                      </td>
                  )}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
      
      {/* Pagination Controls */}
      <div className="p-4 border-t border-border bg-secondary/30 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing <span className="font-bold text-foreground">{users.length}</span> of <span className="font-bold text-foreground">{pagination.totalUsers}</span> users
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="p-2 cursor-pointer rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-muted-foreground"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-sm font-medium text-foreground px-2">
            Page {currentPage} of {pagination.totalPages}
          </span>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= pagination.totalPages || loading}
            className="p-2 cursor-pointer rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-muted-foreground"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <BadgeModal
        isOpen={badgeSelectionModal}
        onClose={() => setBadgeSelectionModal(false)}
        currentBadges={[]}
        userName={`${selectedUsers.size} selected users`}
        isOwner={!!isOwner}
        isLoading={false}
        mode="batch"
        onBatchAction={(action, badges) => proceedWithBadges(action === "ADD" ? "ADD_BADGES" : "REMOVE_BADGES", badges)}
      />

      {/* Bulk Action Confirmation Modal */}
      {bulkActionModal && pendingBulkAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
           <div className="bg-card rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200 border border-border">
              <h3 className="text-lg font-bold text-foreground mb-2">
                  {pendingBulkAction.action === "DELETE" ? "Delete Users?" 
                   : pendingBulkAction.action === "ADD_BADGES" ? "Add Badges?"
                   : pendingBulkAction.action === "REMOVE_BADGES" ? "Remove Badges?"
                   : "Confirm Bulk Update"}
              </h3>
              <div className="text-muted-foreground text-sm mb-6">
                  {pendingBulkAction.action === "DELETE" 
                    ? `Are you sure you want to permanently delete ${selectedUsers.size} users? This action cannot be undone.`
                    : `Are you sure you want to update ${selectedUsers.size} users?`
                  }
                  {pendingBulkAction.value && !Array.isArray(pendingBulkAction.value) && (
                      <span className="block mt-2 font-medium text-foreground">
                          New Value: {pendingBulkAction.value}
                      </span>
                  )}
                  {Array.isArray(pendingBulkAction.value) && (
                      <div className="mt-2">
                          <span className="font-medium text-foreground block mb-1">Badges to {pendingBulkAction.action === "ADD_BADGES" ? "Add" : "Remove"}:</span>
                          <div className="flex flex-wrap gap-1">
                              {pendingBulkAction.value.map(b => (
                                  <span key={b} className="text-[10px] px-1.5 py-0.5 bg-secondary rounded text-foreground border border-border">
                                      {b.replace(/_/g, " ")}
                                  </span>
                              ))}
                          </div>
                      </div>
                  )}
              </div>
              
              <div className="flex justify-end gap-3">
                  <button 
                      onClick={() => setBulkActionModal(false)}
                      className="px-4 cursor-pointer py-2 rounded-xl text-muted-foreground font-medium hover:bg-secondary transition-colors"
                  >
                      Cancel
                  </button>
                  <button 
                      onClick={confirmBulkAction}
                      disabled={bulkLoading}
                      className={`px-4 cursor-pointer py-2 rounded-xl text-white font-medium shadow-sm transition-all flex items-center gap-2 ${
                          pendingBulkAction.action === "DELETE" || pendingBulkAction.action === "REMOVE_BADGES" ? "bg-destructive hover:opacity-90" : "bg-primary text-primary-foreground hover:opacity-90"
                      }`}
                  >
                      {bulkLoading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                      {pendingBulkAction.action === "DELETE" ? "Delete All" : "Confirm Update"}
                  </button>
              </div>
           </div>
        </div>
      )}
    </>
  );
}
