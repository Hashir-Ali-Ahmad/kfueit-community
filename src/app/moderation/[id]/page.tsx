import RoleGuard from "@/components/RoleGuard";
import PostDetailView from "@/components/posts/PostDetailView";

// Prevent static pre-rendering for this protected page
export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PostDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <RoleGuard allowedRoles={["MODERATOR", "SUPER_ADMIN", "OWNER"]}>
      <div className="p-4 md:p-8 mt-16 max-w-4xl mx-auto">
        <PostDetailView postId={id} />
      </div>
    </RoleGuard>
  );
}
