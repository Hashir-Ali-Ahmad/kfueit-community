import mongoose, { Schema, Document, Model } from "mongoose";

export interface INotification extends Document {
  recipient: mongoose.Types.ObjectId;
  type: "POST_APPROVED" | "POST_REJECTED" | "HARASSMENT_REPORT" | "NEW_POST" | "ANNOUNCEMENT" | "MENTION" | "REPLY";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["POST_APPROVED", "POST_REJECTED", "HARASSMENT_REPORT", "NEW_POST", "ANNOUNCEMENT", "MENTION", "REPLY"],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent model recompilation error in Next.js hot reloading
const Notification: Model<INotification> =
  mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);

export default Notification;
