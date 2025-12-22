"use client";

import { useEffect, useState } from "react";
import PostCard from "@/components/feed/PostCard";
import { RefreshCw } from "lucide-react";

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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  useEffect(() => {
    async function fetchPosts() {
      try {
        setLoading(true);
        // ... (rest of the fetch logic)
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
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 mt-16 min-h-screen bg-slate-50">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Community Feed</h1>
          <p className="text-slate-500 mt-2 text-lg">Stay updated with the latest news and discussions.</p>
        </div>
        <button
          onClick={() => setRefreshKey((prev) => prev + 1)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 hover:text-blue-600 transition-all shadow-sm cursor-pointer disabled:opacity-70 disabled:cursor-wait"
        >
          <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing..." : "Refresh Feed"}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* SIDEBAR FILTERS - Sticky on Desktop */}
        <div className="lg:col-span-1 space-y-8">
          <div className="sticky top-24 space-y-8">
            {/* CATEGORY FILTER */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <span className="w-1 h-4 bg-blue-600 rounded-full"></span>
                Categories
              </h3>
              <div className="flex flex-col gap-2">
                {sections.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setPage(1);
                      setSection(s);
                    }}
                    className={`text-left px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${
                      section === s
                        ? "bg-blue-600 text-white shadow-md shadow-blue-200"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    {formatLabel(s)}
                  </button>
                ))}
              </div>
            </div>

            {/* TIME FILTER */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                 <span className="w-1 h-4 bg-blue-600 rounded-full"></span>
                Time Period
              </h3>
              <div className="flex flex-wrap gap-2">
                {times.map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setPage(1);
                      setTime(t);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 border cursor-pointer ${
                      time === t
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MAIN FEED CONTENT */}
        <div className="lg:col-span-3">
          {/* LOADING STATE */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
              <p className="text-slate-500 font-medium">Loading community posts...</p>
            </div>
          )}

          {/* EMPTY STATE */}
          {!loading && posts.length === 0 && (
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                📭
              </div>
              <h3 className="text-lg font-bold text-slate-900">No posts found</h3>
              <p className="text-slate-500 mt-1 max-w-xs mx-auto">
                Try adjusting your filters or be the first to create a post in this category!
              </p>
            </div>
          )}

          {/* POSTS LIST */}
          <div className="space-y-6">
            {posts?.map((post) => (
              <PostCard
                key={post._id}
                post={post}
                onDelete={(postId) => setPosts(posts.filter(p => p._id !== postId))}
                onPin={() => setRefreshKey(k => k + 1)}
              />
            ))}
          </div>

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12 mb-8">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                &lt;
              </button>

              <div className="px-6 py-2 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold shadow-sm text-sm">
                Page {page} of {totalPages}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                &gt;
              </button>
            </div>
          )}
        </div>
      </div>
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
