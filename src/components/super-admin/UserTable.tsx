"use client";

import { useEffect, useState } from "react";
import UserRow from "./UserRow";

export default function UserTable() {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/super-admin/users")
      .then((res) => res.json())
      .then((data) => setUsers(data.data));
  }, []);

  function updateUser(updatedUser: any) {
  if (!updatedUser || !updatedUser._id) return;

  setUsers((prev) =>
    prev.map((u) => (u._id === updatedUser._id ? updatedUser : u))
  );
}


  return (
    <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100 text-gray-700">
          <tr>
            <th className="px-4 py-3 text-left">Name</th>
            <th className="px-4 py-3 text-left">Email</th>
            <th className="px-4 py-3 text-left">Role</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Created By</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRow key={user._id} user={user} onUpdate={updateUser} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
