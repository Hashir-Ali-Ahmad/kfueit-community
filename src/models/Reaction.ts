import mongoose, { Schema, Document } from "mongoose";

export interface IReaction extends Document {
  post: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  type: "HEART";
}

const ReactionSchema = new Schema<IReaction>(
  {
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },

    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["HEART"],
      default: "HEART",
    },
  },
  { timestamps: true }
);

// Prevent multiple hearts by same user
ReactionSchema.index({ post: 1, user: 1 }, { unique: true });

export default mongoose.models.Reaction ||
  mongoose.model<IReaction>("Reaction", ReactionSchema);
