"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ConfirmationModal";
import { useSession } from "next-auth/react";

interface Post {
  _id: string;
  section: string;
  content: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  isAnonymous: boolean;
}

export default function PostDetailView({ postId }: { postId: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionModal, setActionModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<"APPROVE" | "REJECT" | "DELETE" | null>(null);

  useEffect(() => {
    async function fetchPost() {
      try {
        setLoading(true);
        const res = await fetch(`/api/posts/${postId}`);
        const data = await res.json();
        
        if (!res.ok) {
          if (res.status === 403) {
            toast.error("You don't have permission to view this post");
          } else {
            toast.error("Post not found");
          }
          router.push("/admin");
          return;
        }
        
        if (data.data) {
          setPost(data.data);
        } else {
          toast.error("Post not found");
          router.push("/admin");
        }
      } catch (err) {
        console.error("Failed to fetch post:", err);
        toast.error("Failed to fetch post");
        router.push("/admin");
      } finally {
        setLoading(false);
      }
    }

    fetchPost();
  }, [postId, router]);

  const canAccess = (): boolean => {
    if (!post || !session) return false;

    // Super admins can access all posts
    if (session.user.role === "SUPER_ADMIN") return true;

    // Admins can only access HELP_AND_SUPPORT and LOST_FOUND
    if (
      session.user.role === "ADMIN" &&
      (post.section === "HELP_AND_SUPPORT" || post.section === "LOST_FOUND")
    ) {
      return true;
    }

    return false;
  };

  const canApprove = (): boolean => {
    if (!post || !session) return false;

    // Super admins can approve all posts
    if (session.user.role === "SUPER_ADMIN") return true;

    // Admins can approve only HELP_AND_SUPPORT and LOST_FOUND
    if (
      session.user.role === "ADMIN" &&
      (post.section === "HELP_AND_SUPPORT" || post.section === "LOST_FOUND")
    ) {
      return true;
    }

    return false;
  };

  const canDelete = (): boolean => {
    // Only super admins can delete
    return session?.user.role === "SUPER_ADMIN";
  };

  async function confirmAction() {
    if (!pendingAction || !post) return;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/posts/${post._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: pendingAction }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || data.message || "Action failed");
        setActionLoading(false);
        setActionModal(false);
        return;
      }

      if (pendingAction === "APPROVE") {
        toast.success("Post approved successfully");
      } else if (pendingAction === "REJECT") {
        toast.success("Post rejected");
      } else if (pendingAction === "DELETE") {
        toast.success("Post deleted successfully");
        setTimeout(() => router.push("/admin"), 1000);
        return;
      }

      // Refresh post data
      const fetchRes = await fetch(`/api/posts/${post._id}`);
      const fetchData = await fetchRes.json();
      if (fetchData.data) {
        setPost(fetchData.data);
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatLabel = (val: string) => {
    if (val === "HELP_AND_SUPPORT") return "Help & Support";
    if (val === "LOST_FOUND") return "Lost & Found";
    return val.replace(/_/g, " ");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "APPROVED":
        return "bg-green-100 text-green-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading post details...</div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="text-center text-gray-500">
        <p>Post not found</p>
        <button
          onClick={() => router.push("/admin")}
          className="mt-4 px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
        >
          Back to Moderation
        </button>
      </div>
    );
  }

  if (!canAccess()) {
    return (
      <div className="text-center text-red-600">
        <p>You don&rsquo;t have permission to view this post</p>
        <button
          onClick={() => router.push("/admin")}
          className="mt-4 px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
        >
          Back to Moderation
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
        {/* Header */}
        <div className="border-b p-6 bg-gray-50">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Post Details</h1>
              <p className="text-gray-600 text-sm">
                {post.isAnonymous ? "Anonymous Post" : `By ${post.authorName}`}
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(post.status)}`}>
              {post.status}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Post Info */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Category</p>
              <p className="text-sm font-medium text-gray-800 mt-1">{formatLabel(post.section)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Posted</p>
              <p className="text-sm font-medium text-gray-800 mt-1">{formatDate(post.createdAt)}</p>
            </div>
            {!post.isAnonymous && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Email</p>
                <p className="text-sm font-medium text-gray-800 mt-1">{post.authorEmail}</p>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t" />

          {/* Post Content */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Content</p>
            <div className="bg-gray-50 border rounded p-4">
              <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{post.content}</p>
            </div>
          </div>

          {/* Actions */}
          {(canApprove() || canDelete()) && (
            <>
              <div className="border-t pt-6">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Actions</p>
                <div className="flex gap-3 flex-wrap">
                  {post.status === "PENDING" && canApprove() && (
                    <>
                      <button
                        onClick={() => {
                          setPendingAction("APPROVE");
                          setActionModal(true);
                        }}
                        disabled={actionLoading}
                        className="px-4 py-2 cursor-pointer bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          setPendingAction("REJECT");
                          setActionModal(true);
                        }}
                        disabled={actionLoading}
                        className="px-4 py-2 cursor-pointer bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
                      >
                        Reject
                      </button>
                    </>
                  )}

                  {post.status === "APPROVED" && canApprove() && (
                    <button
                      onClick={() => {
                        setPendingAction("REJECT");
                        setActionModal(true);
                      }}
                      disabled={actionLoading}
                      className="px-4 py-2 cursor-pointer bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 text-sm font-medium"
                    >
                      Reject
                    </button>
                  )}

                  {post.status === "REJECTED" && canApprove() && (
                    <button
                      onClick={() => {
                        setPendingAction("APPROVE");
                        setActionModal(true);
                      }}
                      disabled={actionLoading}
                      className="px-4 py-2 cursor-pointer bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm font-medium"
                    >
                      Approve
                    </button>
                  )}

                  {canDelete() && (
                    <button
                      onClick={() => {
                        setPendingAction("DELETE");
                        setActionModal(true);
                      }}
                      disabled={actionLoading}
                      className="px-4 py-2 cursor-pointer bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 text-sm font-medium"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Back Button */}
      <div className="mt-6">
        <button
          onClick={() => router.push("/admin")}
          className="px-4 py-2 border rounded text-gray-700 hover:bg-gray-50 text-sm font-medium"
        >
          ← Back to Moderation
        </button>
      </div>

      {/* Confirmation Modal */}
      {actionModal && (
        <ConfirmationModal
          isOpen={actionModal}
          title={
            pendingAction === "APPROVE"
              ? "Approve Post?"
              : pendingAction === "REJECT"
              ? "Reject Post?"
              : "Delete Post?"
          }
          message={
            pendingAction === "APPROVE"
              ? "This post will be approved and become visible to all users."
              : pendingAction === "REJECT"
              ? "This post will be rejected and not shown to users."
              : "This post will be permanently deleted. This action cannot be undone."
          }
          isDangerous={pendingAction === "DELETE"}
          confirmText={pendingAction === "DELETE" ? "Delete" : "Confirm"}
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
