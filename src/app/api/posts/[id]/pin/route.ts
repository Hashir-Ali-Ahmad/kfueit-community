import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { requireAuth } from "@/lib/reqAuth";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await requireAuth();

    console.log("Pin endpoint called, user role:", session.user.role);

    // Only moderators and super-admins (and Owner) can pin posts. Faculty (ADMIN) cannot.
    if (!["MODERATOR", "SUPER_ADMIN", "OWNER"].includes(session.user.role!)) {
      return NextResponse.json(
        { error: "Only admins can pin posts" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await req.json();
    const { action } = body; // "PIN" or "UNPIN"

    console.log(`Processing ${action} for post ${id}`);

    const post = await Post.findById(id);
    if (!post) {
      console.log(`Post not found: ${id}`);
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    console.log(`Post found, current isPinned: ${post.isPinned}`);

    if (action === "PIN") {
      // Per-Section Pin: When pinning a post, unpin other posts in the same section
      const updateResult = await Post.updateMany(
        { section: post.section, _id: { $ne: id } },
        { isPinned: false }
      );
      console.log(`Section Pin: Unpinned ${updateResult.modifiedCount} other posts in ${post.section}.`);
      post.isPinned = true;
      post.pinnedAt = new Date();
    } else if (action === "UNPIN") {
      post.isPinned = false;
      post.pinnedAt = null;
    } else {
      return NextResponse.json(
        { error: "Invalid action" },
        { status: 400 }
      );
    }

    // Update the updatedAt timestamp to trigger re-sorting in feed
    post.updatedAt = new Date();
    const savedPost = await post.save();
    console.log(`Post saved, new isPinned: ${savedPost.isPinned}`);

    // --- SOCKET EMIT START ---
    const io = (global as any).io;
    if (io) {
      io.emit("post-pinned", {
        postId: id,
        isPinned: savedPost.isPinned,
        section: savedPost.section,
      });
    }
    // --- SOCKET EMIT END ---

    return NextResponse.json({
      success: true,
      message: action === "PIN" ? "Post pinned" : "Post unpinned",
      data: savedPost,
    });
  } catch (error) {
    console.error("Pin/Unpin error:", error);
    return NextResponse.json(
      { message: "Server error", error: String(error) },
      { status: 500 }
    );
  }
}
