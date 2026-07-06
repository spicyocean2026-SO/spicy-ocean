import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const BudgetSchema = new Schema(
  {
    month: { type: Number, required: true, min: 1, max: 12, index: true },
    year: { type: Number, required: true, index: true },
    monthlyBudget: { type: Number, required: true, min: 0, default: 0 },
    remainingBudget: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true }
);

BudgetSchema.index({ month: 1, year: 1 }, { unique: true });

export type BudgetDoc = InferSchemaType<typeof BudgetSchema>;

export const Budget: Model<BudgetDoc> =
  (mongoose.models.Budget as Model<BudgetDoc>) ||
  mongoose.model<BudgetDoc>("Budget", BudgetSchema);
