import mongoose, { Schema, Document } from "mongoose";

export interface IPost extends Document {
  section: "ANNOUNCEMENT" | "LOST_FOUND" | "GRIEVANCE" | "HARASSMENT";
  content: string;
  author?: mongoose.Types.ObjectId | null;
  isAnonymous: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const PostSchema = new Schema<IPost>(
  {
    section: {
      type: String,
      enum: ["ANNOUNCEMENT", "LOST_FOUND", "GRIEVANCE", "HARASSMENT"],
      required: true,
    },

    content: {
      type: String,
      required: true,
      maxlength: 2000,
    },

    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null, // null for anonymous harassment
    },

    isAnonymous: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
    },

    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Post ||
  mongoose.model<IPost>("Post", PostSchema);
