"use client";

const ROLES = ["USER", "ADMIN", "SUPER_ADMIN"];

export default function UserRow({
  user,
  onUpdate,
}: {
  user: any;
  onUpdate: (u: any) => void;
}) {
  async function updateUser(data: any) {
  try {
    const res = await fetch(`/api/super-admin/users/${user._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    const json = await res.json();

    if (!res.ok) {
      alert(json.message || "Failed to update user");
      return;
    }

    if (!json.data) {
      console.error("Invalid API response", json);
      alert("Invalid response from server");
      return;
    }

    onUpdate(json.data);
  } catch (err) {
    console.error("Error updating user:", err);
    alert("Error updating user");
  }
}


  return (
    <tr className="border-t hover:bg-gray-50">
      <td className="px-4 py-3 font-medium text-gray-800">
        {user.name}
      </td>

      <td className="px-4 py-3 text-gray-600">
        {user.email}
      </td>

      {/* ROLE BUTTONS */}
      <td className="px-4 py-3">
        <div className="flex gap-2">
          {ROLES.map((role) => (
            <button
              key={role}
              onClick={() => updateUser({ role })}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition
                ${
                  user.role === role
                    ? "bg-green-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }
              `}
            >
              {role.replace("_", " ")}
            </button>
          ))}
        </div>
      </td>

      {/* STATUS */}
      <td className="px-4 py-3">
        <button
          onClick={() =>
            updateUser({
              status: user.status === "ACTIVE" ? "BLOCKED" : "ACTIVE",
            })
          }
          className={`font-semibold text-sm ${
            user.status === "ACTIVE"
              ? "text-green-600"
              : "text-red-600"
          }`}
        >
          {user.status}
        </button>
      </td>

      <td className="px-4 py-3 text-gray-600">
        {user.createdBy?.name || "-"}
      </td>
    </tr>
  );
}
