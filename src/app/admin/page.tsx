import ModerationTable from "@/components/posts/ModerationTable";
import RoleGuard from "@/components/RoleGuard";

export default function AdminPage() {
  return (
    <RoleGuard allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
      <div className="p-8 pt-20">
            <h1 className="text-2xl font-semibold mb-6">Post Moderation</h1>
            <ModerationTable />
          </div>
    </RoleGuard>
  );
}
