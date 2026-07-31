import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const EmployeeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    gender: { type: String, enum: ["male", "female", "other"], required: true },
    salary: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  },
  { timestamps: true }
);

EmployeeSchema.index({ name: 1 });

export type EmployeeDoc = InferSchemaType<typeof EmployeeSchema>;

export const Employee: Model<EmployeeDoc> =
  (mongoose.models.Employee as Model<EmployeeDoc>) ||
  mongoose.model<EmployeeDoc>("Employee", EmployeeSchema);
