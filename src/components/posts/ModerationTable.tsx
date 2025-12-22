"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ConfirmationModal from "@/components/ConfirmationModal";

interface Post {
  _id: string;
  section: string;
  content: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";
type CategoryFilter = "ALL" | "ANNOUNCEMENT" | "LOST_FOUND" | "HELP_AND_SUPPORT" | "HARASSMENT";

export default function ModerationTable() {
  const router = useRouter();
  const { data: session } = useSession();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("ALL");
  const [actionModal, setActionModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{postId: string; action: "APPROVE" | "REJECT" | "DELETE"; post?: Post} | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const statuses: Array<StatusFilter> = ["ALL", "PENDING", "APPROVED", "REJECTED"];
  
  // For admins, exclude HARASSMENT from available categories but include ANNOUNCEMENT
  const categories: Array<CategoryFilter> = 
    session?.user.role === "ADMIN"
      ? ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT"]
      : ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "HARASSMENT"];

  const isAdmin = session?.user.role === "ADMIN";
  const isSuperAdmin = session?.user.role === "SUPER_ADMIN";

  async function fetchPosts() {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (categoryFilter !== "ALL") {
        params.set("section", categoryFilter);
      }
      // For admins, exclude harassment posts entirely
      if (isAdmin && !params.has("section")) {
        params.set("excludeSection", "HARASSMENT");
      }
      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();
      if (data.data) {
        // Additional safety filter for admins to ensure no harassment posts slip through
        const filtered = isAdmin ? data.data.filter((p: Post) => p.section !== "HARASSMENT") : data.data;
        setPosts(filtered);
      }
    } catch (err) {
      console.error("Failed to fetch posts:", err);
      toast.error("Failed to fetch posts");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, categoryFilter]);

  function openActionModal(postId: string, action: "APPROVE" | "REJECT" | "DELETE", post?: Post) {
    setPendingAction({ postId, action, post });
    setActionModal(true);
  }

  async function confirmAction() {
    if (!pendingAction) return;

    const { postId, action, post } = pendingAction;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        const data = await res.json();
        console.error("Failed to update post:", data.error || data.message);
        
        // Improve error message for Harassment posts when admin tries to approve/delete
        let errorMsg = data.error || data.message;
        if (data.message === "Forbidden" && post?.section === "HARASSMENT") {
          errorMsg = "Only Super Admins can approve or delete Harassment posts";
        }
        
        toast.error(errorMsg);
        setActionLoading(false);
        setActionModal(false);
        return;
      }

      // Show success toast
      if (action === "APPROVE") {
        toast.success("Post approved successfully");
      } else if (action === "REJECT") {
        toast.error("Post rejected");
      } else if (action === "DELETE") {
        toast.success("Post deleted successfully");
      }

      // Remove from list if deleted
      if (action === "DELETE") {
        setPosts((p) => p.filter((x) => x._id !== postId));
      } else {
        // Refresh the list
        await fetchPosts();
      }
      setActionLoading(false);
      setActionModal(false);
      setPendingAction(null);
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An error occurred");
      setActionLoading(false);
      setActionModal(false);
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  function formatLabel(val: string | undefined) {
    if (!val) return "";
    if (val === "HELP_AND_SUPPORT") return "HELP & SUPPORT";
    if (val === "LOST_FOUND") return "LOST & FOUND";
    return val.replace(/_/g, " ");
  }

  return (
    <>
      <div className="bg-white border rounded-xl overflow-hidden">
      {/* Status and Category Filter Buttons */}
      <div className="p-4 border-b sm:flex sm:gap-4">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Status</h3>
          <div className="flex gap-2 flex-wrap">
            {statuses.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-4 py-2 rounded-full font-medium text-sm transition cursor-pointer ${
                  statusFilter === s
                    ? "bg-gray-900 text-white shadow-lg"
                    : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Category</h3>
          <div className="flex gap-2 flex-wrap">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategoryFilter(c)}
                className={`px-4 py-2 rounded-full font-medium transition cursor-pointer text-sm ${
                  categoryFilter === c
                    ? "bg-gray-900 text-white shadow-lg"
                    : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                }`}
              >
                {formatLabel(c)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold">Name</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Email</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Category</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Content</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Date</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
              <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {posts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  No {statusFilter !== "ALL" ? statusFilter.toLowerCase() : ""} posts
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post._id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{post.authorName || "Anonymous"}</td>
                  <td className="px-4 py-3 text-sm">{post.authorEmail || "N/A"}</td>
                  <td className="px-4 py-3 text-sm font-medium">{formatLabel(post.section)}</td>
                  <td className="px-4 py-3 text-sm">
                    <p className="max-w-xs truncate text-gray-600">{post.content}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {formatDate(post.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        post.status === "PENDING"
                          ? "bg-yellow-100 text-yellow-800"
                          : post.status === "APPROVED"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => router.push(`/admin/${post._id}`)}
                        className="px-3 py-1 cursor-pointer bg-gray-700 text-white rounded text-xs"
                      >
                        View
                      </button>
                      {post.status === "PENDING" ? (
                        <>
                          <button
                            onClick={() => openActionModal(post._id, "APPROVE", post)}
                            disabled={loading}
                            className="px-3 py-1 cursor-pointer bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openActionModal(post._id, "REJECT", post)}
                            disabled={loading}
                            className="px-3 py-1 cursor-pointer bg-red-600 text-white rounded text-xs hover:bg-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      ) : post.status === "APPROVED" ? (
                        <>
                          <button
                            onClick={() => openActionModal(post._id, "REJECT", post)}
                            disabled={loading}
                            className="px-3 py-1 bg-red-600 cursor-pointer text-white rounded text-xs hover:bg-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => openActionModal(post._id, "DELETE", post)}
                            disabled={loading}
                            className="px-3 py-1 cursor-pointer bg-gray-600 text-white rounded text-xs hover:bg-gray-700 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </>
                      ) : post.status === "REJECTED" ? (
                        <>
                          <button
                            onClick={() => openActionModal(post._id, "APPROVE", post)}
                            disabled={loading}
                            className="px-3 py-1 bg-green-600 cursor-pointer text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openActionModal(post._id, "DELETE", post)}
                            disabled={loading}
                            className="px-3 py-1 bg-gray-600 cursor-pointer text-white rounded text-xs hover:bg-gray-700 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>

    {/* Confirmation Modal for Post Actions */}
    {actionModal && pendingAction && (
      <ConfirmationModal
        isOpen={actionModal}
        title={
          pendingAction.action === "APPROVE"
            ? "Approve Post?"
            : pendingAction.action === "REJECT"
            ? "Reject Post?"
            : "Delete Post?"
        }
        message={
          pendingAction.action === "APPROVE"
            ? pendingAction.post?.section === "HARASSMENT"
              ? "This post will be approved and become visible to all admins."
              : "This post will be approved and become visible to all users."
            : pendingAction.action === "REJECT"
            ? "This post will be rejected and not shown to users."
            : "This post will be permanently deleted. This action cannot be undone."
        }
        isDangerous={pendingAction.action === "DELETE"}
        confirmText={pendingAction.action === "DELETE" ? "Delete" : "Confirm"}
        cancelText="Cancel"
        onConfirm={confirmAction}
        onCancel={() => {
          setActionModal(false);
          setPendingAction(null);
        }}
        isLoading={actionLoading}
      />
    )}
    </>
  );
}
