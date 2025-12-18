import RoleGuard from "@/components/RoleGuard";
import CreateUserForm from "@/components/super-admin/CreateUserForm";
import UserTable from "@/components/super-admin/UserTable";

export default function SuperAdminPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-8 space-y-8 mt-16">
        <h1 className="text-3xl font-bold text-gray-800">
          Super Admin Dashboard
        </h1>

        <CreateUserForm />
        <UserTable />
      </div>
    </RoleGuard>
  );
}
