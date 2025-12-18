"use client";

import { useEffect, useState } from "react";

interface Post {
  _id: string;
  section: string;
  content: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export default function ModerationTable() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchPosts() {
    try {
      const res = await fetch("/api/posts?pending=true");
      const data = await res.json();
      if (data.data) {
        setPosts(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch posts:", err);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    fetchPosts();
  }, []);

  async function handleAction(id: string, action: "APPROVE" | "REJECT" | "DELETE") {
    try {
      setLoading(true);
      const res = await fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        const data = await res.json();
        console.error("Failed to update post:", data.error || data.message);
        alert(`Error: ${data.error || data.message}`);
        setLoading(false);
        return;
      }

      // Remove from list if deleted
      if (action === "DELETE") {
        setPosts((p) => p.filter((x) => x._id !== id));
      } else {
        // Refresh the list
        await fetchPosts();
      }
      setLoading(false);
    } catch (error) {
      console.error("Action error:", error);
      alert("An error occurred");
      setLoading(false);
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

  return (
    <div className="bg-white border rounded-xl overflow-hidden">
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
                  No pending posts
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post._id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm">{post.authorName || "Anonymous"}</td>
                  <td className="px-4 py-3 text-sm">{post.authorEmail || "N/A"}</td>
                  <td className="px-4 py-3 text-sm font-medium">{post.section}</td>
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
                    <div className="flex gap-2">
                      {post.status === "PENDING" ? (
                        <>
                          <button
                            onClick={() => handleAction(post._id, "APPROVE")}
                            disabled={loading}
                            className="px-3 py-1 cursor-pointer bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleAction(post._id, "REJECT")}
                            disabled={loading}
                            className="px-3 py-1 cursor-pointer bg-red-600 text-white rounded text-xs hover:bg-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      ) : post.status === "APPROVED" ? (
                        <>
                          <button
                            onClick={() => handleAction(post._id, "REJECT")}
                            disabled={loading}
                            className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                          <button
                            onClick={() => handleAction(post._id, "DELETE")}
                            disabled={loading}
                            className="px-3 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700 disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </>
                      ) : post.status === "REJECTED" ? (
                        <>
                          <button
                            onClick={() => handleAction(post._id, "APPROVE")}
                            disabled={loading}
                            className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleAction(post._id, "DELETE")}
                            disabled={loading}
                            className="px-3 py-1 bg-gray-600 text-white rounded text-xs hover:bg-gray-700 disabled:opacity-50"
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
  );
}
