"use client";

import { useState } from "react";

export default function CreatePostForm() {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("ANNOUNCEMENT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const MAX_LENGTH = 1500;

  async function submit() {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, category }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to create post");
        setLoading(false);
        return;
      }

      setContent("");
      setLoading(false);
    } catch (error) {
      console.error(error);
      setError("An error occurred. Please try again.");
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
        <option value="ANNOUNCEMENT">Announcement</option>
        <option value="GRIEVANCE">Grievance</option>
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
        className="bg-black text-white px-5 py-2 rounded-md cursor-pointer"
      >
        Submit
      </button>
    </div>
  );
}
