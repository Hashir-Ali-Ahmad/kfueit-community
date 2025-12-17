"use client";

import { useEffect, useState } from "react";

const sections = ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "GRIEVANCE", "HARASSMENT"];
const times = ["ALL", "TODAY", "WEEK", "MONTH"];

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [section, setSection] = useState("ALL");
  const [time, setTime] = useState("ALL");
  const [loading, setLoading] = useState(false);
  

  useEffect(() => {
    async function fetchPosts() {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/feed?page=${page}&section=${section}&time=${time}`
        );
        const data = await res.json();
        
        console.log("Feed data:", data);
        
        if (data.posts && Array.isArray(data.posts)) {
          setPosts(data.posts);
        } else {
          console.log("No posts in data or not array");
          setPosts([]);
        }
        setTotalPages(data.totalPages || 1);
      } catch (error) {
        console.error("Failed to fetch posts:", error);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, [page, section, time]);

  

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Community Feed</h1>

      {/* CATEGORY BUTTONS */}
      <div className="mb-6">
        <p className="text-sm font-semibold text-gray-700 mb-3">Category</p>
        <div className="flex flex-wrap gap-2">
          {sections.map((s) => (
            <button
              key={s}
              onClick={() => {
                setPage(1);
                setSection(s);
              }}
              className={`px-4 py-2 rounded-full font-medium transition-all ${
                section === s
                  ? "bg-black text-white shadow-lg"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
            >
              {s.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* TIME BUTTONS */}
      <div className="mb-8">
        <p className="text-sm font-semibold text-gray-700 mb-3">Time</p>
        <div className="flex flex-wrap gap-2">
          {times.map((t) => (
            <button
              key={t}
              onClick={() => {
                setPage(1);
                setTime(t);
              }}
              className={`px-4 py-2 rounded-full font-medium transition-all ${
                time === t
                  ? "bg-blue-600 text-white shadow-lg"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* LOADING STATE */}
      {loading && (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading posts...</p>
        </div>
      )}

      {/* POSTS */}
      {!loading && posts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No posts found</p>
        </div>
      )}

      <div className="space-y-4">
        {posts?.map((post) => (
          <div
            key={post._id}
            className="border rounded-lg p-6 bg-white shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-3 py-1 rounded-full">
                  {post.section.replace("_", " ")}
                </span>
              </div>
              <span className="text-sm text-gray-500">
                {new Date(post.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric"
                })}
              </span>
            </div>

            <p className="text-gray-800 leading-relaxed text-lg">{post.content}</p>

            <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
              <div className="flex-1">
                {post.author ? (
                  <div>
                    <p className="text-sm text-gray-700">
                      by <span className="font-semibold text-gray-900">{post.author.name}</span>
                    </p>
                    <a
                      href={`mailto:${post.author.email}`}
                      className="text-sm text-blue-600 hover:text-blue-800 hover:underline break-all"
                    >
                      {post.author.email}
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 italic">Anonymous</p>
                )}
              </div>

              {/* Likes removed per request */}
            </div>
          </div>
        ))}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-10">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-4 py-2 rounded-md border transition-all ${
                page === i + 1
                  ? "bg-black text-white border-black"
                  : "bg-white text-black border-gray-300 hover:border-black"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
