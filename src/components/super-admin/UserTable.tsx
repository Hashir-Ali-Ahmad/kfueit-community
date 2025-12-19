"use client";

import { useEffect, useState } from "react";
import UserRow from "./UserRow";

type RoleFilter = "ALL" | "USER" | "ADMIN" | "SUPER_ADMIN";

export default function UserTable() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [loading, setLoading] = useState(false);

  const roles: Array<RoleFilter> = ["ALL", "USER", "ADMIN", "SUPER_ADMIN"];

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

  useEffect(() => {
    fetchUsers();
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

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <div className="bg-white border rounded-lg p-4 md:p-6 space-y-4">
        {/* Search Field */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Search Users
          </label>
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Role Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Filter by Role
          </label>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <button
                key={role}
                onClick={() => setRoleFilter(role)}
                className={`px-3 md:px-4 py-2 rounded-full text-sm font-medium transition ${
                  roleFilter === role
                    ? "bg-blue-600 text-white shadow-lg"
                    : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                }`}
              >
                {role.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Users Table - Responsive */}
      <div className="rounded-lg border bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-gray-700 text-xs md:text-sm">
            <tr>
              <th className="px-2 md:px-4 py-3 text-left">Name</th>
              <th className="px-2 md:px-4 py-3 text-left hidden sm:table-cell">
                Email
              </th>
              <th className="px-2 md:px-4 py-3 text-left">Role</th>
              <th className="px-2 md:px-4 py-3 text-left hidden md:table-cell">
                Status
              </th>
              <th className="px-2 md:px-4 py-3 text-left hidden lg:table-cell">
                Created By
              </th>
              <th className="px-2 md:px-4 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No users found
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
    </div>
  );
}
