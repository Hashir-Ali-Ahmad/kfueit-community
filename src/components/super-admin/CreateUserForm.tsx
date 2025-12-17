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
      className="rounded-lg border p-6 bg-white shadow-sm space-y-4"
    >
      <h2 className="text-xl font-semibold">Create User</h2>

      <input
        className="w-full border p-2 rounded"
        placeholder="Full Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />

      <input
        className="w-full border p-2 rounded"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
      />

      <select
        className="w-full border p-2 rounded"
        value={form.role}
        onChange={(e) => setForm({ ...form, role: e.target.value })}
      >
        <option value="USER">User</option>
        <option value="ADMIN">Admin</option>
        <option value="SUPER_ADMIN">Super Admin</option>
      </select>

      <button className="bg-black text-white px-4 py-2 rounded">
        Create User
      </button>
    </form>
  );
}
