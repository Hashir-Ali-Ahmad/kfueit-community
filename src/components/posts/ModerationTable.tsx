'use client'

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import ConfirmationModal from "@/components/ConfirmationModal";
import { 
  Check, 
  X, 
  Trash2, 
  Eye, 
  Filter, 
  Clock, 
  Tag, 
  MoreHorizontal 
} from "lucide-react";
import Tooltip from "@/components/Tooltip";

interface Post {
  _id: string;
  section: string;
  content: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  isPinned?: boolean;
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";
type CategoryFilter = "ALL" | "ANNOUNCEMENT" | "LOST_FOUND" | "HELP_AND_SUPPORT" | "HARASSMENT" | "POLL";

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
  
  // For admins and moderators, exclude HARASSMENT from available categories
  const categories: Array<CategoryFilter> = 
    (session?.user.role === "ADMIN" || session?.user.role === "MODERATOR")
      ? ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "POLL"]
      : ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "HARASSMENT", "POLL"];

  const isAdminOrMod = session?.user.role === "ADMIN" || session?.user.role === "MODERATOR";
  const canModerate = session?.user.role === "MODERATOR" || session?.user.role === "SUPER_ADMIN" || session?.user.role === "OWNER";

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
      // For admins/mods, exclude harassment posts entirely
      if (isAdminOrMod && !params.has("section")) {
        params.set("excludeSection", "HARASSMENT");
      }
      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();
      if (data.data) {
        // Additional safety filter
        const filtered = isAdminOrMod 
          ? data.data.filter((p: Post) => p.section !== "HARASSMENT") 
          : data.data;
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
    if (val === "HELP_AND_SUPPORT") return "Help & Support";
    if (val === "LOST_FOUND") return "Lost & Found";
    if (val === "ANNOUNCEMENT") return "Announcement";
    if (val === "HARASSMENT") return "Harassment";
    if (val === "POLL") return "Poll";
    return val;
  }

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Filter Header */}
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 space-y-6">
        <div className="grid gap-6 md:flex md:gap-8 ">
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Filter className="w-3 h-3" /> Filter by Status
            </h3>
            <div className="flex gap-2 flex-wrap">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    statusFilter === s
                      ? "bg-slate-900 text-white shadow-md shadow-slate-200"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Tag className="w-3 h-3" /> Filter by Category
            </h3>
            <div className="flex gap-2 flex-wrap">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategoryFilter(c)}
                  className={`px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 cursor-pointer ${
                    categoryFilter === c
                      ? "bg-slate-900 text-white shadow-md shadow-slate-200"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {formatLabel(c)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Author</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-1/3">Content</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex justify-center items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
                    Loading posts...
                  </div>
                </td>
              </tr>
            ) : posts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-slate-50 rounded-full">
                      <Filter className="w-6 h-6 text-slate-300" />
                    </div>
                    <p>No posts found matching current filters</p>
                  </div>
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post._id} className="hover:bg-slate-50/50 transition-colors duration-150">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900">{post.authorName || "Anonymous"}</span>
                      <span className="text-xs text-slate-500">{post.authorEmail || "No email"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                      {formatLabel(post.section)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-slate-600 line-clamp-2 max-w-md">{post.content}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="w-3 h-3" />
                      {formatDate(post.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        post.status === "PENDING"
                          ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                          : post.status === "APPROVED"
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-red-50 text-red-700 border-red-200"
                      }`}
                    >
                      {post.status.charAt(0) + post.status.slice(1).toLowerCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex justify-end items-center gap-2">
                      <Tooltip content="View Details">
                        <button
                          onClick={() => router.push(`/moderation/${post._id}`)}
                          className="p-2 text-slate-400 hover:text-blue-600 cursor-pointer hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </Tooltip>

                      {canModerate && post.status === "PENDING" && (
                        <>
                          <Tooltip content="Approve">
                            <button
                              onClick={() => openActionModal(post._id, "APPROVE", post)}
                              className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 cursor-pointer rounded-lg transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Reject">
                            <button
                              onClick={() => openActionModal(post._id, "REJECT", post)}
                              className="p-2 text-slate-400 hover:text-red-600 cursor-pointer hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}

                      {canModerate && post.status === "APPROVED" && (
                        <>
                           <Tooltip content="Reject">
                            <button
                              onClick={() => openActionModal(post._id, "REJECT", post)}
                              className="p-2 text-slate-400 hover:text-red-600 cursor-pointer hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Delete">
                            <button
                              onClick={() => openActionModal(post._id, "DELETE", post)}
                              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}

                      {canModerate && post.status === "REJECTED" && (
                        <>
                          <Tooltip content="Re-Approve">
                            <button
                              onClick={() => openActionModal(post._id, "APPROVE", post)}
                              className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 cursor-pointer rounded-lg transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Delete">
                            <button
                              onClick={() => openActionModal(post._id, "DELETE", post)}
                              className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}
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
