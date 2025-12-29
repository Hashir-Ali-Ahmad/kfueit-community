"use client";

import { useEffect, useState } from "react";
import UserRow from "./UserRow";
import { Search, Shield } from "lucide-react";

type RoleFilter = "ALL" | "USER" | "ADMIN" | "MODERATOR" | "SUPER_ADMIN" | "OWNER";

export default function UserTable() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [loading, setLoading] = useState(false);

  const roles: Array<RoleFilter> = ["ALL", "USER", "ADMIN", "MODERATOR", "SUPER_ADMIN", "OWNER"];

  useEffect(() => {
    async function fetchUsers() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (roleFilter !== "ALL") params.set("role", roleFilter);

        const res = await fetch(`/api/super-admin/users?${params.toString()}`);
        const data = await res.json();
        setUsers(data.data || []);
      } catch (err) {
        console.error("Failed to fetch users:", err);
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(() => {
        fetchUsers();
    }, 300); // Debounce search

    return () => clearTimeout(timer);
  }, [search, roleFilter]);

  function updateUser(updatedUser: any) {
    if (!updatedUser || !updatedUser._id) return;
    setUsers((prev) =>
      prev.map((u) => (u._id === updatedUser._id ? updatedUser : u))
    );
  }

  function deleteUser(userId: string) {
    setUsers((prev) => prev.filter((u) => u._id !== userId));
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
             <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Search className="w-3 h-3" /> Search Users
            </h3>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by name, email or badges..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
                  onClick={() => setRoleFilter(role)}
                  className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all duration-200 cursor-pointer border ${
                    roleFilter === role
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

      {/* Users Table */}
      <div className="overflow-x-auto">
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
            {loading ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
                    Loading users...
                  </div>
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-slate-50 rounded-full">
                      <Search className="w-6 h-6 text-slate-300" />
                    </div>
                    <p>No users found matching your criteria</p>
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
    </>
  );
}
