"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  Megaphone, 
  HelpCircle, 
  Search, 
  AlertTriangle, 
  Send, 
  Loader2,
  Plus,
  Trash2,
  BarChart2,
  FileText,
  ShieldAlert,
  CloudOff
} from "lucide-react";

import AISuggestionPanel from "./AISuggestionPanel";
import { addToQueue } from "@/lib/pwa/sync-queue";

interface Props {
  allowAnnouncement?: boolean;
}

const CATEGORIES = [
  { id: "LOST_FOUND", label: "Lost & Found", icon: Search, color: "text-orange-500", bg: "bg-orange-500/10", border: "border-orange-500/20" },
  { id: "HELP_AND_SUPPORT", label: "Help & Support", icon: HelpCircle, color: "text-green-500", bg: "bg-green-500/10", border: "border-green-500/20" },
  { id: "ANNOUNCEMENT", label: "Announcement", icon: Megaphone, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/20", adminOnly: true },
  { id: "HARASSMENT", label: "Harassment", icon: AlertTriangle, color: "text-red-500", bg: "bg-red-500/10", border: "border-red-500/20" },
];

export default function CreatePostForm({ allowAnnouncement = true }: Props) {
  const { data: session } = useSession();
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("LOST_FOUND");
  const [loading, setLoading] = useState(false);
  const [postType, setPostType] = useState<"TEXT" | "POLL">("TEXT");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);
  const [isValidated, setIsValidated] = useState(false);
  const router = useRouter();
  const MAX_LENGTH = 1500;

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "OWNER";

  function handleOptionChange(index: number, value: string) {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  }

  function addOption() {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, ""]);
    } else {
      toast.error("Maximum 5 options allowed");
    }
  }

  function removeOption(index: number) {
    if (pollOptions.length > 2) {
      const newOptions = pollOptions.filter((_, i) => i !== index);
      setPollOptions(newOptions);
    }
  }

  async function submit() {
    if (!content.trim()) {
      toast.error("Post content cannot be empty");
      return;
    }

    if (postType === "POLL") {
      const validOptions = pollOptions.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast.error("Poll must have at least 2 options");
        return;
      }
    }

    setLoading(true);
    
    // Client-side guard
    if (category === "ANNOUNCEMENT" && !allowAnnouncement) {
      toast.error("Only admins can create announcement posts");
      setLoading(false);
      return;
    }

    try {
      const body: any = { content, category, type: postType };
      if (postType === "POLL") {
        body.pollOptions = pollOptions.filter(opt => opt.trim());
        // Category is ignored for polls by API, but we can send it anyway or let API override
      }

      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Failed to create post");
        setLoading(false);
        return;
      }

      setContent("");
      setCategory("LOST_FOUND");
      setPollOptions(["", ""]);
      setPostType("TEXT");
      
      if (isSuperAdmin) {
        toast.success("Post published immediately!");
      } else {
        toast.success("Post created successfully!");
        toast.info("Post sent to admin for approval");
      }
      
      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch (error) {
      console.error(error);
      
      // Check if offline - queue the post for later sync
      if (!navigator.onLine) {
        const body: any = { content, category, type: postType };
        if (postType === "POLL") {
          body.pollOptions = pollOptions.filter(opt => opt.trim());
        }
        
        addToQueue("create-post", body);
        
        setContent("");
        setCategory("LOST_FOUND");
        setPollOptions(["", ""]);
        setPostType("TEXT");
        
        toast.success("Post saved for sync!", {
          description: "Your post will be published when you're back online.",
          icon: <CloudOff size={18} />,
        });
        
        setTimeout(() => {
          router.push("/");
        }, 1000);
        return;
      }
      
      toast.error("An error occurred. Please try again.");
      setLoading(false);
    }
  }

  const selectedCategory = CATEGORIES.find(c => c.id === category);

  return (
    <div className="bg-card rounded-3xl shadow-xl shadow-black/5 border border-border overflow-hidden transition-colors">
      
      {/* Post Type Selector (Only for Super Admin) */}
      {isSuperAdmin && (
        <div className="flex border-b border-border">
          <button
            onClick={() => setPostType("TEXT")}
            className={`flex-1 flex items-center justify-center gap-2 py-4 font-bold cursor-pointer text-sm transition-colors ${
              postType === "TEXT" 
                ? "bg-card text-foreground border-b-2 border-accent" 
                : "bg-secondary text-muted-foreground hover:bg-secondary/50"
            }`}
          >
            <FileText size={18} />
            Text Post
          </button>
          <button
            onClick={() => setPostType("POLL")}
            className={`flex-1 flex items-center justify-center gap-2 py-4 font-bold cursor-pointer text-sm transition-colors ${
              postType === "POLL" 
                ? "bg-card text-foreground border-b-2 border-accent" 
                : "bg-secondary text-muted-foreground hover:bg-secondary/50"
            }`}
          >
            <BarChart2 size={18} />
            Poll
          </button>
        </div>
      )}

      {/* Category Selection Section (Hidden for Polls) */}
      {postType === "TEXT" && (
        <div className="p-6 sm:p-8 border-b border-border">
          <label className="block text-sm font-bold text-foreground mb-4 tracking-tight uppercase">
            Select Category
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CATEGORIES.filter(c => !c.adminOnly || allowAnnouncement).map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setCategory(cat.id);
                    setIsValidated(false);
                  }}
                  className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left group cursor-pointer ${
                    isSelected
                      ? `${cat.border} ${cat.bg} ring-2 ring-offset-2 ring-accent/10`
                      : "border-border hover:border-accent/40 hover:bg-secondary"
                  }`}
                >
                  <div className={`p-2 rounded-lg bg-card shadow-sm ${isSelected ? cat.color : "text-muted-foreground group-hover:text-foreground"}`}>
                    <Icon size={20} />
                  </div>
                  <span className={`font-semibold ${isSelected ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Content Entry Section */}
      <div className="p-6 sm:p-8">
        <label className="block text-sm font-bold text-foreground mb-4 tracking-tight uppercase">
          {postType === "POLL" ? "Poll Question" : "Your Message"}
        </label>
        <div className="relative">
          <textarea
            className="w-full min-h-[150px] resize-none p-5 rounded-2xl bg-secondary border-2 border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-4 focus:ring-accent/5 transition-all duration-200 leading-relaxed text-base"
            maxLength={MAX_LENGTH}
            placeholder={postType === "POLL" ? "Ask a question..." : `What's on your mind? Share details about your ${selectedCategory?.label.toLowerCase()}...`}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setIsValidated(false);
            }}
          />
          <div className="absolute bottom-4 right-4 text-xs font-semibold px-2 py-1 rounded-md bg-card/80 backdrop-blur-sm border border-border text-muted-foreground shadow-sm">
            {content.length} / {MAX_LENGTH}
          </div>
        </div>

        {/* AI Suggestions Panel */}
        {postType === "TEXT" && (
          <AISuggestionPanel 
            content={content}
            category={selectedCategory?.label}
            onApplyFix={(fixed) => {
              setContent(fixed);
              setIsValidated(false);
            }}
            onValidationChange={setIsValidated}
          />
        )}

        {/* Poll Options */}
        {postType === "POLL" && (
          <div className="mt-6 space-y-3">
            <label className="block text-sm font-bold text-foreground mb-2 tracking-tight uppercase">
              Poll Options
            </label>
            {pollOptions.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  className="flex-1 p-3 bg-secondary border border-border rounded-xl text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
                {pollOptions.length > 2 && (
                  <button
                    onClick={() => removeOption(index)}
                    className="p-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl cursor-pointer transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}
            {pollOptions.length < 5 && (
              <button
                onClick={addOption}
                className="flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-foreground mt-2 px-2 py-1 rounded-lg hover:bg-secondary transition-colors w-fit cursor-pointer"
              >
                <Plus size={16} />
                Add Option
              </button>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-4">
           <button
            onClick={() => router.back()}
            disabled={loading}
            className="px-6 py-3 rounded-xl text-muted-foreground font-bold hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50 cursor-pointer text-center"
          >
            Cancel
          </button>
          <button
            disabled={loading || !content.trim() || (postType === "POLL" && pollOptions.filter(o => o.trim()).length < 2) || (postType === "TEXT" && !isValidated)}
            onClick={submit}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-8 py-3 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-black/10 hover:shadow-black/20 hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            {!isValidated && postType === "TEXT" && content.trim().length > 0 ? (
                <>
                    <ShieldAlert size={18} />
                    <span>AI Check Required</span>
                </>
            ) : loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Posting...</span>
              </>
            ) : (
              <>
                <span>Publish Post</span>
                <Send size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
