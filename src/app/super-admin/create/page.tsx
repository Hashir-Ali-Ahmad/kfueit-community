import RoleGuard from "@/components/RoleGuard";
import CreateUserForm from "@/components/super-admin/CreateUserForm";
import Link from "next/link";
import { UserPlus, ArrowLeft } from "lucide-react";

export default function CreateUserPage() {
  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN", "OWNER"]}>
      <div className="min-h-screen bg-slate-50 pt-24 pb-12 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          {/* Back Button */}
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-semibold mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </Link>

          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm border border-slate-200 text-slate-900 mb-6 rotate-[-5deg] hover:rotate-0 transition-transform duration-300">
              <UserPlus className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-slate-900 tracking-tight mb-3">
              Create New User
            </h1>
            <p className="text-slate-500 text-lg max-w-lg mx-auto">
              Add a new administrator or user to help manage the community.
            </p>
          </div>

          <CreateUserForm />
        </div>
      </div>
    </RoleGuard>
  );
}
