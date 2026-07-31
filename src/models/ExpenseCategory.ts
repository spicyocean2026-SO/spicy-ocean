import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const ExpenseCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true, index: true },
    icon: { type: String, default: "" },
    color: { type: String, default: "" },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
  },
  { timestamps: true, collection: "expense-categories" }
);

ExpenseCategorySchema.index({ name: 1 });

export type ExpenseCategoryDoc = InferSchemaType<typeof ExpenseCategorySchema>;

export const ExpenseCategory: Model<ExpenseCategoryDoc> =
  (mongoose.models.ExpenseCategory as Model<ExpenseCategoryDoc>) ||
  mongoose.model<ExpenseCategoryDoc>("ExpenseCategory", ExpenseCategorySchema);
