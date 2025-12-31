import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Post from "@/models/Post";
import { requireSuperAdmin } from "@/lib/requireSuperAdmin";
import { success, error } from "@/lib/apiResponse";

import UserNotification from "@/models/UserNotification";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSuperAdmin();
    await connectDB();

    const { id } = await params;
    const body = await req.json();
    const { role, status, badges } = body;

    console.log("Updating user:", id, { role, status, badges });

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return error("User not found", 404);
    }

    const isSelf = session.user.id === id;
    const isOwner = session.user.role === "OWNER";
    const isTargetOwner = targetUser.role === "OWNER";
    const isTargetSuperAdmin = targetUser.role === "SUPER_ADMIN";

    // 🔒 Prevent modification of Owner (unless self)
    if (isTargetOwner && !isSelf) {
        return error("Cannot modify Owner", 403);
    }

    // 🔒 Prevent Super Admin from modifying other Super Admins
    if (isTargetSuperAdmin && !isSelf && !isOwner) {
        return error("Super Admins cannot modify other Super Admins", 403);
    }

    // 🔒 Prevent users from changing their own role
    if (role && isSelf) {
      return error("You cannot change your own role", 403);
    }

    // 🔒 Badge Validation
    if (badges) {
      // Check if trying to modify HARASSMENT_COMMITTEE
      const hadCommittee = targetUser.badges?.includes("HARASSMENT_COMMITTEE");
      const hasCommittee = badges.includes("HARASSMENT_COMMITTEE");

      if (hadCommittee !== hasCommittee && !isOwner) {
        return error("Only the Owner can manage the Harassment Committee badge", 403);
      }
    }

    const updateData: any = {};
    if (role) updateData.role = role;
    if (status) updateData.status = status;
    if (badges) updateData.badges = badges;

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    ).populate("createdBy", "name email");

    // ⚡ Socket Emit: Notify the user to update their session AND update admin dashboard
    const io = (global as any).io;
    console.log("Global IO instance:", !!io); // Debug: Check if io exists

    if (io) {
      if (role || badges) {
        // Notify the specific user to refresh session
        io.to(`user_${id}`).emit("role-updated", { 
          role: user.role, 
          badges: user.badges 
        });
      }
      // Notify all admins watching the dashboard
      console.log("Emitting user-updated to admin_dashboard:", user._id); // Debug
      io.to("admin_dashboard").emit("user-updated", user);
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
    const session = await requireSuperAdmin();
    await connectDB();

    const { id } = await params;

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return error("User not found", 404);
    }

    const isSelf = session.user.id === id;
    const isOwner = session.user.role === "OWNER";
    const isTargetOwner = user.role === "OWNER";
    const isTargetSuperAdmin = user.role === "SUPER_ADMIN";

    // 🔒 Prevent deleting Owner
    if (isTargetOwner) {
        return error("Cannot delete Owner", 403);
    }

    // 🔒 Prevent Super Admin from deleting other Super Admins
    if (isTargetSuperAdmin && !isSelf && !isOwner) {
        return error("Super Admins cannot delete other Super Admins", 403);
    }

    // 🔒 SAFETY CHECK: Prevent deleting the last Super Admin (if not Owner acting)
    if (isTargetSuperAdmin && !isOwner) { // Owner can delete Super Admins even if last one? Maybe.
        const superAdminCount = await User.countDocuments({ role: "SUPER_ADMIN" });
        if (superAdminCount <= 1) {
             // If I am the last Super Admin and I try to delete myself (which is allowed by above check since isSelf=true)
             // But wait, if isSelf=true, I might want to delete myself? 
             // "You cannot delete your own account until Owner appoints another Super Admin."
             return error("You cannot delete the last Super Admin account.", 403);
        }
    }

    // 1. Cleanup Likes (Reactions) from all posts
    await Post.updateMany(
      { "reactions.user": id },
      { 
        $pull: { reactions: { user: id } },
        $inc: { heartCount: -1 }
      }
    );

    // 2. Cleanup Poll Votes from all posts
    const postsWithVotes = await Post.find({ "votes.user": id });
    for (const post of postsWithVotes) {
        const userVote = post.votes.find((v: any) => v.user.toString() === id);
        if (userVote) {
            await Post.updateOne(
                { _id: post._id },
                { 
                    $pull: { votes: { user: id } },
                    $inc: { [`pollOptions.${userVote.optionIndex}.voteCount`]: -1 }
                }
            );
        }
    }

    // 3. Delete all posts by this user
    await Post.deleteMany({ author: id });

    // 4. Delete user notifications
    await UserNotification.deleteOne({ user: id });

    // 5. Delete the user
    await User.findByIdAndDelete(id);

    // ⚡ Socket Emit: Notify admins
    const io = (global as any).io;
    if (io) {
      io.to("admin_dashboard").emit("user-deleted", { userId: id });
    }

    return success({ message: "User and all associated data deleted successfully" });
  } catch (err: any) {
    console.error("DELETE error:", err);
    return error(err.message || "Unauthorized", 401);
  }
}
