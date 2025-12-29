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
      .populate("author", "name email badges")
      .lean();

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const isCommittee = session.user.badges?.includes("HARASSMENT_COMMITTEE");
    const isOwnerOrSuper = session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";

    // 🔒 PERMISSION RULES
    
    // 1. Harassment Access (Badge Based)
    if (post.section === "HARASSMENT" && !isCommittee && !isOwnerOrSuper) {
        return NextResponse.json({ error: "Restricted to Harassment Committee" }, { status: 403 });
    }

    // 2. Super admins and Owner can access all other posts
    if (isOwnerOrSuper) {
      const { votes, reactions, ...cleanPost } = post;
      const mappedPost = {
        ...cleanPost,
        authorName: post.author?.name || "Anonymous",
        authorEmail: post.author?.email || "N/A",
        authorBadges: post.author?.badges || [],
      };
      return NextResponse.json({ data: mappedPost });
    }

    // 3. Moderators (and Admins temporarily until UI rename) can access standard sections
    // Note: Faculty (ADMIN) can still VIEW, but later we restrict their ACTION.
    if (
      (session.user.role === "ADMIN" || session.user.role === "MODERATOR") &&
      (post.section === "HELP_AND_SUPPORT" || post.section === "LOST_FOUND" || post.section === "ANNOUNCEMENT" || post.section === "POLL")
    ) {
      const { votes, reactions, ...cleanPost } = post;
      const mappedPost = {
        ...cleanPost,
        authorName: post.author?.name || "Anonymous",
        authorEmail: post.author?.email || "N/A",
        authorBadges: post.author?.badges || [],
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

    const isCommittee = session.user.badges?.includes("HARASSMENT_COMMITTEE");
    const isOwnerOrSuper = session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";

    // 🔒 PERMISSION RULES
    
    // 1. Harassment Protection
    if (post.section === "HARASSMENT" && !isCommittee && !isOwnerOrSuper) {
       return NextResponse.json({ error: "Only Harassment Committee can act on this" }, { status: 403 });
    }

    // 2. All other sections (ANNOUNCEMENT, POLL, LOST_FOUND, HELP_AND_SUPPORT)
    // Only MODERATOR, SUPER_ADMIN, and OWNER can act. Faculty (ADMIN) is excluded.
    if (post.section !== "HARASSMENT") {
      if (!["MODERATOR", "SUPER_ADMIN", "OWNER"].includes(session.user.role!)) {
        return NextResponse.json({ error: "Unauthorized to moderate this post" }, { status: 403 });
      }
    }

    if (action === "DELETE") {
      // 🔒 DELETE RULES
      const isPrivileged = session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";
      const isMod = session.user.role === "MODERATOR";
      
      // Harassment Delete
      if (post.section === "HARASSMENT" && !isCommittee && !isPrivileged) {
          return NextResponse.json({ error: "Unauthorized to delete harassment post" }, { status: 403 });
      }

      if (!isPrivileged && !isMod) {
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
