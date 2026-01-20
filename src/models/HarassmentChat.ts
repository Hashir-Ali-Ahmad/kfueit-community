import mongoose, { Schema, Document, Model } from "mongoose";

// Individual Message in a Chat
interface IChatMessage {
  _id: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  senderName?: string; // Populated on read
  content: string;
  replyTo?: mongoose.Types.ObjectId; // Reference to another message _id
  replyToContent?: string; // Preview of replied message (populated on read)
  seenBy: {
    userId: mongoose.Types.ObjectId;
    seenAt: Date;
  }[];
  createdAt: Date;
}

// Harassment Discussion Chat (One per harassment post)
export interface IHarassmentChat extends Document {
  post: mongoose.Types.ObjectId; // Reference to the harassment Post
  messages: IChatMessage[];
  participants: mongoose.Types.ObjectId[]; // Users who have sent messages
  createdAt: Date;
  updatedAt: Date;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    sender: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, maxlength: 1000 },
    replyTo: { type: Schema.Types.ObjectId, default: null },
    seenBy: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        seenAt: { type: Date, default: Date.now },
      },
    ],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const HarassmentChatSchema = new Schema<IHarassmentChat>(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      unique: true, // One chat per post
    },
    messages: [ChatMessageSchema],
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true },
);

// Note: `unique: true` on `post` field already creates the index

// Prevent model recompilation in dev, but allow schema updates
if (process.env.NODE_ENV === "development") {
  delete mongoose.models.HarassmentChat;
}

const HarassmentChat: Model<IHarassmentChat> =
  mongoose.models.HarassmentChat ||
  mongoose.model<IHarassmentChat>("HarassmentChat", HarassmentChatSchema);

export default HarassmentChat;
