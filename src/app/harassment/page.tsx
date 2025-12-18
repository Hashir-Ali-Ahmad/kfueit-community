import RoleGuard from "@/components/RoleGuard";

export default function HarassmentPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-8 pt-20">
        <h1 className="text-2xl font-semibold text-gray-800">
          Harassment Complaints
        </h1>

        <p className="mt-2 text-gray-600 max-w-2xl">
          Review anonymous harassment complaints submitted by students.
          Only Super Admins can view and approve these reports.
        </p>

        {/* Later: complaints table */}
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 p-6 text-gray-500">
          No complaints to review yet.
        </div>
      </div>
    </RoleGuard>
  );
}
