"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface Props {
  allowAnnouncement?: boolean;
}

export default function CreatePostForm({ allowAnnouncement = true }: Props) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("LOST_FOUND");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const MAX_LENGTH = 1500;

  async function submit() {
    setLoading(true);
    setError(null);
    
    // Client-side guard: prevent regular users from creating announcements
    if (category === "ANNOUNCEMENT" && !allowAnnouncement) {
      const errorMsg = "Only admins can create announcement posts";
      setError(errorMsg);
      toast.error(errorMsg);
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
        const errorMsg = data.message || "Failed to create post";
        setError(errorMsg);
        toast.error(errorMsg);
        setLoading(false);
        return;
      }

      setContent("");
      setLoading(false);
      toast.success("Post created successfully!");
      toast.info("Post sent to admin for approval");
      
      // Redirect to home page
      setTimeout(() => {
        router.push("/");
      }, 500);
    } catch (error) {
      console.error(error);
      const errorMsg = "An error occurred. Please try again.";
      setError(errorMsg);
      toast.error(errorMsg);
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border rounded p-6 space-y-4">
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      <label htmlFor="" className="text-md font-semibold inline-block">Choose Post Category</label>
      <select
        className="w-full border outline-none rounded p-2"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="LOST_FOUND">Lost & Found</option>
        {allowAnnouncement && <option value="ANNOUNCEMENT">Announcement</option>}
        <option value="HELP_AND_SUPPORT">Help & Support</option>
        <option value="HARASSMENT">Harassment</option>
      </select>

      <textarea
        className="w-full border rounded p-3 resize-none min-h-30"
        maxLength={MAX_LENGTH}
        placeholder="Write your post..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <div className="flex justify-between items-center">
        <div />
        <div
          className={`text-sm ${
            MAX_LENGTH - content.length <= 50 ? "text-red-600" : "text-gray-500"
          }`
          }
        >
          Remaining characters: {MAX_LENGTH - content.length}
        </div>
      </div>

      <button
        disabled={loading}
        onClick={submit}
        className="bg-black text-white px-5 py-2 rounded-md cursor-pointer hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {loading ? "Creating..." : "Submit"}
      </button>
    </div>
  );
}
