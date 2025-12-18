import CreatePostForm from "@/components/posts/CreatePostForm";
import RoleGuard from "@/components/RoleGuard";

export default function CreatePostPage() {
  return (
    <RoleGuard allowedRoles={["USER","ADMIN", "SUPER_ADMIN"]}>

    <div className="max-w-2xl mx-auto pt-20">
      <h1 className="text-2xl font-semibold mb-6">Create Post</h1>
      <CreatePostForm />
    </div>
    </RoleGuard>
  );
}
