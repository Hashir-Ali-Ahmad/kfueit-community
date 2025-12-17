import RoleGuard from "@/components/RoleGuard";

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
      <div className="p-8">
        <h1 className="text-2xl font-semibold text-gray-800">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-gray-600">
          Manage posts, review submissions, and moderate content.
        </p>
      </div>
    </RoleGuard>
  );
}
