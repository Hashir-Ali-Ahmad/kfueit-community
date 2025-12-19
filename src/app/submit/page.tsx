import RoleGuard from "@/components/RoleGuard";

export default function SubmitPage() {
  return (
    <RoleGuard allowedRoles={["USER", "ADMIN"]}>
      <div className="p-8 max-w-3xl">
        <h1 className="text-2xl font-semibold text-gray-800">
          Submit a Post
        </h1>

        <p className="mt-2 text-gray-600">
          Submit announcements, lost & found items, or Help & Support.
          All posts require admin approval before becoming public.
        </p>

        {/* Later: submission form */}
        <div className="mt-6 rounded-lg border border-dashed border-gray-300 p-6 text-gray-500">
          Post submission form will be added here.
        </div>
      </div>
    </RoleGuard>
  );
}
