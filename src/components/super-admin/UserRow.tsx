"use client";

import { useState } from "react";
import { Trash2, Ban, CheckCircle } from "lucide-react";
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

  function formatRole(role: string) {
    return role.replace("_", " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  }

  return (
    <>
      <tr className="hover:bg-slate-50/50 transition-colors duration-150">
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-slate-900">{user.name}</span>
            <span className="text-xs text-slate-500">{user.email}</span>
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex gap-1.5 flex-wrap">
            {ROLES.map((role) => (
              <button
                key={role}
                onClick={() => {
                  if (user.role === role) return;
                  setRoleToSet(role);
                  setRoleModal(true);
                }}
                disabled={user.role === role}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border ${
                  user.role === role
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm cursor-default"
                    : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-700 hover:bg-slate-50 cursor-pointer"
                }`}
              >
                {formatRole(role)}
              </button>
            ))}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
           <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                user.status === "ACTIVE"
                  ? "bg-green-50 text-green-700 border-green-200"
                  : "bg-red-50 text-red-700 border-red-200"
              }`}
            >
              {user.status}
            </span>
        </td>

        <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
           <span className="text-sm text-slate-600">
             {user.createdBy?.name || "-"}
           </span>
        </td>

        <td className="px-6 py-4 whitespace-nowrap text-right">
          <div className="flex justify-start items-center gap-2">
            <button
              onClick={() =>
                updateUser({
                  status: user.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
                })
              }
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  user.status === "ACTIVE" 
                  ? "text-slate-400 hover:text-red-600 hover:bg-red-50" 
                  : "text-slate-400 hover:text-green-600 hover:bg-green-50"
              }`}
              title={user.status === "ACTIVE" ? "Block User" : "Activate User"}
            >
              {user.status === "ACTIVE" ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
            </button>
            
            <button
              onClick={() => setDeleteModal(true)}
              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              title="Delete User"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModal}
        title="Delete User"
        message={`Are you sure you want to delete ${user.name}? This will remove the user account and all their associated data (posts, reactions, etc.). This action cannot be undone.`}
        confirmText="Delete User"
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
        message={`Are you sure you want to change ${user.name}'s role to ${formatRole(roleToSet || "")}?`}
        confirmText="Update Role"
        cancelText="Cancel"
        isDangerous={false}
        isLoading={updatingRole}
        onConfirm={async () => {
          if (!roleToSet) return;
          setUpdatingRole(true);
          const ok = await updateUser({ role: roleToSet });
          if (ok) {
            toast.success(`Role updated successfully`);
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
