"use client";

import { useState, useEffect } from "react";
import { Heart, Trash2, Pin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ConfirmationModal";

interface Props {
  post: any;
  onDelete?: (postId: string) => void;
  onPin?: (postId: string) => void;
}

export default function PostCard({ post, onDelete, onPin }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(post.heartCount || 0);
  const [isLoading, setIsLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isAdmin = session?.user?.role === "ADMIN";
  const canPin = (isSuperAdmin || isAdmin) && post.status === "APPROVED";

  // Check if user has already liked this post
  useEffect(() => {
    async function checkLike() {
      try {
        const res = await fetch(`/api/reactions?postId=${post._id}`);
        if (res.ok) {
          const data = await res.json();
          setLiked(data.liked || false);
        }
      } catch (error) {
        console.error("Error checking like status:", error);
      } finally {
        setIsChecking(false);
      }
    }

    checkLike();
  }, [post._id]);

  async function toggleHeart() {
    if (isLoading || isChecking) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post._id }),
      });

      if (res.status === 401) {
        // Redirect to login if unauthorized
        router.push("/login");
        return;
      }

      if (!res.ok) {
        console.error("Failed to toggle heart");
        setIsLoading(false);
        return;
      }

      const data = await res.json();

      setLiked(data.liked);
      setCount((prev) => (data.liked ? prev + 1 : prev - 1));
    } catch (error) {
      console.error("Error toggling heart:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteClick() {
    setShowDeleteModal(true);
    setDeleteError("");
  }

  async function confirmDelete() {
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/posts/${post._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DELETE" }),
      });

      if (!res.ok) {
        const data = await res.json();
        setDeleteError(data.error || "Failed to delete post");
        setIsDeleting(false);
        return;
      }

      // Close modal and notify parent to remove from UI
      setShowDeleteModal(false);
      if (onDelete) {
        onDelete(post._id);
      }
    } catch (error) {
      console.error("Error deleting post:", error);
      setDeleteError("An error occurred while deleting the post");
    } finally {
      setIsDeleting(false);
    }
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeleteError("");
    setIsDeleting(false);
  }

  async function handlePin() {
    try {
      setIsPinning(true);
      const action = post.isPinned ? "UNPIN" : "PIN";
      console.log(`Attempting to ${action} post ${post._id}`);
      
      const res = await fetch(`/api/posts/${post._id}/pin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      console.log(`Pin API response status: ${res.status}`);
      
      if (!res.ok) {
        const data = await res.json();
        console.error("Pin error response:", data);
        toast.error(data.error || "Failed to pin post");
        setIsPinning(false);
        return;
      }

      const data = await res.json();
      console.log(`Pin API response:`, data);
      
      toast.success(action === "PIN" ? "Post pinned" : "Post unpinned");
      
      // Notify parent to refresh the feed
      if (onPin) {
        onPin(post._id);
      }
    } catch (error) {
      console.error("Pin error:", error);
      toast.error("Failed to pin post");
    } finally {
      setIsPinning(false);
    }
  }

  function formatLabel(val: string | undefined) {
    if (!val) return "";
    if (val === "HELP_AND_SUPPORT") return "HELP & SUPPORT";
    if (val === "LOST_FOUND") return "LOST & FOUND";
    return val.replace(/_/g, " ");
  }

  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm space-y-3 relative">
      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        title="Delete Post"
        message={
          deleteError
            ? deleteError
            : "Are you sure you want to delete this post? This action cannot be undone."
        }
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />

      {/* Compact action buttons - top-right */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        {isSuperAdmin && (
          <button
            onClick={handleDeleteClick}
            disabled={isDeleting}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            title="Delete post"
          >
            <Trash2 size={18} />
          </button>
        )}

        {(canPin || post.isPinned) && (
          <button
            onClick={canPin ? handlePin : undefined}
            disabled={!canPin || isPinning}
            className={`p-2 rounded-lg transition ${
              canPin
                ? post.isPinned
                  ? "text-blue-600 bg-blue-50 hover:bg-blue-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  : "text-purple-600 hover:bg-purple-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                : "text-gray-400 cursor-not-allowed"
            }`}
            title={canPin ? (post.isPinned ? "Unpin post" : "Pin post") : "Post is pinned"}
          >
            <Pin size={18} fill={post.isPinned ? "currentColor" : "none"} />
          </button>
        )}
      </div>

      {/* Author info */}
      <div className="text-xs text-gray-500">
        {post.author?.name || "Anonymous"} •{" "}
        {post.createdAt
          ? new Date(post.createdAt).toLocaleDateString()
          : "Unknown date"}
      </div>

      {/* Post content */}
      <p className="text-sm text-gray-700">{post.content}</p>

      {/* Section badge */}
      <div className="text-xs inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded">
        {formatLabel(post.section)}
      </div>

      {/* Heart button and contact */}
      <div className="flex items-center gap-2 pt-2">
        <button
          onClick={toggleHeart}
          disabled={isLoading || isChecking}
          className={`flex items-center gap-1 text-sm px-3 py-1 rounded-full transition cursor-pointer ${
            liked
              ? "bg-red-100 text-red-600"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          } disabled:opacity-50 disabled:cursor-not-allowed`}
          title={isChecking ? "Loading..." : ""}
        >
          <Heart size={16} fill={liked ? "currentColor" : "none"} />
          {count}
        </button>

        {/* Author email mailto (hide for announcements) */}
        {post.author?.email && !post.isAnonymous && post.section !== "ANNOUNCEMENT" && (
          <a
            href={`mailto:${post.author.email}`}
            className="text-xs text-blue-600 hover:underline ml-auto"
          >
            Contact Author
          </a>
        )}
      </div>
    </div>
  );
}
