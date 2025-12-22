import CreatePostForm from "@/components/posts/CreatePostForm";
import RoleGuard from "@/components/RoleGuard";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function CreatePostPage() {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role || "USER";
  const allowAnnouncement = role === "ADMIN" || role === "SUPER_ADMIN";

  return (
    <RoleGuard allowedRoles={["USER","ADMIN", "SUPER_ADMIN"]}>

    <div className="max-w-2xl mx-auto pt-20 px-4 sm:px-6">
      <h1 className="text-2xl font-semibold mb-6">Create Post</h1>
      <CreatePostForm allowAnnouncement={allowAnnouncement} />
    </div>
    </RoleGuard>
  );
}
