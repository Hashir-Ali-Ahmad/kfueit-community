import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Post from "@/models/Post";
import { requireAuth } from "@/lib/reqAuth";
import { sendNotification } from "@/lib/notifications";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    // Check permissions: ADMIN, MODERATOR, SUPER_ADMIN, OWNER
    const allowedRoles = ["ADMIN", "MODERATOR", "SUPER_ADMIN", "OWNER"];
    if (!allowedRoles.includes(session.user.role!)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await connectDB();
    const { postIds, action } = await req.json();

    if (!postIds || !Array.isArray(postIds) || postIds.length === 0) {
      return NextResponse.json({ message: "No posts selected" }, { status: 400 });
    }

    if (!["APPROVE", "REJECT", "DELETE"].includes(action)) {
      return NextResponse.json({ message: "Invalid action" }, { status: 400 });
    }

    const io = (global as any).io;

    // Safety check for Harassment posts (only Super Admin/Owner)
    // We need to fetch the posts first to check their sections if we want to be strict.
    // For efficiency, we can do a check in the update query or separate them.
    // But realistically, let's just do a quick check if the user is a Moderator/Admin trying to touch Harassment.
    
    const isSuperOrOwner = ["SUPER_ADMIN", "OWNER"].includes(session.user.role!);
    
    // Logic:
    // If action is DELETE:
    //   deleteMany({ _id: { $in: postIds } })
    // If action is APPROVE/REJECT:
    //   updateMany({ _id: { $in: postIds } }, { status: ... })

    // SPECIAL CASE: Harassment posts restriction
    // If user is NOT Super/Owner, they cannot touch HARASSMENT posts.
    // We should filter those out from the operation or error.
    let filterQuery: any = { _id: { $in: postIds } };
    
    if (!isSuperOrOwner) {
       // Exclude HARASSMENT posts from the query
       filterQuery.section = { $ne: "HARASSMENT" };
    }

    if (action === "DELETE") {
      const result = await Post.deleteMany(filterQuery);
      
      // Notify clients
      if (io) {
        // We can emit a bulk event or multiple single events.
        // For simplicity and to ensure clients update, let's just tell them to refresh or emit deletions.
        // Emitting individual deletions might be heavy if lots of posts.
        // Let's emit a "refresh-needed" or loop if reasonable.
        // Actually, the client listens for `post-deleted`.
        postIds.forEach((id: string) => {
             io.emit("post-deleted", { postId: id });
        });
      }

      return NextResponse.json({ 
        success: true, 
        message: `Deleted ${result.deletedCount} posts`,
        affectedCount: result.deletedCount
      });

    } else {
      // APPROVE or REJECT
      const newStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
      
      // OPTIMIZATION: Only find posts that don't already have this status
      filterQuery.status = { $ne: newStatus };

      // 1. Find the posts that actually NEED updating
      const postsToUpdate = await Post.find(filterQuery).select("_id section status author");
      
      if (postsToUpdate.length === 0) {
          return NextResponse.json({ 
            success: true, 
            message: "No posts needed updating (all selected were already in that status).",
            affectedCount: 0
          });
      }

      const idsToUpdate = postsToUpdate.map(p => p._id);

      // 2. Update only these posts
      const updateData: any = { status: newStatus };
      if (newStatus === "APPROVED") {
        updateData.approvedBy = session.user.id;
        updateData.approvedAt = new Date();
      }

      const result = await Post.updateMany({ _id: { $in: idsToUpdate } }, updateData);

      // 3. Emit events and notifications ONLY for the updated posts
      if (io) {
        postsToUpdate.forEach((post) => {
             // Emit the NEW status (we know it's newStatus because we just updated it)
             io.emit("post-status-changed", {
                 postId: post._id,
                 status: newStatus,
                 section: post.section
             });
             
             if (newStatus === "APPROVED" && post.section !== "HARASSMENT") {
                 io.emit("new-post", { section: post.section });
             }
        });
      }

      // Send notifications to authors (async, don't await)
      (async () => {
         let hasHarassmentApproval = false;

         for (const post of postsToUpdate) {
             if (post.author) {
                 try {
                     const isApprove = newStatus === "APPROVED";
                     const isHarassment = post.section === "HARASSMENT";

                     let title = isApprove ? "Post Approved" : "Post Rejected";
                     let msg = isApprove 
                        ? `Your post in ${post.section} has been approved!`
                        : `Your post in ${post.section} was rejected by moderators.`;
                     let link: string | undefined = isApprove ? "/" : undefined;

                     if (isHarassment && isApprove) {
                         title = "Complaint Approved";
                         msg = "Your harassment complaint is approved. Harassment Committee will mail you regarding your complaint within 24 hours. Please check your Mails.";
                         link = undefined;
                         hasHarassmentApproval = true;
                     }

                     await sendNotification(
                         post.author.toString(),
                         isApprove ? "POST_APPROVED" : "POST_REJECTED",
                         title,
                         msg,
                         link
                     );
                 } catch (e) {
                     console.error(`Failed to notify user ${post.author}`, e);
                 }
             }
         }

         // Notify Committee if any harassment reports were approved
         if (hasHarassmentApproval) {
            try {
               const User = (await import("@/models/User")).default;
               const recipients = await User.find({
                   $or: [
                       { badges: "HARASSMENT_COMMITTEE" },
                       { role: { $in: ["SUPER_ADMIN", "OWNER"] } }
                   ]
               }).select("_id");

               for (const member of recipients) {
                 await sendNotification(
                   member._id.toString(),
                   "HARASSMENT_REPORT",
                   "New Harassment Report",
                   "A new harassment report has been approved and is available for review.",
                   "/harassment"
                 );
               }
            } catch (err) {
               console.error("Failed to notify harassment committee", err);
            }
         }
      })();

      return NextResponse.json({ 
        success: true, 
        message: `${action === "APPROVE" ? "Approved" : "Rejected"} ${result.modifiedCount} posts`,
        affectedCount: result.modifiedCount
      });
    }


  } catch (error) {
    console.error("Batch action error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
