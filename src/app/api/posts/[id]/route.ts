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
      session.user.role !== "SUPER_ADMIN"
    ) {
      return NextResponse.json({ error: "Only Super Admins can approve or delete this post" }, { status: 403 });
    }

    if (
      ["LOST_FOUND", "HELP_AND_SUPPORT"].includes(post.section) &&
      !["ADMIN", "SUPER_ADMIN"].includes(session.user.role!)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "DELETE") {
      // Only SUPER_ADMIN can delete posts
      if (session.user.role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Only Super Admin can delete posts" },
          { status: 403 }
        );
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
