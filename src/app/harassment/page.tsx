'use client'
import RoleGuard from "@/components/RoleGuard";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import PostCard from "@/components/feed/PostCard";
import { AlertTriangle, Clock, Search, X, ArrowUp } from "lucide-react";
import { useSocket } from "@/components/SocketContext";
import HarassmentChatPanel from "@/components/HarassmentChatPanel";

export default function HarassmentPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [time, setTime] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [newPostsCount, setNewPostsCount] = useState(0);
  const [chatPostId, setChatPostId] = useState<string | null>(null);
  const { socket } = useSocket();
  const searchParams = useSearchParams();
  const router = useRouter();

  const times = ["ALL", "TODAY", "WEEK", "MONTH"];

  // Check for deep-link chat param from notifications
  useEffect(() => {
    const chatParam = searchParams.get("chat");
    if (chatParam) {
      setChatPostId(chatParam);
    }
  }, [searchParams]);

  // Real-time updates
  useEffect(() => {
    if (!socket) return;
    const handleNewPost = (data: any) => {
      if (data.section === "HARASSMENT") {
        setNewPostsCount(prev => prev + 1);
      }
    };
    socket.on("new-post", handleNewPost);

    const handlePostDeleted = (data: { postId: string }) => {
      setPosts((prev) => prev.filter((p) => p._id !== data.postId));
    };

    const handlePostPinned = () => {
      setRefreshKey((prev) => prev + 1);
    };

    const handleStatusChanged = (data: { postId: string, status: string, section: string, action?: string }) => {
      if (data.section !== "HARASSMENT") return;

      // If the post is no longer APPROVED (e.g. Rejected, Deleted, or Pending), remove it
      if (data.status !== "APPROVED" || data.action === "DELETE") {
        setPosts((prev) => prev.filter((p) => String(p._id) !== String(data.postId)));
      } else {
        // If it just became APPROVED, refresh to show it
        setRefreshKey((prev) => prev + 1);
      }
    };

    socket.on("post-deleted", handlePostDeleted);
    socket.on("post-pinned", handlePostPinned);
    socket.on("post-status-changed", handleStatusChanged);

    return () => {
      socket.off("new-post", handleNewPost);
      socket.off("post-deleted", handlePostDeleted);
      socket.off("post-pinned", handlePostPinned);
      socket.off("post-status-changed", handleStatusChanged);
    };
  }, [socket]);

  const handleShowNewPosts = () => {
    setRefreshKey(prev => prev + 1);
    setNewPostsCount(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1); // Reset to page 1 on search
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    async function fetchHarassment() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("time", time);
        params.set("section", "HARASSMENT");
        if (search) params.set("search", search);
        
        // Cache-buster
        params.set("_v", String(Date.now()));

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
  }, [page, time, refreshKey, search]);

  return (
    <RoleGuard 
      allowedRoles={["SUPER_ADMIN", "OWNER"]} 
      allowedBadges={["HARASSMENT_COMMITTEE"]}
    >
      <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8 relative">
          {newPostsCount > 0 && (
            <button 
              onClick={handleShowNewPosts}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-primary text-primary-foreground px-6 py-3 rounded-full shadow-xl flex items-center gap-2 font-bold animate-in fade-in slide-in-from-top-4 cursor-pointer hover:scale-105 transition-transform border border-border"
            >
              <ArrowUp size={20} />
              See {newPostsCount} New Complaint{newPostsCount > 1 ? 's' : ''}
            </button>
          )}
          <div className="max-w-7xl mx-auto">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 bg-destructive/10 text-destructive rounded-xl">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold sm:font-extrabold text-foreground tracking-tight">
                    Harassment Complaints
                  </h1>
                </div>
                <p className="text-muted-foreground text-lg max-w-2xl leading-relaxed">
                  Review and manage anonymous harassment reports submitted by students. <br /> 
                  Strict confidentiality is required.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Filters Sidebar */}
              <div className="lg:col-span-1 space-y-6">
                 {/* SEARCH */}
                 <div className="bg-card p-6 rounded-xl shadow-sm border border-border sticky top-24">
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Search className="w-4 h-4 text-muted-foreground" />
                    Search
                  </h3>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search complaints..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      className={`w-full pl-4 py-3 bg-secondary border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-all ${
                        searchInput ? "pr-10" : "pr-10"
                      }`}
                    />
                    
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => setSearchInput("")}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer"
                      >
                        <X size={16} />
                      </button>
                    )}

                    {/* <div className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400">
                      <Search size={16} />
                    </div> */}
                  </div>
                </div>

                <div className="bg-card p-6 rounded-xl shadow-sm border border-border sticky top-64">
                  <h3 className="text-sm font-bold text-foreground uppercase tracking-wider mb-4 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    Time Period
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {times.map((t) => (
                      <button
                        key={t}
                        onClick={() => { setPage(1); setTime(t); }}
                        className={`px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 border cursor-pointer ${
                          time === t
                            ? "bg-accent text-accent-foreground border-accent shadow-md shadow-accent/20"
                            : "bg-card text-muted-foreground border-border hover:border-accent hover:text-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Complaints List */}
              <div className="lg:col-span-3 relative min-h-[600px]">
                {loading && posts.length === 0 && (
                   <div className="space-y-6">
                     {[1, 2, 3].map((i) => (
                       <div key={i} className="bg-card p-6 rounded-2xl border border-border shadow-sm animate-pulse">
                         <div className="flex justify-between items-start mb-4">
                           <div className="flex gap-3">
                             <div className="w-12 h-12 bg-muted rounded-full"></div>
                             <div className="space-y-2">
                               <div className="w-32 h-4 bg-muted rounded"></div>
                               <div className="w-24 h-3 bg-muted rounded"></div>
                             </div>
                           </div>
                           <div className="w-8 h-8 bg-muted rounded-lg"></div>
                         </div>
                         <div className="space-y-3">
                           <div className="w-full h-4 bg-muted rounded"></div>
                           <div className="w-3/4 h-4 bg-muted rounded"></div>
                           <div className="w-1/2 h-4 bg-muted rounded"></div>
                         </div>
                       </div>
                     ))}
                   </div>
                )}

                {loading && posts.length > 0 && (
                   <div className="absolute inset-0 bg-background/50 backdrop-blur-[1px] z-10 flex items-start justify-center pt-24">
                      <div className="flex items-center gap-3 px-5 py-2.5 bg-card rounded-full shadow-xl border border-border">
                        <div className="w-4 h-4 border-2 border-border border-t-accent rounded-full animate-spin"></div>
                        <span className="text-xs font-bold text-foreground tracking-wide uppercase">Updating...</span>
                      </div>
                   </div>
                )}

                {!loading && posts.length === 0 && (
                  <div className="text-center py-20 bg-card rounded-3xl border border-dashed border-border">
                    <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertTriangle className="w-8 h-8 text-muted-foreground/30" />
                    </div>
                    <h3 className="text-lg font-bold text-foreground">No complaints found</h3>
                    <p className="text-muted-foreground mt-1">
                      There are no harassment reports for this time period.
                    </p>
                  </div>
                )}

                <div className="space-y-6">
                  {posts.map((p) => (
                    <PostCard 
                      key={p._id} 
                      post={p}
                      onDelete={(postId) => setPosts(posts.filter(x => x._id !== postId))}
                      onPin={() => setRefreshKey(prev => prev + 1)}
                      onChat={(postId) => setChatPostId(postId)}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-4 mt-12">
                    <button 
                      onClick={() => setPage((c) => Math.max(1, c - 1))} 
                      disabled={page === 1} 
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:bg-secondary hover:text-foreground hover:border-accent disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      &lt;
                    </button>
                    <div className="px-6 py-2 rounded-full bg-card border border-border text-foreground font-semibold shadow-sm text-sm">
                      Page {page} of {totalPages}
                    </div>
                    <button 
                      onClick={() => setPage((c) => Math.min(totalPages, c + 1))} 
                      disabled={page === totalPages} 
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:bg-secondary hover:text-foreground hover:border-accent disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      &gt;
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Chat Panel Modal */}
        {chatPostId && (
          <HarassmentChatPanel
            postId={chatPostId}
            onClose={() => {
              setChatPostId(null);
              // Clean up URL if opened via deep link
              if (searchParams.get("chat")) {
                router.replace("/harassment", { scroll: false });
              }
            }}
          />
        )}
    </RoleGuard>
  );
}