'use client'
import RoleGuard from "@/components/RoleGuard";
import { useEffect, useState } from "react";
import PostCard from "@/components/feed/PostCard";

export default function HarassmentPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [time, setTime] = useState("ALL");
  const [loading, setLoading] = useState(false);

  const times = ["ALL", "TODAY", "WEEK", "MONTH"];

  useEffect(() => {
    async function fetchHarassment() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("time", time);
        params.set("section", "HARASSMENT");

        const res = await fetch(`/api/feed?${params.toString()}`);
        const data = await res.json();
        if (data.posts && Array.isArray(data.posts)) setPosts(data.posts);
        else setPosts([]);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        console.error(err);
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    fetchHarassment();
  }, [page, time]);

  return (
    <RoleGuard allowedRoles={["SUPER_ADMIN"]}>
      <div className="p-8 pt-20">
        <h1 className="text-2xl font-semibold text-gray-800">Harassment Complaints</h1>

        <p className="mt-2 text-gray-600 max-w-2xl">
          Review anonymous harassment complaints submitted by students.
        </p>

        {/* Filters */}
        <div className="mt-6 flex items-center gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-700 mb-2">Time</p>
            <div className="flex gap-2">
              {times.map((t) => (
                <button
                  key={t}
                  onClick={() => { setPage(1); setTime(t); }}
                  className={`px-3 py-1 rounded-full cursor-pointer text-sm font-medium ${
                    time === t ? "bg-gray-700 text-white" : "bg-gray-200 text-gray-800"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="text-center py-12"><p className="text-gray-500">Loading...</p></div>
        )}

         {!loading && posts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No posts yet</p>
        </div>
        )}

        <div className="space-y-4 mt-6">
          {posts.map((p) => (
            <PostCard 
              key={p._id} 
              post={p}
              onDelete={(postId) => setPosts(posts.filter(x => x._id !== postId))}
            />
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-10">
            <button onClick={() => setPage((c) => Math.max(1, c - 1))} disabled={page === 1} className="px-3 py-1 rounded border">
              &lt;
            </button>
            <div className="px-4 py-2 rounded border">{page} / {totalPages}</div>
            <button onClick={() => setPage((c) => Math.min(totalPages, c + 1))} disabled={page === totalPages} className="px-3 py-1 rounded border">&gt;</button>
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
