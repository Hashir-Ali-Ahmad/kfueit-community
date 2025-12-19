"use client";

import { useState } from "react";
import { TrashIcon } from "@heroicons/react/24/outline";
import ConfirmationModal from "@/components/ConfirmationModal";
import { toast } from "sonner";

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
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [roleModal, setRoleModal] = useState(false);
  const [roleToSet, setRoleToSet] = useState<string | null>(null);
  const [updatingRole, setUpdatingRole] = useState(false);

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
        toast.error(json.message || "Failed to update user");
        return false;
      }

      if (!json.data) {
        console.error("Invalid API response", json);
        toast.error("Invalid response from server");
        return false;
      }

      onUpdate(json.data);
      return true;
    } catch (err) {
      console.error("Error updating user:", err);
      toast.error("Error updating user");
      return false;
    }
  }

  async function deleteUserHandler() {
    setDeleting(true);
    try {
      const res = await fetch(`/api/super-admin/users/${user._id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const json = await res.json();

      setDeleteModal(false);

      if (!res.ok) {
        toast.error(json.message || "Failed to delete user");
        setDeleting(false);
        return;
      }

      onDelete(user._id);
      setDeleting(false);
      toast.success(`User ${user.name} deleted successfully`);
    } catch (err) {
      console.error("Error deleting user:", err);
      toast.error("Error deleting user");
      setDeleting(false);
    }
  }

  return (
    <>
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
                onClick={() => {
                  if (user.role === role) return;
                  setRoleToSet(role);
                  setRoleModal(true);
                }}
                className={`px-2 md:px-3 py-1 cursor-pointer rounded-full text-xs font-semibold transition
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
            onClick={() => setDeleteModal(true)}
            className="inline-flex items-center cursor-pointer justify-center p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
            title="Delete user"
          >
            <TrashIcon className="w-4 h-4 md:w-5 md:h-5" />
          </button>
        </td>
      </tr>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModal}
        title="Delete User"
        message={`Are you sure you want to delete ${user.name}? This will remove the user account and all their associated data (posts, reactions, etc.). This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        isLoading={deleting}
        onConfirm={deleteUserHandler}
        onCancel={() => setDeleteModal(false)}
      />

      {/* Role Change Confirmation Modal */}
      <ConfirmationModal
        isOpen={roleModal}
        title="Change User Role"
        message={`Change role of ${user.name} to ${roleToSet}?`}
        confirmText="Change Role"
        cancelText="Cancel"
        isDangerous={false}
        isLoading={updatingRole}
        onConfirm={async () => {
          if (!roleToSet) return;
          setUpdatingRole(true);
          const ok = await updateUser({ role: roleToSet });
          if (ok) {
            toast.success(`Role changed to ${roleToSet}`);
          }
          setUpdatingRole(false);
          setRoleModal(false);
          setRoleToSet(null);
        }}
        onCancel={() => {
          setRoleModal(false);
          setRoleToSet(null);
        }}
      />
    </>
  );
}
