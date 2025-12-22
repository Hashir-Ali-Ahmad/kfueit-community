import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Post from "@/models/Post";
import Reaction from "@/models/Reaction";
import { requireSuperAdmin } from "@/lib/requireSuperAdmin";
import { success, error } from "@/lib/apiResponse";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSuperAdmin();
    await connectDB();

    const { id } = await params;
    const body = await req.json();
    const { role, status } = body;

    console.log("Updating user:", id, { role, status });

    // 🔒 Prevent super-admin from changing their own role
    if (role && session.user.id === id) {
      return error("You cannot change your own role", 403);
    }

    const updateData: any = {};
    if (role) updateData.role = role;
    if (status) updateData.status = status;

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!user) {
      console.error("User not found for ID:", id);
      return error("User not found", 404);
    }

    return success(user);
  } catch (err: any) {
    console.error("PATCH error:", err);
    return error(err.message || "Unauthorized", 401);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    await connectDB();

    const { id } = await params;

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return error("User not found", 404);
    }

    // Delete all posts by this user
    await Post.deleteMany({ author: id });

    // Delete all reactions by this user
    await Reaction.deleteMany({ userId: id });

    // Delete the user
    await User.findByIdAndDelete(id);

    return success({ message: "User and all associated data deleted successfully" });
  } catch (err: any) {
    console.error("DELETE error:", err);
    return error(err.message || "Unauthorized", 401);
  }
}
