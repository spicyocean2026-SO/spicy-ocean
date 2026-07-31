import mongoose, { Schema, InferSchemaType, Model } from "mongoose";
import { ALL_ROLES } from "@/lib/roles";

const UserSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ALL_ROLES,
      default: "server",
    },
    // Only set for role "resort_owner" — the resort this account manages.
    resortId: { type: Schema.Types.ObjectId, ref: "Resort", default: null },
  },
  { timestamps: true }
);

export type UserDoc = InferSchemaType<typeof UserSchema>;

// Avoid model overwrite errors during Next.js hot-reload.
export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ||
  mongoose.model<UserDoc>("User", UserSchema);
