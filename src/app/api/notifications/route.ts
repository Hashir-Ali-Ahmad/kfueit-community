import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; 
import { connectDB } from "@/lib/db";
import UserNotification from "@/models/UserNotification";
import mongoose from "mongoose";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const bucket = await UserNotification.findOne({ user: session.user.id });

    // If no bucket exists yet, return empty
    if (!bucket) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    // Filter out notifications older than 7 days (Soft TTL for bucket items)
    const recentNotifications = bucket.notifications.filter(n => new Date(n.createdAt) >= sevenDaysAgo);
    
    // We only return the filtered list
    return NextResponse.json({ 
      notifications: recentNotifications, 
      unreadCount: bucket.unreadCount 
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const deleteAll = searchParams.get("deleteAll") === "true";

    await connectDB();

    const userId = new mongoose.Types.ObjectId(session.user.id);

    if (deleteAll) {
      await UserNotification.findOneAndUpdate(
        { user: userId },
        { $set: { notifications: [], unreadCount: 0 } }
      );
      return NextResponse.json({ success: true, message: "All notifications deleted" });
    }

    if (id) {
        if (!mongoose.Types.ObjectId.isValid(id)) {
             return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
        }
        const objectId = new mongoose.Types.ObjectId(id);

        console.log(`[API] Deleting notification ${id} for user ${session.user.id}`);

        // Need to check if the notification was unread before deleting to decrement count correctly
        const bucket = await UserNotification.findOne(
            { user: userId, "notifications._id": objectId },
            { "notifications.$": 1 }
        );

        if (!bucket) {
            console.log("[API] Notification not found in bucket");
            return NextResponse.json({ error: "Notification not found" }, { status: 404 });
        }

        const wasUnread = bucket.notifications[0]?.isRead === false;
        console.log(`[API] Notification found. Was unread? ${wasUnread}`);

        await UserNotification.findOneAndUpdate(
            { user: userId },
            { 
                $pull: { notifications: { _id: objectId } },
                // Only decrement if it was unread
                ...(wasUnread && { $inc: { unreadCount: -1 } })
            }
        );
        
      return NextResponse.json({ success: true, message: "Notification deleted" });
    }

    return NextResponse.json({ error: "Invalid Request" }, { status: 400 });

  } catch (error) {
    console.error("Error deleting notifications:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id, markAll } = await req.json();
    const userId = new mongoose.Types.ObjectId(session.user.id);

    await connectDB();

    if (markAll) {
      // Mark all in array as read
      await UserNotification.findOneAndUpdate(
        { user: userId },
        { 
            $set: { "notifications.$[].isRead": true, unreadCount: 0 } 
        }
      );
      return NextResponse.json({ success: true, message: "All marked as read" });
    }

    if (id) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
          return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
      }
      const objectId = new mongoose.Types.ObjectId(id);

      // Mark specific notification as read
      const bucket = await UserNotification.findOne(
          { user: userId, "notifications._id": objectId },
          { "notifications.$": 1 }
      );

      if (!bucket || !bucket.notifications[0]) {
          return NextResponse.json({ error: "Notification not found" }, { status: 404 });
      }

      if (bucket.notifications[0].isRead) {
          return NextResponse.json({ success: true, message: "Already read" });
      }

      await UserNotification.findOneAndUpdate(
        { user: userId, "notifications._id": objectId },
        { 
            $set: { "notifications.$.isRead": true },
            $inc: { unreadCount: -1 }
        }
      );

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Invalid request" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error updating notifications:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}