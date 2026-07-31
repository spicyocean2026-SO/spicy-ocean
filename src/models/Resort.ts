import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const ResortSchema = new Schema(
  {
    resortName: { type: String, required: true, trim: true, index: true },
    ownerName: { type: String, required: true, trim: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  },
  { timestamps: true }
);

ResortSchema.index({ resortName: 1 });

export type ResortDoc = InferSchemaType<typeof ResortSchema>;

export const Resort: Model<ResortDoc> =
  (mongoose.models.Resort as Model<ResortDoc>) ||
  mongoose.model<ResortDoc>("Resort", ResortSchema);
