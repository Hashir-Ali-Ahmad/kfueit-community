"use client";

import RoleGuard from "@/components/RoleGuard";
import UserTable from "@/components/admin/UserTable";
import Link from "next/link";
import { UserPlus } from "lucide-react";

export default function SuperAdminPageContent() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN", "OWNER"]}>
      <div className="min-h-screen bg-background pt-24 pb-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-foreground">
                Admin Dashboard
              </h1>
              <p className="text-muted-foreground text-sm sm:text-lg mt-1">
                Manage users, assign roles, and control permissions
              </p>
            </div>
            <Link
              href="/admin/create"
              className="inline-flex items-center gap-2 justify-center bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-medium hover:opacity-90 transition-all shadow-sm hover:shadow-md text-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create New User</span>
            </Link>
          </div>

          <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
            <UserTable />
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
