import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const ExpenseItemSchema = new Schema(
  {
    itemName: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "Category", required: true },
    subcategory: { type: String, trim: true, default: "" },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    unit: { type: String, required: true, trim: true, default: "Unit" },
    costPerUnit: { type: Number, required: true, min: 0, default: 0 },
    totalCost: { type: Number, required: true, min: 0, default: 0 },
    supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
    invoiceNumber: { type: String, trim: true, default: "" },
    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"],
      default: "Cash",
      required: true,
    },
    status: { type: String, enum: ["paid", "pending"], default: "paid", required: true },
    notes: { type: String, trim: true, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One expense document per calendar day — every item purchased on that date is
// pushed into `items` instead of creating a separate document per item.
const ExpenseSchema = new Schema(
  {
    date: { type: Date, required: true, unique: true, index: true },
    totalCost: { type: Number, required: true, min: 0, default: 0 },
    items: { type: [ExpenseItemSchema], default: [] },
  },
  { timestamps: true }
);

ExpenseSchema.index({ "items.itemName": "text", "items.invoiceNumber": "text", "items.notes": "text" });

export type ExpenseItemDoc = InferSchemaType<typeof ExpenseItemSchema>;
export type ExpenseDoc = InferSchemaType<typeof ExpenseSchema>;

export const Expense: Model<ExpenseDoc> =
  (mongoose.models.Expense as Model<ExpenseDoc>) ||
  mongoose.model<ExpenseDoc>("Expense", ExpenseSchema);
