"use client";

import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";

interface Props {
  post: any;
}

export default function PostCard({ post }: Props) {
  const router = useRouter();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(post.heartCount || 0);
  const [isLoading, setIsLoading] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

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

  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm space-y-3">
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
        {post.section}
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

        {/* Author email mailto */}
        {post.author?.email && !post.isAnonymous && (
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
