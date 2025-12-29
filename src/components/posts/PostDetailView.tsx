"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ConfirmationModal";
import { useSession } from "next-auth/react";
import { 
  User, 
  Clock, 
  Mail, 
  Tag, 
  ArrowLeft, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  AlertTriangle 
} from "lucide-react";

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

    // Super admins and Owner can access all posts
    if (session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER") return true;

    // Admins and Moderators can only access HELP_AND_SUPPORT, LOST_FOUND, and ANNOUNCEMENT
    // They are restricted from HARASSMENT and POLL
    const restrictedSections = ["HARASSMENT", "POLL"];
    if (
      (session.user.role === "ADMIN" || session.user.role === "MODERATOR") &&
      !restrictedSections.includes(post.section)
    ) {
      return true;
    }

    return false;
  };

  const canApprove = (): boolean => {
    if (!post || !session) return false;

    // Super admins and Owner can approve all posts
    if (session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER") return true;

    // Admins and Moderators can approve only non-restricted sections
    const restrictedSections = ["HARASSMENT", "POLL"];
    if (
      (session.user.role === "ADMIN" || session.user.role === "MODERATOR") &&
      !restrictedSections.includes(post.section)
    ) {
      return true;
    }

    return false;
  };

  const canDelete = (): boolean => {
    if (!post || !session) return false;
    
    // Super admins and Owner can delete anything
    if (session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER") return true;
    
    // Admins and Moderators can delete posts in their allowed sections
    const restrictedSections = ["HARASSMENT", "POLL"];
    if (
      (session.user.role === "ADMIN" || session.user.role === "MODERATOR") &&
      !restrictedSections.includes(post.section)
    ) {
      return true;
    }
    
    return false;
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
      }

      router.push("/admin")
      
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
    if (val === "ANNOUNCEMENT") return "Announcement";
    if (val === "HARASSMENT") return "Harassment";
    if (val === "POLL") return "Poll";
    return val;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
      case "APPROVED":
        return "bg-green-50 text-green-700 border-green-200";
      case "REJECTED":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-24 pb-12">
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-12 flex flex-col items-center justify-center gap-4">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium">Loading post details...</p>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="p-4 bg-slate-100 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Post Not Found</h3>
        <p className="text-slate-500 mb-6">The post you are looking for does not exist or has been removed.</p>
        <button
          onClick={() => router.push("/admin")}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 cursor-pointer text-white rounded-xl hover:bg-slate-800 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Moderation
        </button>
      </div>
    );
  }

  if (!canAccess()) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="p-4 bg-red-50 rounded-full mb-4">
          <AlertTriangle className="w-8 h-8 text-red-500" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-2">Access Denied</h3>
        <p className="text-slate-500 mb-6">You don&rsquo;t have permission to view this post.</p>
        <button
          onClick={() => router.push("/admin")}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Moderation
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div>
        <button
          onClick={() => router.push("/admin")}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-900 cursor-pointer transition-colors font-medium group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Back to Moderation
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="border-b border-slate-100 p-6 sm:p-8 bg-slate-50/50">
          <div className="flex flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Post Details</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(post.status)}`}>
                  {post.status.charAt(0) + post.status.slice(1).toLowerCase()}
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-500 text-sm">
                <span className="font-mono text-xs bg-slate-200 px-1.5 py-0.5 rounded">ID: {post._id.slice(-6)}</span>
              </div>
            </div>
            
            {(canApprove() || canDelete()) && (
              <div className="flex gap-2">
                {canDelete() && (
                  <button
                    onClick={() => {
                      setPendingAction("DELETE");
                      setActionModal(true);
                    }}
                    disabled={actionLoading}
                    className="p-2.5 text-slate-400 hover:text-red-600 cursor-pointer hover:bg-red-50 rounded-xl transition-colors"
                    title="Delete Post"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-8">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-50 rounded-lg text-blue-600 shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Category</p>
                <p className="text-sm font-semibold text-slate-900">{formatLabel(post.section)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-purple-50 rounded-lg text-purple-600 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Posted On</p>
                <p className="text-sm font-semibold text-slate-900">{formatDate(post.createdAt)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 bg-orange-50 rounded-lg text-orange-600 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Author</p>
                <p className="text-sm font-semibold text-slate-900">
                  {post.isAnonymous ? "Anonymous User" : post.authorName}
                </p>
              </div>
            </div>

            {!post.isAnonymous && (
              <div className="flex items-start gap-3 sm:col-span-2 lg:col-span-1">
                <div className="p-2 bg-slate-100 rounded-lg text-slate-600 shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Email</p>
                  <p className="text-sm font-semibold text-slate-900 truncate" title={post.authorEmail}>{post.authorEmail}</p>
                </div>
              </div>
            )}
          </div>

          <div className="h-px bg-slate-100" />

          {/* Post Content */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Post Content</h3>
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
              <p className="text-slate-700 whitespace-pre-wrap leading-7 text-base">
                {post.content}
              </p>
            </div>
          </div>

          {/* Action Bar */}
          {(canApprove() || canDelete()) && (
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              {post.status === "PENDING" && canApprove() && (
                <>
                  <button
                    onClick={() => {
                      setPendingAction("APPROVE");
                      setActionModal(true);
                    }}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-200 cursor-pointer disabled:opacity-50 hover:-translate-y-0.5"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Approve Post
                  </button>
                  <button
                    onClick={() => {
                      setPendingAction("REJECT");
                      setActionModal(true);
                    }}
                    disabled={actionLoading}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl font-bold transition-all cursor-pointer disabled:opacity-50 hover:-translate-y-0.5"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject Post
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
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-white border-2 border-red-100 text-red-600 hover:bg-red-50 hover:border-red-200 rounded-xl font-bold transition-all cursor-pointer disabled:opacity-50 hover:-translate-y-0.5"
                >
                  <XCircle className="w-5 h-5" />
                  Reject Post
                </button>
              )}

              {post.status === "REJECTED" && canApprove() && (
                <button
                  onClick={() => {
                    setPendingAction("APPROVE");
                    setActionModal(true);
                  }}
                  disabled={actionLoading}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-green-200 cursor-pointer disabled:opacity-50 hover:-translate-y-0.5"
                >
                  <CheckCircle className="w-5 h-5" />
                  Re-Approve Post
                </button>
              )}
            </div>
          )}
        </div>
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
    </div>
  );
}
