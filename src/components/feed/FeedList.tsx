"use client";

import { useEffect, useState } from "react";

export default function FeedList() {
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/feed")
      .then((res) => res.json())
      .then((data) => setPosts(data.posts));
  }, []);

  // Likes removed — hearting no longer supported

  return (
    <div className="space-y-6">
      {posts.map((post) => (
        <div
          key={post._id}
          className="bg-white border rounded-xl p-6 shadow-sm"
        >
          <p className="text-sm font-medium text-gray-500">
            {formatLabel(post.section)}
          </p>

          <p className="mt-2 text-gray-800">{post.content}</p>

          <div className="mt-4 flex items-center gap-3">
            {/* Likes removed */}
          </div>
        </div>
      ))}
    </div>
  );
}

function formatLabel(val: string | undefined) {
  if (!val) return "";
  if (val === "HELP_AND_SUPPORT") return "Help & Support";
  return val.replace(/_/g, " ");
}
