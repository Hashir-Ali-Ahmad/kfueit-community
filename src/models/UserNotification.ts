import mongoose, { Schema, Document, Model } from "mongoose";

// Individual Notification Item (Embedded)
interface INotificationItem {
  _id: mongoose.Types.ObjectId;
  type:
    | "POST_APPROVED"
    | "POST_REJECTED"
    | "HARASSMENT_REPORT"
    | "NEW_POST"
    | "ANNOUNCEMENT"
    | "MENTION"
    | "REPLY";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

// User Notification Bucket
export interface IUserNotification extends Document {
  user: mongoose.Types.ObjectId;
  notifications: INotificationItem[];
  unreadCount: number;
}

const UserNotificationSchema = new Schema<IUserNotification>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    notifications: [
      {
        type: {
          type: String,
          enum: [
            "POST_APPROVED",
            "POST_REJECTED",
            "HARASSMENT_REPORT",
            "NEW_POST",
            "ANNOUNCEMENT",
            "MENTION",
            "REPLY",
            "HARASSMENT_CHAT",
          ],
          required: true,
        },
        title: { type: String, required: true },
        message: { type: String, required: true },
        link: { type: String },
        isRead: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    unreadCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Garbage Collector: Delete the entire bucket if no notifications arrive for 7 days
UserNotificationSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 604800 });

// Prevent model recompilation error
const UserNotification: Model<IUserNotification> =
  mongoose.models.UserNotification ||
  mongoose.model<IUserNotification>("UserNotification", UserNotificationSchema);

export default UserNotification;
