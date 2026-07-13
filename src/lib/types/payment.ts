export type PaymentMethod = "cash" | "upi" | "razorpay" | "phonepe" | "paytm" | "cashfree";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Expired";

export interface PaymentRecord {
  _id?: string;
  paymentId: string;
  orderId: string;
  storeId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  provider?: string;
  providerReference?: string;
  status: PaymentStatus;
  qrCodeData?: string;
  upiUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}
