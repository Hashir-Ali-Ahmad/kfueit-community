"use client";

import { TrashIcon } from "@heroicons/react/24/outline";

const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"];

export default function UserRow({
  user,
  onUpdate,
  onDelete,
}: {
  user: any;
  onUpdate: (u: any) => void;
  onDelete: (id: string) => void;
}) {
  async function updateUser(data: any) {
    try {
      const res = await fetch(`/api/super-admin/users/${user._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        alert(json.message || "Failed to update user");
        return;
      }

      if (!json.data) {
        console.error("Invalid API response", json);
        alert("Invalid response from server");
        return;
      }

      onUpdate(json.data);
    } catch (err) {
      console.error("Error updating user:", err);
      alert("Error updating user");
    }
  }

  async function deleteUserHandler() {
    if (
      !confirm(
        "Are you sure you want to delete this user and all their data? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/super-admin/users/${user._id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const json = await res.json();

      if (!res.ok) {
        alert(json.message || "Failed to delete user");
        return;
      }

      onDelete(user._id);
      alert("User and all associated data deleted successfully");
    } catch (err) {
      console.error("Error deleting user:", err);
      alert("Error deleting user");
    }
  }

  return (
    <tr className="border-t hover:bg-gray-50 text-xs md:text-sm">
      <td className="px-2 md:px-4 py-3 font-medium text-gray-800">
        {user.name}
      </td>

      <td className="px-2 md:px-4 py-3 text-gray-600 hidden sm:table-cell">
        {user.email}
      </td>

      {/* ROLE BUTTONS */}
      <td className="px-2 md:px-4 py-3">
        <div className="flex gap-1 md:gap-2 flex-wrap">
          {ROLES.map((role) => (
            <button
              key={role}
              onClick={() => updateUser({ role })}
              className={`px-2 md:px-3 py-1 rounded-full text-xs font-semibold transition
                ${
                  user.role === role
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }
              `}
            >
              {role.replace("_", " ")}
            </button>
          ))}
        </div>
      </td>

      {/* STATUS */}
      <td className="px-2 md:px-4 py-3 hidden md:table-cell">
        <button
          onClick={() =>
            updateUser({
              status: user.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
            })
          }
          className={`font-semibold text-sm ${
            user.status === "ACTIVE" ? "text-green-600" : "text-red-600"
          }`}
        >
          {user.status}
        </button>
      </td>

      <td className="px-2 md:px-4 py-3 text-gray-600 hidden lg:table-cell">
        {user.createdBy?.name || "-"}
      </td>

      {/* DELETE BUTTON */}
      <td className="px-2 md:px-4 py-3 text-center">
        <button
          onClick={deleteUserHandler}
          className="inline-flex items-center justify-center p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
          title="Delete user"
        >
          <TrashIcon className="w-4 h-4 md:w-5 md:h-5" />
        </button>
      </td>
    </tr>
  );
}
