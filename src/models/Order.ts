import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

export const ITEM_STATUSES = ["added", "cooking", "ready", "completed"] as const;
export const ORDER_TYPES = ["DINE_IN", "TAKE_AWAY", "TEA_SNACKS"] as const;

const OrderItemSchema = new Schema(
  {
    menuItemId: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ITEM_STATUSES, default: "added" },
  },
  { _id: false }
);

const OrderSchema = new Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    type: { type: String, enum: ORDER_TYPES, required: true },
    tableNumber: { type: Number, default: 0 }, // 0 for non dine-in
    items: { type: [OrderItemSchema], default: [] },
    // Billing (computed server-side when the cashier generates the bill).
    subtotal: { type: Number, default: 0 },
    discountType: { type: String, enum: ["amount", "percentage"], default: "amount" },
    discountValue: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    notes: { type: String, default: "" },
    billGenerated: { type: Boolean, default: false },
    paymentStatus: { type: String, enum: ["pending", "paid"], default: "pending" },
    paymentMethod: { type: String, enum: ["cash", "upi", "razorpay", "phonepe", "paytm", "cashfree"], default: "cash" },
    paidAmount: { type: Number, default: 0 },
    cashReceived: { type: Number, default: 0 },
    changeAmount: { type: Number, default: 0 },
    transactionId: { type: String, default: "" },
    paidAt: { type: Date, default: null },
    paymentId: { type: String, default: "" },
    receiptNumber: { type: String, default: "" },
    receiptPrinted: { type: Boolean, default: false },
    // active = visible in kitchen/counter; cleared = settled/removed from active lists.
    status: { type: String, enum: ["active", "cleared"], default: "active", index: true },
    // Server freed the table (available for new orders) but the order is still
    // open and awaiting the cashier to bill/settle it.
    tableFreed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export type OrderDoc = InferSchemaType<typeof OrderSchema>;

export const Order: Model<OrderDoc> =
  (mongoose.models.Order as Model<OrderDoc>) ||
  mongoose.model<OrderDoc>("Order", OrderSchema);

const PREFIX: Record<string, string> = {
  DINE_IN: "DIN",
  TAKE_AWAY: "TAKE",
  TEA_SNACKS: "TS",
};

// Human-readable, collision-resistant order number, e.g. DIN-LR4F-7T.
export function makeOrderNo(type: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${PREFIX[type] ?? "ORD"}-${rand}`;
}

// Serialize a Mongo order doc into the shape the client/UI expects.
export function serializeOrder(doc: any) {
  return {
    orderId: String(doc._id),
    orderNo: doc.orderNo,
    type: doc.type,
    tableNumber: doc.tableNumber,
    subtotal: doc.subtotal ?? 0,
    discountType: doc.discountType ?? "amount",
    discountValue: doc.discountValue ?? 0,
    discountAmount: doc.discountAmount ?? 0,
    grandTotal: doc.grandTotal ?? 0,
    notes: doc.notes ?? "",
    billGenerated: !!doc.billGenerated,
    paymentStatus: doc.paymentStatus,
    paymentMethod: doc.paymentMethod,
    paidAmount: doc.paidAmount,
    cashReceived: doc.cashReceived ?? 0,
    changeAmount: doc.changeAmount ?? 0,
    transactionId: doc.transactionId ?? "",
    paidAt: doc.paidAt,
    paymentId: doc.paymentId,
    receiptNumber: doc.receiptNumber,
    receiptPrinted: !!doc.receiptPrinted,
    status: doc.status,
    tableFreed: !!doc.tableFreed,
    createdAt: doc.createdAt,
    items: (doc.items ?? []).map((i: any) => ({
      menuItem: {
        id: i.menuItemId,
        name: i.name,
        price: i.price,
        category: i.category ?? "",
      },
      quantity: i.quantity,
      status: i.status,
    })),
  };
}
