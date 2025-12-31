import mongoose, { Schema, Document } from "mongoose";

export interface IPost extends Document {
  section: "ANNOUNCEMENT" | "LOST_FOUND" | "HELP_AND_SUPPORT" | "HARASSMENT" | "POLL";
  content: string;
  author?: mongoose.Types.ObjectId | null;
  isAnonymous: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  approvedBy?: mongoose.Types.ObjectId | null;
  approvedAt?: Date | null;
  heartCount: number;
  isPinned: boolean;
  pinnedAt?: Date | null;
  type: "TEXT" | "POLL";
  pollOptions: { text: string; voteCount: number }[];
  votes: { user: mongoose.Types.ObjectId; optionIndex: number }[];
  reactions: { user: mongoose.Types.ObjectId; createdAt: Date }[];
  createdAt: Date;
}

const PostSchema = new Schema<IPost>(
  {
    section: {
      type: String,
      enum: ["ANNOUNCEMENT", "LOST_FOUND", "HELP_AND_SUPPORT", "HARASSMENT", "POLL"],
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
      // default: null,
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

    approvedAt: {
      type: Date,
      default: null,
    },

    heartCount: {
      type: Number,
      default: 0, // 🔴 NEW
    },

    isPinned: {
      type: Boolean,
      default: false,
    },

    pinnedAt: {
      type: Date,
      default: null,
    },

    type: {
      type: String,
      enum: ["TEXT", "POLL"],
      default: "TEXT",
    },

    pollOptions: [
      {
        text: { type: String, required: true },
        voteCount: { type: Number, default: 0 },
      },
    ],

    // Embedded Votes for Polls
    votes: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        optionIndex: { type: Number, required: true },
      },
    ],

    // Embedded Reactions (Likes)
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

/**
 * 🔒 Enforce anonymous harassment
 */
// PostSchema.pre("validate", function (next) {
//   if (this.section === "HARASSMENT") {
//     this.isAnonymous = true;
//     this.author = null;
//   } else {
//     if (!this.author) {
//       return next(new Error("Author required"));
//     }
//     this.isAnonymous = false;
//   }
//   next();
// });

// Force model rebuild in development to pick up schema changes
if (process.env.NODE_ENV !== "production") {
  delete mongoose.models.Post;
}

export default mongoose.models.Post ||
  mongoose.model<IPost>("Post", PostSchema);
