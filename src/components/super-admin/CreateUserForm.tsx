"use client";

import { useState } from "react";

export default function CreateUserForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "USER",
  });

  async function handleSubmit(e: any) {
    e.preventDefault();

    try {
      const res = await fetch("/api/super-admin/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!res.ok) {
        alert(json.message || "Failed to create user");
        return;
      }

      setForm({ name: "", email: "", role: "USER" });
      location.reload();
    } catch (err) {
      console.error("Error creating user:", err);
      alert("Error creating user");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border p-4 md:p-6 bg-white shadow-sm space-y-4"
    >
      <h2 className="text-lg md:text-xl font-semibold">Create User</h2>

      <input
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Full Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        required
      />

      <input
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        required
      />

      <select
        className="w-full border p-2 md:p-3 rounded text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
        value={form.role}
        onChange={(e) => setForm({ ...form, role: e.target.value })}
      >
        <option value="USER">User</option>
        <option value="ADMIN">Admin</option>
        <option value="SUPER_ADMIN">Super Admin</option>
      </select>

      <button className="w-full md:w-auto bg-black text-white px-4 md:px-6 py-2 md:py-2.5 rounded font-medium hover:bg-gray-800 transition text-sm md:text-base">
        Create User
      </button>
    </form>
  );
}
