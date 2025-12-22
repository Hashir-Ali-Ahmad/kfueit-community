import ModerationTable from "@/components/posts/ModerationTable";
import RoleGuard from "@/components/RoleGuard";

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-12">
        <h1 className="text-2xl font-bold text-slate-900 mb-8">Post Moderation</h1>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <ModerationTable />
        </div>
      </div>
    </RoleGuard>
  );
}
