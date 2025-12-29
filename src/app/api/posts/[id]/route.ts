import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { requireAuth } from "@/lib/reqAuth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await requireAuth();

    const { id } = await params;

    const post = await Post.findById(id)
      .populate("author", "name email")
      .lean();

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // 🔒 PERMISSION RULES
    // Super admins and Owner can access all posts
    if (session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER") {
      const mappedPost = {
        ...post,
        authorName: post.author?.name || "Anonymous",
        authorEmail: post.author?.email || "N/A",
      };
      return NextResponse.json({ data: mappedPost });
    }

    // Admins and Moderators can only access HELP_AND_SUPPORT and LOST_FOUND posts
    if (
      (session.user.role === "ADMIN" || session.user.role === "MODERATOR") &&
      (post.section === "HELP_AND_SUPPORT" || post.section === "LOST_FOUND")
    ) {
      const mappedPost = {
        ...post,
        authorName: post.author?.name || "Anonymous",
        authorEmail: post.author?.email || "N/A",
      };
      return NextResponse.json({ data: mappedPost });
    }

    // All other cases are forbidden
    return NextResponse.json(
      { error: "You don't have permission to view this post" },
      { status: 403 }
    );
  } catch (error) {
    console.error("Post fetch error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await requireAuth();

    const { id } = await params;
    const { action } = await req.json(); // APPROVE | REJECT | DELETE

    const post = await Post.findById(id);
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // 🔒 PERMISSION RULES
    if (
      (post.section === "ANNOUNCEMENT" ||
        post.section === "HARASSMENT") &&
      session.user.role !== "SUPER_ADMIN" &&
      session.user.role !== "OWNER"
    ) {
      return NextResponse.json({ error: "Only Super Admins can approve or delete this post" }, { status: 403 });
    }

    if (
      ["LOST_FOUND", "HELP_AND_SUPPORT"].includes(post.section) &&
      !["MODERATOR", "ADMIN", "SUPER_ADMIN", "OWNER"].includes(session.user.role!)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "DELETE") {
      // 🔒 DELETE RULES
      // Super Admin / Owner can delete anything.
      // Admin / Moderator can ONLY delete posts in their allowed sections (checked above).
      
      // The check above already ensures that if it's ANNOUNCEMENT/HARASSMENT, only SUPER/OWNER are here.
      // And if it's LOST/HELP, MOD/ADMIN/SUPER/OWNER are here.
      
      // So we just need to confirm the user has one of these roles (which they do if they passed the above checks)
      // But let's be explicit to avoid logic holes.
      
      const isPrivileged = session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";
      const isStandardMod = session.user.role === "ADMIN" || session.user.role === "MODERATOR";
      
      if (!isPrivileged && !isStandardMod) {
          return NextResponse.json({ error: "Unauthorized to delete" }, { status: 403 });
      }

      await Post.findByIdAndDelete(id);
      return NextResponse.json({ success: true, message: "Post deleted" });
    }

    post.status = action === "APPROVE" ? "APPROVED" : "REJECTED";
    post.approvedBy = session.user.id;
    
    if (action === "APPROVE") {
      post.approvedAt = new Date();
    } else if (action === "REJECT") {
      post.approvedAt = null;
    }

    await post.save();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Post update error:", error);
    return NextResponse.json({ message: "Server error", error: String(error) }, { status: 500 });
  }
}
