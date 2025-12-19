import RoleGuard from "@/components/RoleGuard";
import CreateUserForm from "@/components/super-admin/CreateUserForm";
import Link from "next/link";

export default function CreateUserPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-4 md:p-8 space-y-6 md:space-y-8 mt-16">
        <div className="flex items-center gap-2">
          <Link
            href="/super-admin"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Dashboard
          </Link>
        </div>

        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800">
            Create New User
          </h1>
          <p className="text-gray-600 text-sm md:text-base mt-1">
            Add a new user to the system
          </p>
        </div>

        <CreateUserForm />
      </div>
    </RoleGuard>
  );
}
