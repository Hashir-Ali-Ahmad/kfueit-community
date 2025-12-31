import Notification from "@/models/Notification";
import { connectDB } from "@/lib/db";

// Access global io
const getIO = () => (global as any).io;

export type NotificationType = 
  | "POST_APPROVED" 
  | "POST_REJECTED" 
  | "HARASSMENT_REPORT" 
  | "NEW_POST" 
  | "ANNOUNCEMENT" 
  | "MENTION" 
  | "REPLY";

export async function sendNotification(
  recipientId: string,
  type: NotificationType,
  title: string,
  message: string,
  link?: string
) {
  try {
    await connectDB();

    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      link,
      isRead: false,
    });

    const io = getIO();
    if (io) {
      // Emit to the specific user room
      io.to(`user_${recipientId}`).emit("notification", notification);
      // console.log(`Notification sent to user_${recipientId}`);
    } else {
      console.warn("Socket.IO instance not found on global object.");
    }

    return notification;
  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
}
