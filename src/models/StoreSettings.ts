import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const StoreSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "primary" },
    merchantUpiId: { type: String, default: "" },
    merchantName: { type: String, default: "Spicy Ocean" },
    currency: { type: String, default: "INR" },
    paymentProvider: { type: String, default: "upi" },
  },
  { timestamps: true }
);

export type StoreSettingsDoc = InferSchemaType<typeof StoreSettingsSchema>;

export const StoreSettings: Model<StoreSettingsDoc> =
  (mongoose.models.StoreSettings as Model<StoreSettingsDoc>) ||
  mongoose.model<StoreSettingsDoc>("StoreSettings", StoreSettingsSchema);
