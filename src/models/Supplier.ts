import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const SupplierSchema = new Schema(
  {
    supplierName: { type: String, required: true, trim: true, index: true },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    address: { type: String, trim: true, default: "" },
    GST: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  },
  { timestamps: true }
);

SupplierSchema.index({ supplierName: 1 });

export type SupplierDoc = InferSchemaType<typeof SupplierSchema>;

export const Supplier: Model<SupplierDoc> =
  (mongoose.models.Supplier as Model<SupplierDoc>) ||
  mongoose.model<SupplierDoc>("Supplier", SupplierSchema);
