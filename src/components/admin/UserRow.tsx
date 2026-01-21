"use client";

import { useState } from "react";
import { Trash2, Ban, CheckCircle, Award } from "lucide-react";
import ConfirmationModal from "@/components/ConfirmationModal";
import Tooltip from "@/components/Tooltip";
import BadgeModal from "./BadgeModal";
import { toast } from "sonner";
import { useSession, signOut } from "next-auth/react";

const ROLES = ["USER", "ADMIN", "MODERATOR", "SUPER_ADMIN", "OWNER"];

export default function UserRow({
  user,
  onUpdate,
  onDelete,
  renderPrefix,
}: {
  user: any;
  onUpdate: (u: any) => void;
  onDelete: (id: string) => void;
  renderPrefix?: () => React.ReactNode;
}) {
  const { data: session } = useSession();
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [roleModal, setRoleModal] = useState(false);
  const [badgeModal, setBadgeModal] = useState(false);
  const [roleToSet, setRoleToSet] = useState<string | null>(null);
  const [updatingRole, setUpdatingRole] = useState(false);
  const [updatingBadges, setUpdatingBadges] = useState(false);

  const isSelf = session?.user?.id === user._id;
  const currentUserRole = session?.user?.role;
  const isOwner = currentUserRole === "OWNER";
  
  const isTargetSuperAdmin = user.role === "SUPER_ADMIN";
  const isTargetOwner = user.role === "OWNER";

  async function updateUser(data: any) {
    if (isSelf && (data.status || data.role)) {
      toast.error("You cannot modify your own status or role");
      return false;
    }
    
    // Prevent modifying Owner (unless it's the Owner modifying themselves)
    if (isTargetOwner && !isSelf) {
       toast.error("You cannot modify the Owner");
       return false;
    }

    // Prevent Super Admin from modifying other Super Admins
    if (isTargetSuperAdmin && !isSelf && !isOwner) {
       toast.error("You cannot modify another Super Admin");
       return false;
    }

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

  async function saveBadges(newBadges: string[]) {
    setUpdatingBadges(true);
    const success = await updateUser({ badges: newBadges });
    if (success) {
      toast.success("Badges updated successfully");
      setBadgeModal(false);
    }
    setUpdatingBadges(false);
  }

  async function deleteUserHandler() {
    // Prevent deleting Owner
    if (isTargetOwner) {
       toast.error("You cannot delete the Owner");
       setDeleteModal(false);
       return;
    }

    // Prevent Super Admin from deleting other Super Admins
    if (isTargetSuperAdmin && !isSelf && !isOwner) {
       toast.error("You cannot delete another Super Admin");
       setDeleteModal(false);
       return;
    }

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

      if (isSelf) {
        signOut({ callbackUrl: "/login" });
      }
    } catch (err) {
      console.error("Error deleting user:", err);
      toast.error("Error deleting user");
      setDeleting(false);
    }
  }

  function formatRole(role: string) {
    switch(role) {
      case "USER": return "Student";
      case "ADMIN": return "Faculty";
      case "MODERATOR": return "Moderator";
      case "SUPER_ADMIN": return "Admin";
      case "OWNER": return "Owner";
      default: return role.replace("_", " ").toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
    }
  }

  return (
    <>
      <tr className="hover:bg-secondary/30 transition-colors duration-150">
        {renderPrefix && renderPrefix()}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">
              {user.name} {isSelf && <span className="text-[10px] bg-secondary text-muted-foreground px-1.5 py-0.5 rounded-full ml-1 uppercase tracking-wider font-bold">You</span>}
            </span>
            <span className="text-xs text-muted-foreground">{user.email}</span>
            {user.badges && user.badges.length > 0 && (
              <div className="flex gap-1 mt-1 flex-wrap max-w-[200px]">
                {user.badges.slice(0, 3).map((b: string) => (
                   <span key={b} className="text-[10px] px-1.5 py-0.5 bg-accent/10 text-accent rounded border border-accent/20 font-medium">
                     {b.replace("HARASSMENT_COMMITTEE", "HC").replace("_", " ")}
                   </span>
                ))}
                {user.badges.length > 3 && (
                   <span className="text-[10px] text-muted-foreground/60">+{user.badges.length - 3}</span>
                )}
              </div>
            )}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex gap-1.5 flex-wrap">
            {ROLES.map((role) => {
              const isRoleSuperAdmin = role === "SUPER_ADMIN";
              const isRoleOwner = role === "OWNER";

              // Only Owner can promote to Super Admin or Owner
              const canPromoteToSuper = isOwner;
              const canPromoteToOwner = isOwner;
              
              const isRestrictedPromotion = 
                (isRoleSuperAdmin && !canPromoteToSuper) || 
                (isRoleOwner && !canPromoteToOwner);
              
              const isDisabled = 
                user.role === role || 
                isSelf || 
                (isTargetSuperAdmin && !isOwner) || 
                isTargetOwner ||
                isRestrictedPromotion;

              return (
                <Tooltip 
                  key={role} 
                  content={isRestrictedPromotion ? "Only Owner can promote to this role" : ""}
                >
                  <button
                    onClick={() => {
                      if (isDisabled) return;
                      
                      if (isRestrictedPromotion) {
                        toast.error("Only the Owner can promote users to this role");
                        return;
                      }
                      setRoleToSet(role);
                      setRoleModal(true);
                    }}
                    disabled={isDisabled}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border ${
                      user.role === role
                        ? "bg-accent text-accent-foreground border-accent shadow-sm cursor-default"
                        : isDisabled
                        ? "bg-secondary/40 text-muted-foreground/90 border-border cursor-not-allowed opacity-60"
                        : "bg-card text-muted-foreground border-border hover:border-accent hover:text-foreground hover:bg-secondary cursor-pointer"
                    }`}
                  >
                    {formatRole(role)}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </td>

        <td className="px-6 py-4 whitespace-nowrap">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all duration-300 ${
                user.status === "ACTIVE"
                  ? "bg-green-500/10 text-green-500 border-green-500/20"
                  : "bg-destructive/10 text-destructive border-destructive/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]"
              }`}
            >
              {user.status}
            </span>
        </td>

        <td className="px-6 py-4 whitespace-nowrap hidden lg:table-cell">
           <span className="text-sm text-muted-foreground">
             {user.createdBy?.name || "-"}
           </span>
        </td>

        <td className="px-6 py-4 whitespace-nowrap text-right">
          <div className="flex justify-start items-center gap-2">
            <Tooltip content="Manage Badges">
              <button
                onClick={() => setBadgeModal(true)}
                className="p-2 text-muted-foreground hover:text-accent hover:bg-accent/10 rounded-lg transition-colors cursor-pointer"
              >
                <Award className="w-4 h-4" />
              </button>
            </Tooltip>

            <Tooltip content={(isSelf || isTargetOwner || (isTargetSuperAdmin && !isOwner)) ? "Action not allowed" : (user.status === "ACTIVE" ? "Block User" : "Activate User")}>
              <button
                onClick={() => {
                  if (isSelf) {
                    toast.error("You cannot block your own account");
                    return;
                  }
                  if (isTargetOwner) {
                      toast.error("You cannot block the Owner");
                      return;
                  }
                  if (isTargetSuperAdmin && !isOwner) {
                     toast.error("You cannot block another Super Admin");
                     return;
                  }
                  updateUser({
                    status: user.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
                  })
                }}
                disabled={isSelf || isTargetOwner || (isTargetSuperAdmin && !isOwner)}
                className={`p-2 rounded-lg transition-colors ${
                    (isSelf || isTargetOwner || (isTargetSuperAdmin && !isOwner))
                    ? "text-muted-foreground/20 cursor-not-allowed"
                    : user.status === "ACTIVE" 
                    ? "text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer" 
                    : "text-muted-foreground hover:text-green-500 hover:bg-green-500/10 cursor-pointer"
                }`}
              >
                {user.status === "ACTIVE" ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
              </button>
            </Tooltip>
            
            <Tooltip content={((isTargetSuperAdmin && !isOwner) || isTargetOwner) ? "Action not allowed" : "Delete User"}>
              <button
                onClick={() => {
                  if (isSelf) {
                    setDeleteModal(true);
                    return;
                  }
                  if (isTargetOwner) {
                      toast.error("You cannot delete the Owner");
                      return;
                  }
                  if (isTargetSuperAdmin && !isOwner) {
                     toast.error("You cannot delete another Super Admin");
                     return;
                  }
                  setDeleteModal(true)
                }}
                disabled={(isTargetSuperAdmin && !isOwner) || isTargetOwner}
                className={`p-2 rounded-lg transition-colors ${
                  ((isTargetSuperAdmin && !isOwner) || isTargetOwner)
                  ? "text-muted-foreground/20 cursor-not-allowed" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                }`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </Tooltip>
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

      {/* Badge Management Modal */}
      <BadgeModal
        isOpen={badgeModal}
        onClose={() => setBadgeModal(false)}
        onSave={saveBadges}
        currentBadges={user.badges || []}
        userName={user.name}
        isOwner={isOwner}
        isLoading={updatingBadges}
      />
    </>
  );
}
