"use client";

import ModerationTable from "@/components/posts/ModerationTable";
import RoleGuard from "@/components/RoleGuard";

export default function ModerationPageContent() {
  return (
    <RoleGuard allowedRoles={["MODERATOR", "SUPER_ADMIN", "OWNER"]}>
      <div className="min-h-screen bg-background pt-24 pb-24 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-foreground">Post Moderation</h1>
          <p className="text-muted-foreground text-sm sm:text-lg mt-1">
            Manage post, approve, reject or delete them!
          </p>
          <div className="bg-card rounded-2xl shadow-sm border mt-8 border-border overflow-hidden">
            <ModerationTable />
          </div>
        </div>
      </div>
    </RoleGuard>
  );
}
