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
    if (io) {
      // Emit to the specific user room
      io.to(`user_${recipientId}`).emit("notification", newNotification);
    } else {
      console.warn("Socket.IO instance not found on global object.");
    }

    return newNotification;
  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
}
