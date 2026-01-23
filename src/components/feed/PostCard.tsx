"use client";

import { useState, useEffect } from "react";
import { Heart, Trash2, Pin, CheckCircle2, MessageCircle, Sparkles, Loader2, Calendar, MapPin, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ConfirmationModal";
import Tooltip from "@/components/Tooltip";
import { useSocket } from "@/components/SocketContext";

interface Props {
  post: any;
  onDelete?: (postId: string) => void;
  onPin?: (postId: string) => void;
  onChat?: (postId: string) => void;
  hidePin?: boolean;
}

export default function PostCard({ post, onDelete, onPin, onChat, hidePin }: Props) {
  const router = useRouter();
  const { data: session } = useSession();
  const { socket } = useSocket();
  const [liked, setLiked] = useState(!!post.isLiked);
  const [count, setCount] = useState<number>(post.heartCount || 0);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPinning, setIsPinning] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [eventData, setEventData] = useState<any>(null);
  const [isCheckingEvent, setIsCheckingEvent] = useState(false);

  // Poll State
  const [hasVoted, setHasVoted] = useState(!!post.hasVoted);
  const [votedOption, setVotedOption] = useState<number | null>(post.votedOption ?? null);
  const [pollOptions, setPollOptions] = useState(post.pollOptions || []);
  const [isVoting, setIsVoting] = useState(false);

  // Listen for real-time poll updates
  useEffect(() => {
    if (!socket) return;

    const handlePollUpdate = (data: any) => {
      if (data.postId === post._id) {
        setPollOptions(data.pollOptions);
      }
    };
    
    const handleReactionUpdate = (data: any) => {
      if (data.postId === post._id) {
         setCount(data.heartCount);
      }
    }

    if (post.type === "POLL") {
        socket.on("poll-updated", handlePollUpdate);
    }
    socket.on("reaction-updated", handleReactionUpdate);

    return () => {
      socket.off("poll-updated", handlePollUpdate);
      socket.off("reaction-updated", handleReactionUpdate);
    };
  }, [socket, post._id, post.type]);

  // Automatic Event Detection
  useEffect(() => {
    // Only auto-check for specific categories to save API costs
    const relevantCategories = ["ANNOUNCEMENT", "ACADEMIC", "EVENT", "GENERAL", "POLL"];
    if (!relevantCategories.includes(post.section)) return;
    if (!post.content || post.content.length < 30) return;

    const checkEvent = async () => {
      setIsCheckingEvent(true);
      try {
        const response = await fetch("/api/ai/suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            content: post.content, 
            mode: "EXTRACT_EVENT" 
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.isEvent && data.eventDetails) {
            setEventData(data.eventDetails);
          }
        }
      } catch (error) {
        console.error("Event extraction error:", error);
      } finally {
        setIsCheckingEvent(false);
      }
    };

    checkEvent();
  }, [post._id, post.content, post.section]);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "OWNER";
  const isModerator = session?.user?.role === "MODERATOR";
  const canPin = (isSuperAdmin || isModerator) && post.status === "APPROVED";

  const displayName = post.authorName ? post.authorName.split(" ")[0] : "Anonymous";
  const contentThreshold = 250;
  const isLongContent = post.content?.length > contentThreshold;
  const displayContent = isExpanded || !isLongContent 
    ? post.content 
    : post.content.substring(0, contentThreshold) + "...";

  async function toggleHeart() {
    if (isLoading) return;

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
      if (typeof data.newHeartCount === 'number') {
        setCount(data.newHeartCount);
      } else {
        // Fallback (shouldn't happen with new API)
        setCount((prev) => (data.liked ? prev + 1 : prev - 1));
      }
      
      if (data.liked) {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 600);
      }
    } catch (error) {
      console.error("Error toggling heart:", error);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleVote(index: number) {
    if (isVoting || hasVoted) return;

    if (!session) {
      router.push("/login");
      return;
    }

    setIsVoting(true);
    try {
      const res = await fetch(`/api/posts/${post._id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionIndex: index }),
      });

      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to vote");
        setIsVoting(false);
        return;
      }

      const data = await res.json();
      setHasVoted(true);
      setVotedOption(index);
      // Update poll options count locally
      const newOptions = [...pollOptions];
      newOptions[index].voteCount += 1;
      setPollOptions(newOptions);
      toast.success("Vote recorded!");
    } catch (error) {
      console.error("Vote error:", error);
      toast.error("An error occurred");
    } finally {
      setIsVoting(false);
    }
  }

  async function handleDeleteClick() {
    setShowDeleteModal(true);
    setDeleteError("");
  }

  async function confirmDelete() {
    setIsDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/posts/${post._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "DELETE" }),
      });

      if (!res.ok) {
        const data = await res.json();
        setDeleteError(data.error || "Failed to delete post");
        setIsDeleting(false);
        return;
      }

      // Close modal and notify parent to remove from UI
      setShowDeleteModal(false);
      toast.success("Post deleted successfully");
      if (onDelete) {
        onDelete(post._id);
      }
    } catch (error) {
      console.error("Error deleting post:", error);
      setDeleteError("An error occurred while deleting the post");
    } finally {
      setIsDeleting(false);
    }
  }

  function cancelDelete() {
    setShowDeleteModal(false);
    setDeleteError("");
    setIsDeleting(false);
  }

  async function handlePin() {
    try {
      setIsPinning(true);
      const action = post.isPinned ? "UNPIN" : "PIN";
      console.log(`Attempting to ${action} post ${post._id}`);
      
      const res = await fetch(`/api/posts/${post._id}/pin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      console.log(`Pin API response status: ${res.status}`);
      
      if (!res.ok) {
        const data = await res.json();
        console.error("Pin error response:", data);
        toast.error(data.error || "Failed to pin post");
        setIsPinning(false);
        return;
      }

      const data = await res.json();
      console.log(`Pin API response:`, data);
      
      toast.success(action === "PIN" ? "Post pinned" : "Post unpinned");
      
      // Notify parent to refresh the feed
      if (onPin) {
        onPin(post._id);
      }
    } catch (error) {
      console.error("Pin error:", error);
      toast.error("Failed to pin post");
    } finally {
      setIsPinning(false);
    }
  }
  
  async function fetchSummary() {
    if (isSummarizing || summary) return;
    
    setIsSummarizing(true);
    try {
      const response = await fetch("/api/ai/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          content: post.content, 
          mode: "SUMMARIZE" 
        }),
      });

      if (!response.ok) throw new Error("Failed to fetch summary");
      
      const data = await response.json();
      if (data.summary) {
        setSummary(data.summary);
      } else {
        toast.error("AI couldn't generate a summary");
      }
    } catch (error) {
      console.error("Summarization error:", error);
      toast.error("Failed to summarize post");
    } finally {
      setIsSummarizing(false);
    }
  }

  function generateGoogleCalendarLink(event: any) {
    const title = encodeURIComponent(event.title);
    const details = encodeURIComponent(event.description || "");
    const location = encodeURIComponent(event.location || "");
    
    // Format date for Google Calendar: YYYYMMDD
    const dateStr = event.date.replace(/-/g, "");
    // Default to start/end on same day if time is missing
    const timeStr = event.time ? event.time.replace(/:/g, "") + "00" : "";
    
    const dates = timeStr ? `${dateStr}T${timeStr}/${dateStr}T${timeStr}` : `${dateStr}/${dateStr}`;
    
    return `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&location=${location}&dates=${dates}`;
  }

  function formatLabel(val: string | undefined) {
    if (!val) return "";
    if (val === "HELP_AND_SUPPORT") return "HELP & SUPPORT";
    if (val === "LOST_FOUND") return "LOST & FOUND";
    return val.replace(/_/g, " ");
  }

  function formatBadge(badge: string) {
    switch(badge) {
      case "TEACHING_ASSISTANT": return "TA";
      case "VISITING_FACULTY": return "Visiting";
      case "LECTURER": return "Lecturer";
      case "ASSISTANT_PROFESSOR": return "Asst. Prof";
      case "PROFESSOR": return "Professor";
      case "HOD": return "HoD";
      case "HARASSMENT_COMMITTEE": return "Committee";
      default: return badge.replace("_", " ");
    }
  }

  const totalVotes = pollOptions.reduce((acc: number, curr: any) => acc + (curr.voteCount || 0), 0);

  return (
    <div className="group bg-card rounded-xl p-6 shadow-sm border border-border hover:shadow-md transition-all duration-300 relative">
      {post.isPinned && (
        <div className="absolute top-0 right-0 bg-accent/10 text-accent text-xs font-bold px-3 py-1 rounded-bl-xl flex items-center gap-1">
          <Pin size={12} fill="currentColor" />
          Pinned
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={showDeleteModal}
        title="Delete Post"
        message={
          deleteError
            ? deleteError
            : "Are you sure you want to delete this post? This action cannot be undone."
        }
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous={true}
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onCancel={cancelDelete}
      />

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex flex-col">
          <h3 className="font-bold text-foreground leading-tight flex flex-wrap items-center gap-2">
            {displayName}
            {/* Badges - Show only 1st and +N for others */}
            {!post.isAnonymous && post.authorBadges && post.authorBadges.length > 0 && (
              <div className="flex items-center gap-1.5 select-none">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/10 text-accent border border-accent/20 shadow-sm">
                  <CheckCircle2 size={10} className="text-accent" />
                  {formatBadge(post.authorBadges[0])}
                </span>
                
                {post.authorBadges.length > 1 && (
                  <div className="relative group/tooltip">
                    <span className="flex items-center justify-center min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground border border-border cursor-help hover:bg-accent/10 hover:text-accent hover:border-accent/20 transition-all duration-200">
                      +{post.authorBadges.length - 1}
                    </span>
                    
                    {/* Tooltip */}
                    <div className="absolute bottom-full left-0 mb-2.5 hidden group-hover/tooltip:block w-max bg-foreground text-background text-[10px] p-2.5 rounded-xl shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-1 duration-200">
                      {/* Arrow */}
                      <div className="absolute -bottom-1 left-2 w-2.5 h-2.5 bg-foreground rotate-45"></div>
                      
                      {/* Content */}
                      <div className="flex flex-col gap-1.5 relative z-10">
                        {post.authorBadges.slice(1).map((badge: string) => (
                          <div key={badge} className="flex items-center gap-1.5 whitespace-nowrap px-1">
                            <CheckCircle2 size={10} className="text-accent" />
                            <span className="font-medium uppercase tracking-wide">{formatBadge(badge)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </h3>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
            <span>{post.createdAt ? new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : "Unknown date"}</span>
            <span className="w-1 h-1 rounded-full bg-border"></span>
            <span className={`px-2 py-0.5 rounded block w-fit text-[10px] font-bold tracking-wide uppercase border ${
              post.section === "ANNOUNCEMENT" ? "bg-purple-500/10 text-purple-500 border-purple-500/20" :
              post.section === "LOST_FOUND" ? "bg-orange-500/10 text-orange-500 border-orange-500/20" :
              post.section === "HELP_AND_SUPPORT" ? "bg-green-500/10 text-green-500 border-green-500/20" :
              "bg-secondary text-muted-foreground border-border"
            }`}>
              {formatLabel(post.section)}
            </span>
          </div>
        </div>

        {/* Action Menu (Top Right) */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {!hidePin && (canPin || (isSuperAdmin && post.isPinned)) && (
             <Tooltip content={post.isPinned ? "Unpin Post" : "Pin Post"}>
               <button
                onClick={canPin ? handlePin : undefined}
                disabled={!canPin || isPinning}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  post.isPinned
                    ? "text-accent bg-accent/10 hover:bg-accent/20"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Pin size={18} fill={post.isPinned ? "currentColor" : "none"} />
              </button>
            </Tooltip>
          )}
          
          {(isSuperAdmin || (isModerator && post.section !== "HARASSMENT")) && (
            <Tooltip content="Delete Post">
              <button
                onClick={handleDeleteClick}
                disabled={isDeleting}
                className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            </Tooltip>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="mb-5">
        <p className="text-foreground/90 text-base leading-relaxed whitespace-pre-wrap">
          {displayContent}
        </p>
        {isLongContent && (
          <div className="flex items-center gap-3 mt-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-accent font-bold hover:opacity-80 transition-opacity cursor-pointer underline decoration-accent/30 underline-offset-4 text-sm"
            >
              {isExpanded ? "Show Less" : "Read More"}
            </button>
            <button
              onClick={fetchSummary}
              disabled={isSummarizing}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                summary 
                  ? "bg-accent/10 text-accent border border-accent/20" 
                  : "bg-secondary text-muted-foreground hover:bg-accent/10 hover:text-accent border border-transparent hover:border-accent/20"
              }`}
            >
              {isSummarizing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
              {summary ? "Summarized" : "Summarize with AI"}
            </button>
          </div>
        )}
      </div>

      {/* AI Summary Display */}
      {summary && (
        <div className="mb-5 p-4 bg-accent/5 border border-accent/10 rounded-xl relative animate-in slide-in-from-left-2 duration-300">
           <div className="absolute top-2 right-4 flex items-center gap-1.5">
             <Sparkles size={12} className="text-accent" />
             <span className="text-[10px] font-bold text-accent uppercase tracking-widest">AI Summary</span>
           </div>
           <div className="mt-2 text-sm text-foreground/80 leading-relaxed font-medium">
              {summary.split('\n').map((line, i) => (
                <div key={i} className="mb-1">{line}</div>
              ))}
           </div>
        </div>
      )}

      {/* AI Event Details Display */}
      {eventData && (
        <div className="mb-5 p-4 bg-accent/5 border border-accent/10 rounded-xl relative animate-in zoom-in-95 duration-300">
           <div className="absolute top-2 right-4 flex items-center gap-1.5">
             <Calendar size={12} className="text-accent" />
             <span className="text-[10px] font-bold text-accent uppercase tracking-widest">Event Detected</span>
           </div>
           
           <div className="mt-1">
             <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
               {eventData.title}
             </h4>
             
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs text-muted-foreground">
               <div className="flex items-center gap-2">
                 <Calendar size={14} className="text-accent/60" />
                 <span>{eventData.date} {eventData.time && `@ ${eventData.time}`}</span>
               </div>
               {eventData.location && (
                 <div className="flex items-center gap-2">
                   <MapPin size={14} className="text-accent/60" />
                   <span className="truncate">{eventData.location}</span>
                 </div>
               )}
             </div>

             {eventData.description && (
               <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed italic border-l-2 border-accent/20 pl-3">
                 "{eventData.description}"
               </p>
             )}

             <a
               href={generateGoogleCalendarLink(eventData)}
               target="_blank"
               rel="noopener noreferrer"
               className="mt-4 w-full sm:w-fit flex items-center justify-center gap-2 px-4 py-2 bg-accent text-white rounded-lg text-xs font-bold hover:bg-accent/80 transition-all shadow-sm shadow-accent/10 cursor-pointer"
             >
               <Calendar size={14} />
               Add to Google Calendar
             </a>
           </div>
        </div>
      )}
      {post.type === "POLL" && (
        <div className="mb-5 space-y-2">
          {pollOptions.map((option: any, index: number) => {
            const percentage = totalVotes > 0 ? Math.round((option.voteCount / totalVotes) * 100) : 0;
            const isSelected = votedOption === index;

            return (
              <div key={index} className="relative group">
                {hasVoted ? (
                  // Result View
                  <div className={`relative h-10 w-full rounded-md overflow-hidden bg-secondary border ${isSelected ? "border-accent/30" : "border-transparent"}`}>
                    <div 
                      className={`absolute top-0 left-0 h-full transition-all duration-500 ease-out ${
                        isSelected ? "bg-accent/20" : "bg-muted"
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-between px-4">
                      <span className={`text-sm font-medium z-10 flex items-center gap-2 ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>
                        {option.text}
                        {isSelected && <CheckCircle2 size={14} className="text-accent animate-in zoom-in duration-300" />}
                      </span>
                      <span className="text-sm font-bold text-foreground z-10">{percentage}%</span>
                    </div>
                  </div>
                ) : (
                  // Voting View
                  <button
                    onClick={() => handleVote(index)}
                    disabled={isVoting}
                    className="w-full text-left p-3 rounded-md border border-border hover:border-accent/40 hover:bg-accent/5 hover:translate-x-1 transition-all text-foreground text-sm font-bold cursor-pointer"
                  >
                    {option.text}
                  </button>
                )}
              </div>
            );
          })}
          <div className="text-xs text-muted-foreground font-medium px-1 mt-1">
            {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
          </div>
        </div>
      )}

      {/* Footer / Actions */}
      <div className="flex items-center justify-between gap-2 pt-4 border-t border-border flex-wrap sm:flex-nowrap">
        <button
          onClick={toggleHeart}
          disabled={isLoading}
          className={`group relative flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
            liked
              ? "bg-destructive/10 text-destructive shadow-[0_0_12px_rgba(239,68,68,0.15)]"
              : "text-muted-foreground hover:bg-secondary hover:text-destructive"
          }`}
        >
          {/* Particles */}
          {isAnimating && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              {[...Array(6)].map((_, i) => {
                const angle = (i * 60) * (Math.PI / 180);
                const x = Math.cos(angle) * 30;
                const y = Math.sin(angle) * 30;
                return (
                  <div
                    key={i}
                    className="absolute w-1.5 h-1.5 bg-red-500 rounded-full animate-particle"
                    style={{
                      "--tw-translate-x": `${x}px`,
                      "--tw-translate-y": `${y}px`,
                    } as React.CSSProperties}
                  />
                );
              })}
            </div>
          )}

          <Heart 
            size={18} 
            className={`transition-all duration-300 ${liked ? "fill-current" : "group-hover:scale-110"} ${isAnimating ? "animate-heart-pop" : ""}`} 
            fill={liked ? "currentColor" : "none"} 
          />
          <span className="font-semibold text-xs sm:text-sm">{count}</span>
        </button>
{/* Buttons for contact and discussion */}
        <div className="flex gap-1.5 sm:gap-2">


        {/* Chat Discussion Button - Only for Harassment */}
        {post.section === "HARASSMENT" && onChat && (
          <button
            onClick={() => onChat(post._id)}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-accent text-accent-foreground rounded-full text-[10px] sm:text-xs font-bold hover:bg-accent/90 hover:scale-105 active:scale-95 transition-all shadow-md shadow-accent/10 cursor-pointer whitespace-nowrap"
          >
            <MessageCircle size={14} />
            Discussion
          </button>
        )}

         {/* Author email mailto (hide for announcements) */}
         {session && post.authorEmail && post.authorEmail !== "N/A" && !post.isAnonymous && post.section !== "ANNOUNCEMENT" && post.section !== "POLL" && (
          <a
  href={`mailto:${post.authorEmail}`}
  className="group flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 
             border bg-accent text-accent-foreground border-accent/20 rounded-full
             text-[10px] sm:text-xs font-bold
             shadow-md shadow-accent/10 transition-all duration-200
             hover:bg-accent/90 hover:scale-105 hover:shadow-lg hover:shadow-accent/20
             active:scale-95 whitespace-nowrap"
>
  {/* Animated Dot Container */}
  <span className="relative flex h-2 w-2">
    {/* The actual blinking ring */}
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
    {/* The solid center dot */}
    <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
  </span>

  Contact Author
</a>
        )}

        </div>

      </div>
    </div>
  );
}
