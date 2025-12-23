import mongoose, { Schema, Document } from "mongoose";

export interface IPollVote extends Document {
  user: mongoose.Types.ObjectId;
  post: mongoose.Types.ObjectId;
  optionIndex: number;
}

const PollVoteSchema = new Schema<IPollVote>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    optionIndex: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

PollVoteSchema.index({ user: 1, post: 1 }, { unique: true });

export default mongoose.models.PollVote ||
  mongoose.model<IPollVote>("PollVote", PollVoteSchema);
