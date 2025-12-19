import RoleGuard from "@/components/RoleGuard";
import CreateUserForm from "@/components/super-admin/CreateUserForm";
import UserTable from "@/components/super-admin/UserTable";

export default function SuperAdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-4 md:p-8 space-y-6 md:space-y-8 mt-16">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
            Super Admin Dashboard
          </h1>
          <p className="text-gray-600 text-sm md:text-base mt-1">
            Manage users, assign roles, and control permissions
          </p>
        </div>

        <CreateUserForm />
        <UserTable />
      </div>
    </RoleGuard>
  );
}
