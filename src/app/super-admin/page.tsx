import RoleGuard from "@/components/RoleGuard";
import UserTable from "@/components/super-admin/UserTable";
import Link from "next/link";

export default function SuperAdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-4 md:p-8 space-y-6 md:space-y-8 mt-16">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
              Super Admin Dashboard
            </h1>
            <p className="text-gray-600 text-sm md:text-base mt-1">
              Manage users, assign roles, and control permissions
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/super-admin/create"
              className="inline-flex items-center cursor-pointer justify-center bg-black text-white px-4 md:px-6 py-2 md:py-2.5 rounded font-medium hover:bg-gray-800 transition text-sm md:text-base"
            >
              + Create New User
            </Link>
          </div>
        </div>

        <UserTable />
      </div>
    </RoleGuard>
  );
}
