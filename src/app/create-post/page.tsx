import CreatePostForm from "@/components/posts/CreatePostForm";
import RoleGuard from "@/components/RoleGuard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PenSquare } from "lucide-react";

export default async function CreatePostPage() {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role || "USER";
  const allowAnnouncement = role === "MODERATOR" || role === "ADMIN" || role === "SUPER_ADMIN" || role === "OWNER";

  return (
    <RoleGuard allowedRoles={["USER", "MODERATOR", "ADMIN", "SUPER_ADMIN", "OWNER"]}>
      <div className="min-h-screen bg-slate-50 pt-24 pb-12 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm border border-slate-200 text-slate-900 mb-6 rotate-[-5deg] hover:rotate-0 transition-transform duration-300">
              <PenSquare className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-slate-900 tracking-tight mb-3">
              Create a New Post
            </h1>
            <p className="text-slate-500 text-lg max-w-lg mx-auto">
              Share your thoughts, ask for help, or announce something important to the community.
            </p>
          </div>
          
          <CreatePostForm allowAnnouncement={allowAnnouncement} />
        </div>
      </div>
    </RoleGuard>
  );
}
