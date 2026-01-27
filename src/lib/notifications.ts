import UserNotification from "@/models/UserNotification";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

// Access global io
const getIO = () => (global as any).io;

export type NotificationType =
  | "POST_APPROVED"
  | "POST_REJECTED"
  | "HARASSMENT_REPORT"
  | "NEW_POST"
  | "ANNOUNCEMENT"
  | "MENTION"
  | "REPLY"
  | "HARASSMENT_CHAT";

export async function sendNotification(
  recipientId: string,
  type: NotificationType,
  title: string,
  message: string,
  link?: string,
) {
  try {
    await connectDB();

    const newNotification = {
      _id: new mongoose.Types.ObjectId(),
      type,
      title,
      message,
      link,
      isRead: false,
      createdAt: new Date(),
    };

    await UserNotification.findOneAndUpdate(
      { user: recipientId },
      {
        $push: {
          notifications: {
            $each: [newNotification],
            $position: 0, // Add to top
            $slice: 50, // Keep only last 50
          },
        },
        $inc: { unreadCount: 1 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const io = getIO();
    let socketSent = false;

    // Try Socket.IO first (for online users)
    if (io) {
      // Check if user is connected (has active socket in their room)
      const room = io.sockets.adapter.rooms.get(`user_${recipientId}`);
      const isOnline = room && room.size > 0;

      if (isOnline) {
        // User is online - emit to the specific user room
        io.to(`user_${recipientId}`).emit("notification", newNotification);
        socketSent = true;
        console.log(`[Notification] Sent via Socket.IO to user ${recipientId}`);
      }
    }

    // If Socket.IO failed or user is offline, send push notification
    if (!socketSent) {
      console.log(`[Notification] User ${recipientId} offline, sending push`);

      // Import dynamically to avoid circular dependencies
      const { sendPushNotification } = await import("@/lib/push-notifications");
      await sendPushNotification(recipientId, {
        title,
        message,
        link,
        type,
      });
    }

    return newNotification;
  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
}
