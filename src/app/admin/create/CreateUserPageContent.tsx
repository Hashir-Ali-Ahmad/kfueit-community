"use client";

import RoleGuard from "@/components/RoleGuard";
import CreateUserForm from "@/components/admin/CreateUserForm";
import Link from "next/link";
import { UserPlus, ArrowLeft } from "lucide-react";

export default function CreateUserPageContent() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN", "OWNER"]}>
      <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 transition-colors duration-300">
        <div className="max-w-3xl mx-auto">
          {/* Back Button */}
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground font-semibold mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>

          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-card shadow-sm border border-border text-foreground mb-6 rotate-[-5deg] hover:rotate-0 transition-transform duration-300">
              <UserPlus className="w-8 h-8 text-accent" />
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-foreground tracking-tight mb-3">
              Create New User
            </h1>
            <p className="text-muted-foreground text-lg max-w-lg mx-auto">
              Add a new administrator or user to help manage the community.
            </p>
          </div>

          <CreateUserForm />
        </div>
      </div>
    </RoleGuard>
  );
}
