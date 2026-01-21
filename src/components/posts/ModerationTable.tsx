'use client'

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import ConfirmationModal from "@/components/ConfirmationModal";
import { 
  Check, 
  X, 
  Trash2, 
  Eye, 
  Filter, 
  Clock, 
  Tag, 
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  FileText
} from "lucide-react";
import Tooltip from "@/components/Tooltip";
import { useSocket } from "@/components/SocketContext";

interface Post {
  _id: string;
  section: string;
  content: string;
  authorName: string;
  authorEmail: string;
  createdAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  isPinned?: boolean;
}

type StatusFilter = "ALL" | "PENDING" | "APPROVED" | "REJECTED";
type CategoryFilter = "ALL" | "ANNOUNCEMENT" | "LOST_FOUND" | "HELP_AND_SUPPORT" | "HARASSMENT" | "POLL";

export default function ModerationTable() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { socket } = useSocket();

  // URL-driven states
  const currentPage = Number(searchParams.get("page")) || 1;
  const statusFilter = (searchParams.get("status") as StatusFilter) || "ALL";
  const categoryFilter = (searchParams.get("section") as CategoryFilter) || "ALL";

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    totalPosts: 0,
    totalPages: 1,
    currentPage: 1
  });
  
  const [actionModal, setActionModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<{postId?: string; action: "APPROVE" | "REJECT" | "DELETE"; post?: Post; isBatch?: boolean} | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedPosts, setSelectedPosts] = useState<Set<string>>(new Set());

  const statuses: Array<StatusFilter> = ["ALL", "PENDING", "APPROVED", "REJECTED"];
  
  // For admins and moderators, exclude HARASSMENT from available categories
  const categories: Array<CategoryFilter> = 
    (session?.user.role === "ADMIN" || session?.user.role === "MODERATOR")
      ? ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "POLL"]
      : ["ALL", "ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "HARASSMENT", "POLL"];

  const isAdminOrMod = session?.user.role === "ADMIN" || session?.user.role === "MODERATOR";
  const canModerate = session?.user.role === "MODERATOR" || session?.user.role === "SUPER_ADMIN" || session?.user.role === "OWNER";

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      setSelectedPosts(new Set()); // Reset selection on fetch
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (categoryFilter !== "ALL") {
        params.set("section", categoryFilter);
      }
      // For admins/mods, exclude harassment posts entirely
      if (isAdminOrMod && !params.has("section")) {
        params.set("excludeSection", "HARASSMENT");
      }
      
      params.set("page", currentPage.toString());
      params.set("limit", "10");

      const res = await fetch(`/api/posts?${params.toString()}`);
      const data = await res.json();
      
      if (data.success) {
        // Additional safety filter (though API handles it now with excludeSection)
        const filtered = isAdminOrMod 
          ? data.data.filter((p: Post) => p.section !== "HARASSMENT") 
          : data.data;
          
        setPosts(filtered || []);
        setPagination(data.pagination || { totalPosts: 0, totalPages: 1, currentPage: 1 });
      } else {
        setPosts([]); 
      }
    } catch (err) {
      console.error("Failed to fetch posts:", err);
      toast.error("Failed to fetch posts");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, currentPage, isAdminOrMod]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Real-time updates for Moderation/Harassment
  useEffect(() => {
    if (!socket) return;
    const handleNotification = (notif: any) => {
      // If we receive a relevant notification, refresh the table
      if (notif.type === "NEW_POST" || notif.type === "HARASSMENT_REPORT") {
          toast.info("New content received. Refreshing...");
          fetchPosts();
      }
    };

    const handlePostDeleted = (data: { postId: string }) => {
      setPosts((prev) => prev.filter((p) => p._id !== data.postId));
      setSelectedPosts(prev => {
        const next = new Set(prev);
        next.delete(data.postId);
        return next;
      });
    };

    const handlePostPinned = () => {
      fetchPosts();
    };

    const handleStatusChanged = (data: { postId: string, status: string, section: string, action?: string }) => {
      // Logic for all filters (Status and Category)
      const matchesCategory = categoryFilter === "ALL" || data.section === categoryFilter;
      const isDeleted = data.action === "DELETE";

      // 1. If deleted, ALWAYS remove
      if (isDeleted) {
        setPosts((prev) => {
          const exists = prev.some(p => p._id === data.postId);
          if (exists) {
            setPagination(p => ({ ...p, totalPosts: Math.max(0, p.totalPosts - 1) }));
            return prev.filter((p) => p._id !== data.postId);
          }
          return prev;
        });
        setSelectedPosts(prev => {
           const next = new Set(prev);
           next.delete(data.postId);
           return next;
        });
        return;
      }

      // 2. If Category doesn't match anymore, remove
      if (!matchesCategory) {
        setPosts((prev) => {
           const exists = prev.some(p => p._id === data.postId);
           if (exists) {
             setPagination(p => ({ ...p, totalPosts: Math.max(0, p.totalPosts - 1) }));
             return prev.filter((p) => p._id !== data.postId);
           }
           return prev;
        });
        setSelectedPosts(prev => {
           const next = new Set(prev);
           next.delete(data.postId);
           return next;
        });
        return;
      }

      // 3. Status Filtering Logic
      if (statusFilter === "ALL") {
         // In "ALL", we keep the post but update its status label
         setPosts((prev) => 
           prev.map((p) => 
             p._id === data.postId 
               ? { ...p, status: data.status as "PENDING" | "APPROVED" | "REJECTED" } 
               : p
           )
         );
      } else {
         // In specific filters ("PENDING", "APPROVED", etc.), if status mismatch -> Remove
         if (data.status !== statusFilter) {
            setPosts((prev) => {
              const exists = prev.some(p => p._id === data.postId);
              if (exists) {
                setPagination(p => ({ ...p, totalPosts: Math.max(0, p.totalPosts - 1) }));
                return prev.filter((p) => p._id !== data.postId);
              }
              return prev;
            });
            setSelectedPosts(prev => {
              const next = new Set(prev);
              next.delete(data.postId);
              return next;
           });
         } else {
            // This case handles if a post somehow "entered" the view? 
            // Realistically we only update existing items here.
            setPosts((prev) => 
               prev.map((p) => 
                 p._id === data.postId 
                   ? { ...p, status: data.status as "PENDING" | "APPROVED" | "REJECTED" } 
                   : p
               )
            );
         }
      }
    };

    socket.on("notification", handleNotification);
    socket.on("post-deleted", handlePostDeleted);
    socket.on("post-pinned", handlePostPinned);
    socket.on("post-status-changed", handleStatusChanged);

    return () => {
      socket.off("notification", handleNotification);
      socket.off("post-deleted", handlePostDeleted);
      socket.off("post-pinned", handlePostPinned);
      socket.off("post-status-changed", handleStatusChanged);
    };
  }, [socket, fetchPosts, statusFilter, categoryFilter]);

  // Handle URL updates
  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) params.delete(key);
      else params.set(key, value);
    });
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleStatusChange = (status: StatusFilter) => {
    updateParams({ 
      status: status === "ALL" ? null : status, 
      page: "1" 
    });
  };

  const handleCategoryChange = (category: CategoryFilter) => {
    updateParams({ 
      section: category === "ALL" ? null : category, 
      page: "1" 
    });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    updateParams({ page: newPage.toString() });
  };

  // Selection Logic
  const handleSelectAll = () => {
    if (selectedPosts.size === posts.length) {
      setSelectedPosts(new Set());
    } else {
      setSelectedPosts(new Set(posts.map(p => p._id)));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedPosts(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Derived state for disabling buttons
  const selectedPostsList = posts.filter(p => selectedPosts.has(p._id));
  const allSelectedApproved = selectedPostsList.length > 0 && selectedPostsList.every(p => p.status === "APPROVED");
  const allSelectedRejected = selectedPostsList.length > 0 && selectedPostsList.every(p => p.status === "REJECTED");

  function openActionModal(postId: string, action: "APPROVE" | "REJECT" | "DELETE", post?: Post) {
    setPendingAction({ postId, action, post });
    setActionModal(true);
  }

  function openBatchActionModal(action: "APPROVE" | "REJECT" | "DELETE") {
    setPendingAction({ action, isBatch: true });
    setActionModal(true);
  }

  async function confirmAction() {
    if (!pendingAction) return;

    setActionLoading(true);

    // BATCH ACTION
    if (pendingAction.isBatch) {
       try {
          const res = await fetch(`/api/posts/batch`, {
             method: "POST",
             headers: { "Content-Type": "application/json" },
             body: JSON.stringify({
                postIds: Array.from(selectedPosts),
                action: pendingAction.action
             })
          });

          const data = await res.json();

          if (!res.ok) {
             toast.error(data.message || "Batch action failed");
             setActionLoading(false);
             setActionModal(false);
             return;
          }

          toast.success(data.message);
          setSelectedPosts(new Set());
          await fetchPosts();
       } catch (error) {
          console.error("Batch Error:", error);
          toast.error("Batch action failed");
       } finally {
          setActionLoading(false);
          setActionModal(false);
          setPendingAction(null);
       }
       return;
    }

    // SINGLE ACTION
    const { postId, action, post } = pendingAction;

    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (!res.ok) {
        const data = await res.json();
        console.error("Failed to update post:", data.error || data.message);
        
        let errorMsg = data.error || data.message;
        if (data.message === "Forbidden" && post?.section === "HARASSMENT") {
          errorMsg = "Only Super Admins can approve or delete Harassment posts";
        }
        
        toast.error(errorMsg);
        setActionLoading(false);
        setActionModal(false);
        return;
      }

      if (action === "APPROVE") {
        toast.success("Post approved successfully");
      } else if (action === "REJECT") {
        toast.error("Post rejected");
      } else if (action === "DELETE") {
        toast.success("Post deleted successfully");
      }

      await fetchPosts();
      
      setActionLoading(false);
      setActionModal(false);
      setPendingAction(null);
    } catch (error) {
      console.error("Action error:", error);
      toast.error("An error occurred");
      setActionLoading(false);
      setActionModal(false);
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

  function formatLabel(val: string | undefined) {
    if (!val) return "";
    if (val === "HELP_AND_SUPPORT") return "Help & Support";
    if (val === "LOST_FOUND") return "Lost & Found";
    if (val === "ANNOUNCEMENT") return "Announcement";
    if (val === "HARASSMENT") return "Harassment";
    if (val === "POLL") return "Poll";
    return val;
  }

  return (
    <>
      <div className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden transition-colors">
      {/* Filter Header */}
      <div className="p-6 border-b border-border bg-secondary/50 space-y-6">
        <div className="grid gap-6 md:flex md:gap-8 justify-between items-start">
          <div className="md:flex space-y-5 gap-8">
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Filter className="w-3 h-3" /> Filter by Status
              </h3>
              <div className="flex gap-2 flex-wrap">
                {statuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    className={`px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
                      statusFilter === s
                        ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20 scale-105"
                        : "bg-card border border-border text-muted-foreground hover:border-accent hover:text-accent hover:bg-accent/5"
                    }`}
                  >
                    {s.charAt(0) + s.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                <Tag className="w-3 h-3" /> Filter by Category
              </h3>
              <div className="flex gap-2 flex-wrap">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => handleCategoryChange(c)}
                    className={`px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
                      categoryFilter === c
                        ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20 scale-105"
                        : "bg-card border border-border text-muted-foreground hover:border-accent hover:text-accent hover:bg-accent/5"
                    }`}
                  >
                    {formatLabel(c)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Bulk Action Toolbar - Appears when items are selected */}
        {selectedPosts.size > 0 && canModerate && (
             <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 bg-secondary border border-border p-3 rounded-xl">
                   <span className="text-sm font-semibold text-foreground ml-2 whitespace-nowrap">
                     {selectedPosts.size} selected
                   </span>
                   <div className="h-6 w-px bg-border hidden sm:block"></div>
                   <div className="flex items-center gap-2 flex-1 sm:flex-none justify-end w-full sm:w-auto">
                      <button
                         onClick={() => openBatchActionModal("APPROVE")}
                         disabled={allSelectedApproved}
                         className={`flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium bg-card text-green-600 border border-green-500/20 rounded-lg hover:bg-green-500/10 transition-colors shadow-sm flex-1 sm:flex-none cursor-pointer ${allSelectedApproved ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                         <Check className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Approve All</span>
                      </button>
                      <button
                         onClick={() => openBatchActionModal("REJECT")}
                         disabled={allSelectedRejected}
                         className={`flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-bold bg-white text-destructive border border-white/20 rounded-lg hover:bg-white/90 transition-all shadow-md shadow-destructive/10 flex-1 sm:flex-none cursor-pointer ${allSelectedRejected ? 'opacity-50 cursor-not-allowed' : 'active:scale-95'}`}
                      >
                         <X className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Reject All</span>
                      </button>
                      <button
                         onClick={() => openBatchActionModal("DELETE")}
                         className="flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium bg-card text-foreground border border-border rounded-lg hover:bg-secondary transition-colors shadow-sm flex-1 sm:flex-none cursor-pointer"
                      >
                         <Trash2 className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Delete All</span>
                      </button>
                   </div>
                </div>
             </div>
        )}
      </div>

      {/* Summary Info */}
      <div className="px-6 py-3 bg-secondary/50 border-b border-border flex items-center gap-4 text-xs font-medium text-muted-foreground min-h-[45px]">
        {!loading && (
          <div className="flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Total: <span className="text-foreground">{pagination.totalPosts}</span> posts found</span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto relative min-h-[400px]">
        {/* Overlay Spinner - Only when we have data and are updating */}
        {loading && posts.length > 0 && (
          <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] z-10 flex items-center justify-center">
             <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-3 border-border border-t-accent rounded-full animate-spin"></div>
                <span className="text-xs font-bold text-muted-foreground tracking-wide uppercase">Updating...</span>
             </div>
          </div>
        )}

        <table className="w-full">
          <thead className="bg-secondary/50 border-b border-border">
            <tr>
              <th className="px-6 py-4 w-[50px]">
                <input 
                  type="checkbox" 
                  className="rounded cursor-pointer border-border text-accent focus:ring-accent w-4 h-4"
                  checked={posts.length > 0 && selectedPosts.size === posts.length}
                  onChange={handleSelectAll}
                  disabled={posts.length === 0}
                />
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Author</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Category</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider w-1/3">Content</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Date</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {/* Initial Loading Skeleton */}
            {loading && posts.length === 0 ? (
               Array.from({ length: 5 }).map((_, i) => (
                 <tr key={i} className="animate-pulse">
                   <td className="px-6 py-4"><div className="w-4 h-4 bg-muted rounded"></div></td>
                   <td className="px-6 py-4 whitespace-nowrap">
                     <div className="space-y-2">
                       <div className="w-24 h-4 bg-muted rounded"></div>
                       <div className="w-32 h-3 bg-muted rounded opacity-50"></div>
                     </div>
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap"><div className="w-24 h-6 bg-muted rounded-full"></div></td>
                   <td className="px-6 py-4"><div className="w-full h-4 bg-muted rounded"></div></td>
                   <td className="px-6 py-4 whitespace-nowrap"><div className="w-24 h-3 bg-muted rounded"></div></td>
                   <td className="px-6 py-4 whitespace-nowrap"><div className="w-20 h-6 bg-muted rounded-full"></div></td>
                   <td className="px-6 py-4 whitespace-nowrap text-right"><div className="w-8 h-8 bg-muted rounded-lg ml-auto"></div></td>
                 </tr>
               ))
            )
 : posts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 bg-secondary rounded-full">
                      <Filter className="w-6 h-6 text-muted-foreground/30" />
                    </div>
                    <p>No posts found matching current filters</p>
                  </div>
                </td>
              </tr>
            ) : (
              posts.map((post) => (
                <tr key={post._id} className={`hover:bg-secondary/50 transition-colors duration-150 ${selectedPosts.has(post._id) ? "bg-accent/5" : ""}`}>
                  <td className="px-6 py-4">
                     <input 
                        type="checkbox"
                        className="rounded cursor-pointer border-border text-accent focus:ring-accent w-4 h-4"
                        checked={selectedPosts.has(post._id)}
                        onChange={() => handleSelectOne(post._id)}
                     />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-foreground">{post.authorName || "Anonymous"}</span>
                      <span className="text-xs text-muted-foreground">{post.authorEmail || "No email"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-secondary text-foreground border border-border">
                      {formatLabel(post.section)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-muted-foreground line-clamp-2 max-w-md">{post.content}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      {formatDate(post.createdAt)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border transition-all duration-300 ${
                        post.status === "PENDING"
                          ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                          : post.status === "APPROVED"
                          ? "bg-green-500/10 text-green-500 border-green-500/20"
                          : "bg-destructive/10 text-destructive border-destructive/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex justify-end items-center gap-2">
                      <Tooltip content="View Details">
                        <button
                          onClick={() => router.push(`/moderation/${post._id}`)}
                          className="p-2 text-muted-foreground hover:text-accent cursor-pointer hover:bg-accent/10 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </Tooltip>

                      {canModerate && post.status === "PENDING" && (
                        <>
                          <Tooltip content="Approve">
                            <button
                              onClick={() => openActionModal(post._id, "APPROVE", post)}
                              className="p-2 text-muted-foreground hover:text-green-600 hover:bg-green-500/10 cursor-pointer rounded-lg transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Reject">
                            <button
                              onClick={() => openActionModal(post._id, "REJECT", post)}
                              className="p-2 text-muted-foreground hover:text-destructive cursor-pointer hover:bg-destructive/10 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}

                      {canModerate && post.status === "APPROVED" && (
                        <>
                           <Tooltip content="Reject">
                            <button
                              onClick={() => openActionModal(post._id, "REJECT", post)}
                              className="p-2 text-muted-foreground hover:text-destructive cursor-pointer hover:bg-destructive/10 rounded-lg transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Delete">
                            <button
                              onClick={() => openActionModal(post._id, "DELETE", post)}
                              className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}

                      {canModerate && post.status === "REJECTED" && (
                        <>
                          <Tooltip content="Re-Approve">
                            <button
                              onClick={() => openActionModal(post._id, "APPROVE", post)}
                              className="p-2 text-muted-foreground hover:text-green-600 hover:bg-green-500/10 cursor-pointer rounded-lg transition-colors"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </Tooltip>
                          <Tooltip content="Delete">
                            <button
                              onClick={() => openActionModal(post._id, "DELETE", post)}
                              className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </Tooltip>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="p-4 border-t border-border bg-secondary/30 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Showing <span className="font-bold text-foreground">{posts.length}</span> of <span className="font-bold text-foreground">{pagination.totalPosts}</span> posts
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            className="p-2 cursor-pointer rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-muted-foreground"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          <span className="text-sm font-medium text-foreground px-2">
            Page {currentPage} of {pagination.totalPages}
          </span>

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= pagination.totalPages || loading}
            className="p-2 cursor-pointer rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-muted-foreground"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

    </div>

    {/* Confirmation Modal for Post Actions */}
    {actionModal && pendingAction && (
      <ConfirmationModal
        isOpen={actionModal}
        title={
          pendingAction.isBatch
            ? `${pendingAction.action === "APPROVE" ? "Approve" : pendingAction.action === "REJECT" ? "Reject" : "Delete"} ${selectedPosts.size} Posts?`
            : pendingAction.action === "APPROVE"
            ? "Approve Post?"
            : pendingAction.action === "REJECT"
            ? "Reject Post?"
            : "Delete Post?"
        }
        message={
          pendingAction.isBatch
            ? `Are you sure you want to ${pendingAction.action.toLowerCase()} the ${selectedPosts.size} selected posts? This action will process all selected items at once.`
            : pendingAction.action === "APPROVE"
            ? pendingAction.post?.section === "HARASSMENT"
              ? "This post will be approved and become visible to Harassment Committee & Admins."
              : "This post will be approved and become visible to all users."
            : pendingAction.action === "REJECT"
            ? "This post will be rejected and not shown to users."
            : "This post will be permanently deleted. This action cannot be undone."
        }
        isDangerous={pendingAction.action === "DELETE"}
        confirmText={
          pendingAction.isBatch 
            ? `${pendingAction.action === "DELETE" ? "Delete All" : "Confirm All"}`
            : pendingAction.action === "DELETE" ? "Delete" : "Confirm"
        }
        cancelText="Cancel"
        onConfirm={confirmAction}
        onCancel={() => {
          setActionModal(false);
          setPendingAction(null);
        }}
        isLoading={actionLoading}
      />
    )}
    </>
  );
}