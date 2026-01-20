"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { 
  User, 
  Mail, 
  Shield, 
  Loader2, 
  UserPlus,
  CheckCircle2
} from "lucide-react";
import Tooltip from "@/components/Tooltip";

const ROLES = [
  { id: "USER", label: "Student", description: "Standard community access", icon: User },
  { id: "ADMIN", label: "Faculty", description: "Post content & announcements", icon: Shield },
  { id: "MODERATOR", label: "Moderator", description: "Filter content & manage reports", icon: Shield },
  { id: "SUPER_ADMIN", label: "Admin", description: "Full system control", icon: Shield },
];

export default function CreateUserForm() {
  const { data: session } = useSession();
  const isOwner = session?.user?.role === "OWNER";

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "USER",
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (form.name.trim().length < 3) {
      toast.error("Name must be at least 3 characters long");
      return;
    }

    const email = form.email.trim().toLowerCase();
    if (!email.endsWith("@gmail.com") && !email.endsWith("@kfueit.edu.pk")) {
      toast.error("Email must end with @gmail.com or @kfueit.edu.pk");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/super-admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!res.ok) {
        const errorMsg = json.message || "Failed to create user";
        toast.error(errorMsg);
        setLoading(false);
        return;
      }

      const userName = form.name;
      toast.success(`User ${userName} created successfully!`);
      
      setTimeout(() => {
        router.push("/admin");
      }, 500);
    } catch (err) {
      console.error("Error creating user:", err);
      toast.error("Error creating user");
      setLoading(false);
    }
  }

  return (
    <div className="bg-card rounded-3xl shadow-xl shadow-accent/5 border border-border overflow-hidden">
      <form onSubmit={handleSubmit} noValidate>
        {/* User Info Section */}
        <div className="p-6 sm:p-8 border-b border-border space-y-6">
          <label className="block text-sm font-bold text-foreground tracking-tight uppercase">
            User Details
          </label>
          
          <div className="grid gap-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground ml-1">Full Name</label>
              <Tooltip content="Enter full display name (min 3 characters)" position="top" className="w-full">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    className="w-full pl-11 pr-4 py-3 bg-secondary/50 border-2 border-border rounded-xl focus:outline-none focus:border-accent/40 focus:ring-4 focus:ring-accent/5 transition-all text-foreground"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                  <User className="w-5 h-5 text-muted-foreground absolute left-4 top-3.5" />
                </div>
              </Tooltip>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground ml-1">University Email</label>
              <Tooltip content="Must end with @gmail.com or @kfueit.edu.pk" position="top" className="w-full">
                <div className="relative">
                  <input
                    type="email"
                    placeholder="e.g. user@kfueit.edu.pk"
                    className="w-full pl-11 pr-4 py-3 bg-secondary/50 border-2 border-border rounded-xl focus:outline-none focus:border-accent/40 focus:ring-4 focus:ring-accent/5 transition-all text-foreground"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                  <Mail className="w-5 h-5 text-muted-foreground absolute left-4 top-3.5" />
                </div>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Role Selection Section */}
        <div className="p-6 sm:p-8 border-b border-border">
          <label className="block text-sm font-bold text-foreground mb-4 tracking-tight uppercase">
            Assign Role
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = form.role === role.id;
              const isSuperAdmin = role.id === "SUPER_ADMIN";

              return (
                <Tooltip 
                  key={role.id} 
                  content={(isSuperAdmin && !isOwner) ? "Only Owner can create Super Admin accounts" : role.description}
                  className="w-full h-full"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isSuperAdmin && !isOwner) {
                        toast.error("Only the Owner can create Super Admin accounts");
                        return;
                      }
                      setForm({ ...form, role: role.id });
                    }}
                    disabled={isSuperAdmin && !isOwner}
                    className={`flex flex-col items-start gap-2 p-4 rounded-xl border-2 transition-all duration-200 text-left relative group w-full h-full ${
                      isSelected
                        ? "border-accent bg-accent/5 ring-2 ring-offset-2 ring-accent/10 cursor-pointer"
                        : (isSuperAdmin && !isOwner)
                        ? "border-border/50 bg-secondary/50 opacity-50 cursor-not-allowed"
                        : "border-border hover:border-accent/40 hover:bg-secondary cursor-pointer"
                    }`}
                  >
                    <div className={`p-2 rounded-lg bg-card shadow-sm ${isSelected ? "text-accent" : "text-muted-foreground group-hover:text-foreground"}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <span className={`font-bold block text-sm ${isSelected ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>
                        {role.label}
                      </span>
                      <span className="text-[10px] text-muted-foreground/60 font-medium">{role.description}</span>
                    </div>
                    {isSelected && (
                      <CheckCircle2 className="w-4 h-4 text-accent absolute top-4 right-4" />
                    )}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 sm:p-8 flex items-center justify-end gap-4 bg-secondary/30">
          <button
            type="button"
            onClick={() => router.back()}
            disabled={loading}
            className="px-6 py-3 rounded-xl text-muted-foreground font-bold hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer border border-border"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !form.name.trim() || !form.email.trim()}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-accent/20 hover:shadow-xl hover:-translate-y-0.5 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Creating...</span>
              </>
            ) : (
              <>
                <span>Create User</span>
                <UserPlus size={18} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}