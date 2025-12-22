"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { 
  Megaphone, 
  HelpCircle, 
  Search, 
  AlertTriangle, 
  Send, 
  Loader2 
} from "lucide-react";

interface Props {
  allowAnnouncement?: boolean;
}

const CATEGORIES = [
  { id: "LOST_FOUND", label: "Lost & Found", icon: Search, color: "text-orange-500", bg: "bg-orange-50", border: "border-orange-100" },
  { id: "HELP_AND_SUPPORT", label: "Help & Support", icon: HelpCircle, color: "text-green-500", bg: "bg-green-50", border: "border-green-100" },
  { id: "ANNOUNCEMENT", label: "Announcement", icon: Megaphone, color: "text-purple-500", bg: "bg-purple-50", border: "border-purple-100", adminOnly: true },
  { id: "HARASSMENT", label: "Harassment", icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50", border: "border-red-100" },
];

export default function CreatePostForm({ allowAnnouncement = true }: Props) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("LOST_FOUND");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const MAX_LENGTH = 1500;

  async function submit() {
    if (!content.trim()) {
      toast.error("Post content cannot be empty");
      return;
    }

    setLoading(true);
    
    // Client-side guard
    if (category === "ANNOUNCEMENT" && !allowAnnouncement) {
      toast.error("Only admins can create announcement posts");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, category }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Failed to create post");
        setLoading(false);
        return;
      }

      setContent("");
      setCategory("LOST_FOUND");
      toast.success("Post created successfully!");
      toast.info("Post sent to admin for approval");
      
      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch (error) {
      console.error(error);
      toast.error("An error occurred. Please try again.");
      setLoading(false);
    }
  }

  const selectedCategory = CATEGORIES.find(c => c.id === category);

  return (
    <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden">
      {/* Category Selection Section */}
      <div className="p-6 sm:p-8 border-b border-slate-50">
        <label className="block text-sm font-bold text-slate-900 mb-4 tracking-tight uppercase">
          Select Category
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CATEGORIES.filter(c => !c.adminOnly || allowAnnouncement).map((cat) => {
            const Icon = cat.icon;
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all duration-200 text-left group cursor-pointer ${
                  isSelected
                    ? `${cat.border} ${cat.bg} ring-2 ring-offset-2 ring-slate-100`
                    : "border-slate-100 hover:border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className={`p-2 rounded-lg bg-white shadow-sm ${isSelected ? cat.color : "text-slate-400 group-hover:text-slate-600"}`}>
                  <Icon size={20} />
                </div>
                <span className={`font-semibold ${isSelected ? "text-slate-900" : "text-slate-500 group-hover:text-slate-700"}`}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content Entry Section */}
      <div className="p-6 sm:p-8">
        <label className="block text-sm font-bold text-slate-900 mb-4 tracking-tight uppercase">
          Your Message
        </label>
        <div className="relative">
          <textarea
            className="w-full min-h-[250px] resize-none p-5 rounded-2xl bg-slate-50 border-2 border-slate-100 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-300 focus:ring-4 focus:ring-slate-100 transition-all duration-200 leading-relaxed text-base"
            maxLength={MAX_LENGTH}
            placeholder={`What's on your mind? Share details about your ${selectedCategory?.label.toLowerCase()}...`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className="absolute bottom-4 right-4 text-xs font-semibold px-2 py-1 rounded-md bg-white/80 backdrop-blur-sm border border-slate-100 text-slate-400 shadow-sm">
            {content.length} / {MAX_LENGTH}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-8 flex items-center justify-end gap-4">
           <button
            onClick={() => router.back()}
            disabled={loading}
            className="px-6 py-3 rounded-xl text-slate-500 font-bold hover:bg-slate-50 hover:text-slate-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            disabled={loading || !content.trim()}
            onClick={submit}
            className="flex items-center gap-2 bg-slate-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg shadow-slate-900/20 hover:shadow-xl hover:-translate-y-0.5 cursor-pointer"
          >
            {loading ? (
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
