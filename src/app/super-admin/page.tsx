import RoleGuard from "@/components/RoleGuard";
import UserTable from "@/components/super-admin/UserTable";
import Link from "next/link";
import { UserPlus } from "lucide-react";

export default function SuperAdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN", "OWNER"]}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 pt-24">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-slate-900">
              Super Admin Dashboard
            </h1>
            <p className="text-slate-500 text-sm sm:text-lg mt-1">
              Manage users, assign roles, and control permissions
            </p>
          </div>
          <Link
            href="/super-admin/create"
            className="inline-flex items-center gap-2 justify-center bg-slate-900 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-sm hover:shadow-md text-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create New User</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <UserTable />
        </div>
      </div>
    </RoleGuard>
  );
}
