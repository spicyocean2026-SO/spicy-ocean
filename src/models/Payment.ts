import mongoose, { Schema, InferSchemaType, Model } from "mongoose";

const PaymentSchema = new Schema(
  {
    paymentId: { type: String, required: true, unique: true, index: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    storeId: { type: String, default: "primary", index: true },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["cash", "upi", "razorpay", "phonepe", "paytm", "cashfree"],
      required: true,
    },
    transactionId: { type: String, default: "" },
    provider: { type: String, default: "cash" },
    providerReference: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Paid", "Failed", "Expired"],
      default: "Pending",
      index: true,
    },
    receiptPrinted: { type: Boolean, default: false },
    qrCodeData: { type: String, default: "" },
    qrCode: { type: String, default: "" },
    upiUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export type PaymentDoc = InferSchemaType<typeof PaymentSchema>;

export const Payment: Model<PaymentDoc> =
  (mongoose.models.Payment as Model<PaymentDoc>) ||
  mongoose.model<PaymentDoc>("Payment", PaymentSchema);
