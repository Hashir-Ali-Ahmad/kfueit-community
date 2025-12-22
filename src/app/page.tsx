"use client";

import { useEffect, useState } from "react";
import PostCard from "@/components/feed/PostCard";

const sections = ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT"];
const times = ["ALL", "TODAY", "WEEK", "MONTH"];

export default function FeedPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [section, setSection] = useState("ALL");
  const [time, setTime] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    async function fetchPosts() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("time", time);
        
        // If a specific section is selected, send it. If ALL, exclude harassment from public feed.
        if (section && section !== "ALL") {
          params.set("section", section);
          console.log(`[FeedPage] Fetching posts with section=${section}`);
        } else {
          params.set("section", "ALL");
          params.set("excludeHarassment", "true");
          console.log(`[FeedPage] Fetching posts with ALL sections (excluding harassment)`);
        }

        const url = `/api/feed?${params.toString()}`;
        console.log(`[FeedPage] Request URL: ${url}`);
        
        const res = await fetch(url);
        const data = await res.json();
        
        console.log("Feed data:", data);
        
        if (data.posts && Array.isArray(data.posts)) {
          setPosts(data.posts);
          console.log(`[FeedPage] Set ${data.posts.length} posts`);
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
  }, [page, section, time, refreshKey]);

  

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 mt-16">
      <h1 className="text-3xl font-bold mb-8 text-slate-900">Community Feed</h1>

      {/* Making Stick at top */}
      <div className="sticky z-30 top-16 bg-white/80 backdrop-blur-sm py-4 mb-6 w-full lg:flex lg:items-end gap-6 border-b border-slate-100">

      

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
              className={`px-4 py-2 rounded-full font-medium transition-all cursor-pointer ${
                section === s
                  ? "bg-black text-white shadow-lg"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
            >
              {formatLabel(s)}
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
              className={`px-4 py-2 rounded-full font-medium transition-all cursor-pointer ${
                time === t
                  ? "bg-gray-700 text-white shadow-lg"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Ending Stick at top */}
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
          <PostCard 
            key={post._id} 
            post={post}
            onDelete={(postId) => setPosts(posts.filter(p => p._id !== postId))}
            onPin={() => {
              // Refresh posts by incrementing refreshKey
              setRefreshKey(k => k + 1);
            }}
          />
        ))}
      </div>

      {/* PAGINATION */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-10">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-md border bg-white text-black border-gray-300 hover:border-black disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            &lt;
          </button>

          <div className="px-4 py-2 rounded-md border bg-white text-black border-gray-300">
            {page} / {totalPages}
          </div>

          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-md border bg-white text-black border-gray-300 hover:border-black disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            &gt;
          </button>
        </div>
      )}
    </div>
  );
}

function formatLabel(val: string | undefined) {
  if (!val) return "";
  if (val === "HELP_AND_SUPPORT") return "HELP & SUPPORT";
  if (val === "LOST_FOUND") return "LOST & FOUND";
  if (val === "ANNOUNCEMENT") return "ANNOUNCEMENTS";
  return val.replace(/_/g, " ");
}
