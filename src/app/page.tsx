"use client";

import { useEffect, useState, Suspense } from "react";
import PostCard from "@/components/feed/PostCard";
import { RefreshCw, Grid, Clock, Search, X, ArrowUp, ShieldCheck, CloudOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSocket } from "@/components/SocketContext";
import LoadingScreen from "@/components/LoadingScreen";
import { savePost, getAllPosts } from "@/lib/pwa/idb";

const sections = ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "POLL"];
const times = ["ALL", "TODAY", "WEEK", "MONTH"];
function PostSkeleton() {
  return (
    <div className="bg-card rounded-2xl border border-border p-6 space-y-4 animate-pulse shadow-sm">
      <div className="flex items-center gap-3">
         <div className="w-10 h-10 rounded-full bg-muted"></div>
         <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted rounded w-1/3"></div>
            <div className="h-3 bg-muted rounded w-1/4"></div>
         </div>
      </div>
      <div className="space-y-2">
         <div className="h-4 bg-muted rounded w-full"></div>
         <div className="h-4 bg-muted rounded w-5/6"></div>
         <div className="h-4 bg-muted rounded w-4/6"></div>
      </div>
      <div className="pt-4 flex items-center justify-between border-t border-border">
         <div className="h-6 bg-muted rounded w-16"></div>
         <div className="h-6 bg-muted rounded w-20"></div>
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-6">
      {[...Array(5)].map((_, i) => (
        <PostSkeleton key={i} />
      ))}
    </div>
  );
}

function FeedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Derived state from URL
  const page = Number(searchParams.get("page")) || 1;
  const section = searchParams.get("section") || "ALL";
  const time = searchParams.get("time") || "ALL";
  const search = searchParams.get("search") || "";
  const verifiedOnly = searchParams.get("verifiedOnly") === "true";

  const [posts, setPosts] = useState<any[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true); // Default to true to show skeleton on first load
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchInput, setSearchInput] = useState(search);
  const [newPostsCount, setNewPostsCount] = useState(0);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const { socket } = useSocket();

  // Listen for new posts
  useEffect(() => {
    if (!socket) return;
    const handleNewPost = (data: any) => {
      // Ignore Harassment posts on main feed
      if (data.section === "HARASSMENT") return;

      // Only show if relevant to current filter
      if (section === "ALL" || section === data.section) {
         setNewPostsCount(prev => prev + 1);
      }
    };
    socket.on("new-post", handleNewPost);

    const handlePostDeleted = (data: { postId: string }) => {
      setPosts((prev) => prev.filter((p) => p._id !== data.postId));
    };
    
    const handlePostPinned = () => {
      // Refresh the feed to handle re-sorting and unpinning of others
      setRefreshKey((prev) => prev + 1);
    };

    const handleStatusChanged = (data: { postId: string, status: string, action?: string }) => {
       // If a post currently in the feed gets REJECTED or DELETED, remove it instantly.
       // We check both status and action to be safe.
       if (data.status === "REJECTED" || data.action === "REJECT" || data.action === "DELETE") {
          setPosts((prev) => prev.filter((p) => String(p._id) !== String(data.postId)));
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
  }, [socket, section]);

  const handleShowNewPosts = () => {
    setRefreshKey(prev => prev + 1);
    setNewPostsCount(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Sync search input with URL param (e.g. on back/forward)
  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Helper to update URL
  const updateFilters = (newParams: Partial<{ page: number; section: string; time: string; search: string; verifiedOnly: boolean }>) => {
      const params = new URLSearchParams(searchParams.toString());
      if (newParams.page) params.set("page", String(newParams.page));
      if (newParams.section) params.set("section", newParams.section);
      if (newParams.time) params.set("time", newParams.time);
      if (newParams.search !== undefined) {
        if (newParams.search) params.set("search", newParams.search);
        else params.delete("search");
      }
      if (newParams.verifiedOnly !== undefined) {
        if (newParams.verifiedOnly) params.set("verifiedOnly", "true");
        else params.delete("verifiedOnly");
      }
      
      // Reset page to 1 if filters change (section or time or search or verified), unless page is explicitly set
      if ((newParams.section || newParams.time || newParams.search !== undefined || newParams.verifiedOnly !== undefined) && !newParams.page) {
          params.set("page", "1");
      }

      router.push(`/?${params.toString()}`);
  };

  // Debounce search input to update filters
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        updateFilters({ search: searchInput, page: 1 });
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Immediate update on submit (enter key)
    updateFilters({ search: searchInput, page: 1 });
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  useEffect(() => {
    async function fetchPosts() {
      try {
        setLoading(true);
        setIsOfflineMode(false);
        
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("time", time);
        if (search) params.set("search", search);
        if (verifiedOnly) params.set("verifiedOnly", "true");
        
        // If a specific section is selected, send it. If ALL, exclude harassment from public feed.
        if (section && section !== "ALL") {
          params.set("section", section);
          console.log(`[FeedPage] Fetching posts with section=${section}`);
        } else {
          params.set("section", "ALL");
          params.set("excludeHarassment", "true");
          console.log(`[FeedPage] Fetching posts with ALL sections (excluding harassment)`);
        }

        // Add cache-buster to ensure fresh data on every refreshKey change
        params.set("_v", String(Date.now()));

        const url = `/api/feed?${params.toString()}`;
        console.log(`[FeedPage] Request URL: ${url}`);
        
        const res = await fetch(url);
        const data = await res.json();
        
        console.log("Feed data:", data);
        
        if (data.posts && Array.isArray(data.posts)) {
          setPosts(data.posts);
          console.log(`[FeedPage] Set ${data.posts.length} posts`);
          
          // Cache posts to IndexedDB for offline access
          for (const post of data.posts) {
            try {
              await savePost(post);
            } catch (cacheError) {
              console.warn("[FeedPage] Failed to cache post:", cacheError);
            }
          }
        } else {
          console.log("No posts in data or not array");
          setPosts([]);
        }
        setTotalPages(data.totalPages || 1);
      } catch (error) {
        console.error("Failed to fetch posts:", error);
        
        // Offline fallback: Try to load from IndexedDB
        try {
          console.log("[FeedPage] Attempting to load cached posts...");
          const cachedPosts = await getAllPosts();
          
          if (cachedPosts.length > 0) {
            // Filter by section if not ALL
            let filteredPosts = cachedPosts;
            if (section && section !== "ALL") {
              filteredPosts = cachedPosts.filter((p) => p.section === section);
            } else {
              // Exclude harassment from ALL view
              filteredPosts = cachedPosts.filter((p) => p.section !== "HARASSMENT");
            }
            
            // Sort by createdAt descending
            filteredPosts.sort((a, b) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
            
            setPosts(filteredPosts);
            setIsOfflineMode(true);
            console.log(`[FeedPage] Loaded ${filteredPosts.length} cached posts`);
          } else {
            setPosts([]);
          }
        } catch (cacheError) {
          console.error("[FeedPage] Failed to load cached posts:", cacheError);
          setPosts([]);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchPosts();
  }, [page, section, time, search, verifiedOnly, refreshKey]);

  

  return (
    <div className="bg-background relative">
      {newPostsCount > 0 && (
        <button 
          onClick={handleShowNewPosts}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-accent text-accent-foreground px-6 py-3 rounded-full shadow-lg shadow-accent/20 flex items-center gap-2 font-bold animate-in fade-in slide-in-from-top-4 cursor-pointer hover:scale-105 hover:bg-accent/90 active:scale-95 transition-all border border-accent/20"
        >
          <ArrowUp size={20} className="animate-bounce" />
          See {newPostsCount} New Post{newPostsCount > 1 ? 's' : ''}
        </button>
      )}
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 pt-24 min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-4xl font-bold sm:font-extrabold text-foreground tracking-tight">Community Feed</h1>
          <p className="text-muted-foreground mt-2 text-lg">Stay updated with the latest news and discussions.</p>
        </div>
      </div>

      {/* Offline Mode Banner */}
      {isOfflineMode && (
        <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3">
          <CloudOff size={20} className="text-amber-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-amber-600 dark:text-amber-400">Viewing Cached Content</p>
            <p className="text-sm text-muted-foreground">You&apos;re offline. Showing previously loaded posts.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* SIDEBAR FILTERS - Sticky on Desktop */}
        <div className="lg:col-span-1 space-y-4">
          <div className="sticky top-24 space-y-3">
            {/* SEARCH */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border group/search focus-within:border-accent/40 transition-colors">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-muted-foreground group-focus-within/search:text-accent transition-colors" />
                Search
              </h3>
              <form onSubmit={handleSearchSubmit}>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search posts..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className={`w-full pl-3 py-2 bg-secondary border border-border rounded-md text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent transition-all ${
                      searchInput ? "pr-8" : "pr-8"
                    }`}
                  />
                  
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        updateFilters({ search: "", page: 1 });
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* CATEGORY FILTER */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Grid className="w-3.5 h-3.5 text-muted-foreground" />
                Categories
              </h3>
              <div className="flex flex-col gap-1.5">
                {sections.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateFilters({ section: s, page: 1 })}
                    className={`text-left px-3 py-2.5 rounded-lg text-xs font-bold transition-all duration-200 cursor-pointer ${
                      section === s
                        ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20 translate-x-1"
                        : "text-muted-foreground hover:bg-accent/5 hover:text-accent hover:translate-x-1"
                    }`}
                  >
                    {formatLabel(s)}
                  </button>
                ))}

                {/* VERIFIED TOGGLE (NESTED) */}
                <div className="mt-3 pt-3 border-t border-border">
                  <button 
                    onClick={() => updateFilters({ verifiedOnly: !verifiedOnly, page: 1 })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md border transition-all cursor-pointer ${
                      verifiedOnly 
                      ? "bg-accent/10 border-accent text-accent" 
                      : "bg-secondary border-border text-muted-foreground hover:border-accent/40"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={14} className={verifiedOnly ? "text-accent" : "text-muted-foreground"} />
                      <span className="text-xs font-bold">Verified Only</span>
                    </div>
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${verifiedOnly ? "bg-accent border-accent" : "bg-card border-border"}`}>
                       {verifiedOnly && <ShieldCheck size={10} className="text-accent-foreground" />}
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* TIME FILTER */}
            <div className="bg-card p-4 rounded-xl shadow-sm border border-border">
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                 <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                Time Period
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {times.map((t) => (
                  <button
                    key={t}
                    onClick={() => updateFilters({ time: t, page: 1 })}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-all duration-200 border cursor-pointer ${
                      time === t
                        ? "bg-accent text-accent-foreground border-accent shadow-md shadow-accent/10"
                        : "bg-card text-muted-foreground border-border hover:border-accent/40 hover:text-accent hover:bg-accent/5"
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
        <div className="lg:col-span-3 min-h-screen">
          {loading ? (
            <FeedSkeleton />
          ) : (
            <>
              {/* EMPTY STATE */}
              {posts.length === 0 ? (
                <div className="text-center py-20 bg-card rounded-3xl border border-dashed border-border">
                  <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
                    📭
                  </div>
                  <h3 className="text-lg font-bold text-foreground">No posts found</h3>
                  <p className="text-muted-foreground mt-1 max-w-xs mx-auto">
                    Try adjusting your filters or be the first to create a post in this category!
                  </p>
                </div>
              ) : (
                /* POSTS LIST */
                <div className="space-y-6">
                  {posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onDelete={(postId) => setPosts(posts.filter(p => p._id !== postId))}
                      onPin={() => setRefreshKey(k => k + 1)}
                    />
                  ))}
                </div>
              )}

              {/* PAGINATION */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-4 mt-12 mb-8">
                  <button
                    onClick={() => updateFilters({ page: Math.max(1, page - 1) })}
                    disabled={page === 1}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:bg-accent/5 hover:text-accent hover:border-accent/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shadow-sm active:scale-90"
                  >
                    &lt;
                  </button>

                  <div className="px-6 py-2 rounded-full bg-card border border-border text-foreground font-bold shadow-sm text-sm">
                    Page <span className="text-accent">{page}</span> of {totalPages}
                  </div>

                  <button
                    onClick={() => updateFilters({ page: Math.min(totalPages, page + 1) })}
                    disabled={page === totalPages}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-card border border-border text-muted-foreground hover:bg-accent/5 hover:text-accent hover:border-accent/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer shadow-sm active:scale-90"
                  >
                    &gt;
                  </button>
                </div>
              )}
            </>
          )}
        </div>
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
  if (val === "POLL") return "POLLS";
  return val.replace(/_/g, " ");
}

export default function FeedPage() {
  return (
    <Suspense fallback={<LoadingScreen message="Unfolding Community Feed..." />}>
      <FeedContent />
    </Suspense>
  );
}