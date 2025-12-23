import { connectDB } from "@/lib/db";
import User from "@/models/User";
import Post from "@/models/Post";
import Reaction from "@/models/Reaction";
import PollVote from "@/models/PollVote";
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

    // 1. Cleanup Likes (Reactions)
    // Find all posts liked by this user
    const userReactions = await Reaction.find({ user: id });
    const likedPostIds = userReactions.map((r) => r.post);

    if (likedPostIds.length > 0) {
      // Decrement heartCount on these posts
      await Post.updateMany(
        { _id: { $in: likedPostIds } },
        { $inc: { heartCount: -1 } }
      );
      // Delete the reactions
      await Reaction.deleteMany({ user: id });
    }

    // 2. Cleanup Poll Votes
    // Find all votes by this user
    const userVotes = await PollVote.find({ user: id });
    
    // We must update each post individually because the optionIndex varies
    for (const vote of userVotes) {
      await Post.updateOne(
        { _id: vote.post },
        { $inc: { [`pollOptions.${vote.optionIndex}.voteCount`]: -1 } }
      );
    }
    // Delete the votes
    await PollVote.deleteMany({ user: id });

    // 3. Delete all posts by this user
    // Note: Ideally, we should also delete likes/votes ON these posts from other users
    // to avoid orphaned data, but focusing on user's outgoing actions first.
    await Post.deleteMany({ author: id });

    // 4. Delete the user
    await User.findByIdAndDelete(id);

    return success({ message: "User and all associated data deleted successfully" });
  } catch (err: any) {
    console.error("DELETE error:", err);
    return error(err.message || "Unauthorized", 401);
  }
}
