"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function CreateUserForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "USER",
  });
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: any) {
    e.preventDefault();

    try {
      setLoading(true);
      const res = await fetch("/api/super-admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!res.ok) {
        const errorMsg = json.message || "Failed to create user";
        toast.error(errorMsg);
        setLoading(false);
        return;
      }

      // Reset form
      const userName = form.name;
      setForm({ name: "", email: "", role: "USER" });
      setLoading(false);
      
      toast.success(`User ${userName} created successfully!`);
      
      // Redirect to super-admin page
      setTimeout(() => {
        router.push("/super-admin");
      }, 500);
    } catch (err) {
      console.error("Error creating user:", err);
      toast.error("Error creating user");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border p-4 md:p-6 bg-white shadow-sm space-y-4 "
    >
      <h2 className="text-lg md:text-xl font-semibold">Create New User</h2>

      <input
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2"
        placeholder="Full Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        required
      />

      <input
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2"
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        required
      />

      <select
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2 "
        value={form.role}
        onChange={(e) => setForm({ ...form, role: e.target.value })}
      >
        <option value="USER">User</option>
        <option value="ADMIN">Admin</option>
        <option value="SUPER_ADMIN">Super Admin</option>
      </select>

      <div className="flex gap-3 pt-2">
        <button 
          type="submit" 
          disabled={loading}
          className="bg-black text-white px-4 md:px-6 cursor-pointer py-2 md:py-2.5 rounded font-medium hover:bg-gray-800 transition text-sm md:text-base disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Creating..." : "Create User"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 md:px-6 py-2 md:py-2.5 rounded cursor-pointer font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 transition text-sm md:text-base"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
