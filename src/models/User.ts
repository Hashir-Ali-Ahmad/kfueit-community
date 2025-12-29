import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  role: "OWNER" | "SUPER_ADMIN" | "ADMIN" | "MODERATOR" | "USER";
  badges: string[];
  gender?: "MALE" | "FEMALE";
  status: "ACTIVE" | "BLOCKED";
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    role: {
      type: String,
      enum: ["OWNER", "SUPER_ADMIN", "ADMIN", "MODERATOR", "USER"],
      default: "USER",
    },

    badges: {
      type: [String],
      enum: [
        "TEACHING_ASSISTANT",
        "VISITING_FACULTY",
        "LECTURER",
        "ASSISTANT_PROFESSOR",
        "PROFESSOR",
        "HOD",
        "HARASSMENT_COMMITTEE",
      ],
      default: [],
    },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE"],
      required: false, // required only for harassment logic
    },

    status: {
      type: String,
      enum: ["ACTIVE", "BLOCKED"],
      default: "ACTIVE",
    },

    // Which Super Admin created this user
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.models.User ||
  mongoose.model<IUser>("User", UserSchema);
