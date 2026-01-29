import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import User from "@/models/User";
import { requireAuth } from "@/lib/reqAuth";
import { sendNotification } from "@/lib/notifications";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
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
    const isOwnerOrSuper =
      session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";

    // 🔒 PERMISSION RULES

    // 1. Harassment Access (Badge Based)
    if (post.section === "HARASSMENT" && !isCommittee && !isOwnerOrSuper) {
      return NextResponse.json(
        { error: "Restricted to Harassment Committee" },
        { status: 403 },
      );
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
      (post.section === "HELP_AND_SUPPORT" ||
        post.section === "LOST_FOUND" ||
        post.section === "ANNOUNCEMENT" ||
        post.section === "POLL")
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
      { status: 403 },
    );
  } catch (error) {
    console.error("Post fetch error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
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
    const isOwnerOrSuper =
      session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";

    // 🔒 PERMISSION RULES

    // 1. Harassment Protection
    if (post.section === "HARASSMENT" && !isCommittee && !isOwnerOrSuper) {
      return NextResponse.json(
        { error: "Only Harassment Committee can act on this" },
        { status: 403 },
      );
    }

    // 2. All other sections (ANNOUNCEMENT, POLL, LOST_FOUND, HELP_AND_SUPPORT)
    // Only MODERATOR, SUPER_ADMIN, and OWNER can act. Faculty (ADMIN) is excluded.
    if (post.section !== "HARASSMENT") {
      if (!["MODERATOR", "SUPER_ADMIN", "OWNER"].includes(session.user.role!)) {
        return NextResponse.json(
          { error: "Unauthorized to moderate this post" },
          { status: 403 },
        );
      }
    }

    if (action === "DELETE") {
      // 🔒 DELETE RULES
      const isPrivileged =
        session.user.role === "SUPER_ADMIN" || session.user.role === "OWNER";
      const isMod = session.user.role === "MODERATOR";

      // Harassment Delete
      if (post.section === "HARASSMENT" && !isCommittee && !isPrivileged) {
        return NextResponse.json(
          { error: "Unauthorized to delete harassment post" },
          { status: 403 },
        );
      }

      if (!isPrivileged && !isMod) {
        return NextResponse.json(
          { error: "Unauthorized to delete" },
          { status: 403 },
        );
      }

      await Post.findByIdAndDelete(id);

      const io = (global as any).io;
      if (io) {
        io.emit("post-deleted", { postId: id, section: post.section });
        // Emit status change for unified handler
        io.emit("post-status-changed", {
          postId: id,
          status: "DELETED",
          section: post.section,
          action: "DELETE",
        });
      }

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

    const io = (global as any).io;

    // --- EMIT REAL-TIME STATUS UPDATE ---
    if (io) {
      io.emit("post-status-changed", {
        postId: id,
        status: post.status,
        section: post.section,
        action: action,
      });
    }

    // --- NOTIFICATIONS START ---
    try {
      if (action === "APPROVE" || action === "REJECT") {
        const io = (global as any).io;

        // Silent update for Feed
        // SECURITY: Do not emit 'new-post' globally for Harassment
        if (action === "APPROVE" && io && post.section !== "HARASSMENT") {
          io.emit("new-post", { section: post.section });
        }

        const type = action === "APPROVE" ? "POST_APPROVED" : "POST_REJECTED";
        let title = action === "APPROVE" ? "Post Approved" : "Post Rejected";
        let message =
          action === "APPROVE"
            ? `Your post in ${post.section} has been approved!`
            : `Your post in ${post.section} was rejected.`;
        let link: string | undefined = action === "APPROVE" ? `/` : undefined;

        // Custom Message for Harassment Approval
        if (action === "APPROVE" && post.section === "HARASSMENT") {
          title = "Complaint Approved";
          message =
            "Your harassment complaint is approved. Harassment Committee will mail you regarding your complaint within 24 hours. Please check your Mails.";
          link = undefined; // No View button
        }

        await sendNotification(
          post.author.toString(),
          type,
          title,
          message,
          link,
        );

        // Notify Harassment Committee, Super Admins, and Owners upon Approval
        if (action === "APPROVE" && post.section === "HARASSMENT") {
          const recipients = await User.find({
            $or: [
              { badges: "HARASSMENT_COMMITTEE" },
              { role: { $in: ["SUPER_ADMIN", "OWNER"] } },
            ],
          }).select("_id");

          for (const member of recipients) {
            await sendNotification(
              member._id.toString(),
              "HARASSMENT_REPORT",
              "New Harassment Report",
              "A new harassment report has been approved and is available for review.",
              "/harassment",
            );
          }
        }

        // If Announcement is Approved (via moderation)
        if (action === "APPROVE" && post.section === "ANNOUNCEMENT") {
          if (io) {
            io.emit("notification", {
              title: "📢 New Announcement",
              message: "A new announcement has been posted.",
              link: "/",
              createdAt: new Date(),
            });
          }

          // Send push notification to offline users
          try {
            const { broadcastPushNotification } =
              await import("@/lib/push-notifications");
            await broadcastPushNotification({
              title: "📢 New Announcement",
              message: "A new announcement has been posted.",
              link: "/",
              type: "ANNOUNCEMENT",
            });
          } catch (pushError) {
            console.error("Push broadcast error:", pushError);
          }
        }
      }
    } catch (e) {
      console.error("Notification error", e);
    }
    // --- NOTIFICATIONS END ---

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Post update error:", error);
    return NextResponse.json(
      { message: "Server error", error: String(error) },
      { status: 500 },
    );
  }
}
