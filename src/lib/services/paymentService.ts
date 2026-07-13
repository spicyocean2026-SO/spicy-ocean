import { createHmac } from "crypto";
import { generateQrCodeDataUrl } from "@/lib/utils/qr";

export type PaymentMethod = "cash" | "upi" | "razorpay" | "phonepe" | "paytm" | "cashfree";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Expired";

export interface PaymentProviderResult {
  paymentId: string;
  qrCodeData?: string;
  upiUrl?: string;
  status: PaymentStatus;
  providerReference?: string;
}

export interface PaymentProvider {
  createPayment(input: { orderId: string; amount: number; paymentMethod: PaymentMethod; storeId?: string }): Promise<PaymentProviderResult>;
  verifyPayment(input: { paymentId: string; paymentMethod: PaymentMethod; providerReference?: string; orderId?: string }): Promise<PaymentStatus>;
  getStatus(paymentId: string, providerReference?: string, orderId?: string): Promise<PaymentStatus>;
}

export interface PaymentProviderConfig {
  merchantUpiId?: string;
  providerName?: string;
}

const PHONEPE_ENV = process.env.PHONEPE_ENV || "sandbox";
const PHONEPE_MERCHANT_ID = process.env.PHONEPE_MERCHANT_ID || "";
const PHONEPE_SECRET_KEY = process.env.PHONEPE_SECRET_KEY || "";
const PHONEPE_CALLBACK_URL = process.env.PHONEPE_CALLBACK_URL || "";
const PHONEPE_REDIRECT_URL = process.env.PHONEPE_REDIRECT_URL || "";

const getPhonePeBaseUrl = () =>
  PHONEPE_ENV === "production" ? "https://api.phonepe.com/apis/hermes" : "https://sandbox.phonepe.com/apis/hermes";

const mapPhonePeStatus = (status: string | undefined | null) => {
  const normalized = String(status || "").toUpperCase();
  if (["SUCCESS", "COMPLETED", "CAPTURED", "PAID"].includes(normalized)) return "Paid" as PaymentStatus;
  if (["FAILED", "CANCELLED", "ABORTED", "DENIED"].includes(normalized)) return "Failed" as PaymentStatus;
  if (["EXPIRED", "TIMEOUT"].includes(normalized)) return "Expired" as PaymentStatus;
  return "Pending" as PaymentStatus;
};

const getPhonePeSignature = (payload: string) =>
  createHmac("sha256", PHONEPE_SECRET_KEY).update(payload).digest("hex");

const getPhonePeHeaders = (payload: string) => ({
  "Content-Type": "application/json",
  Accept: "application/json",
  "X-VERIFY": getPhonePeSignature(payload),
});

class CashProvider implements PaymentProvider {
  async createPayment() {
    return { paymentId: "cash", status: "Paid" as PaymentStatus };
  }

  async verifyPayment() { return "Paid" as PaymentStatus; }
  async getStatus() { return "Paid" as PaymentStatus; }
}

class UPIProvider implements PaymentProvider {
  async createPayment({ orderId, amount, storeId }: { orderId: string; amount: number; paymentMethod: PaymentMethod; storeId?: string }) {
    const { connectDB } = await import("@/lib/mongodb");
    const { StoreSettings } = await import("@/models/StoreSettings");
    await connectDB();
    const settings = await StoreSettings.findOne({ key: storeId || "primary" }).lean();
    const merchantUpiId = settings?.merchantUpiId || "";
    const merchantName = settings?.merchantName || "Spicy Ocean";
    const currency = settings?.currency || "INR";
    const safeOrder = String(orderId).replace(/\s+/g, "_");
    const upiUrl = merchantUpiId
      ? `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(merchantName)}&am=${amount}&cu=${currency}&tn=Order-${safeOrder}`
      : `upi://pay?pn=${encodeURIComponent(merchantName)}&am=${amount}&cu=${currency}&tn=Order-${safeOrder}`;
    const qrCodeData = await generateQrCodeDataUrl(upiUrl);
    return { paymentId: `pay_${Date.now()}`, qrCodeData, upiUrl, status: "Pending" as PaymentStatus };
  }

  async verifyPayment() { return "Pending" as PaymentStatus; }
  async getStatus() { return "Pending" as PaymentStatus; }
}

class RazorpayProvider implements PaymentProvider {
  async createPayment() { return { paymentId: "razorpay", status: "Pending" as PaymentStatus };
  }

  async verifyPayment() { return "Pending" as PaymentStatus; }
  async getStatus() { return "Pending" as PaymentStatus; }
}

class PhonePeProvider implements PaymentProvider {
  async createPayment({ orderId, amount }: { orderId: string; amount: number; paymentMethod: PaymentMethod; storeId?: string }) {
    if (!PHONEPE_MERCHANT_ID || !PHONEPE_SECRET_KEY) {
      throw new Error("PhonePe merchant credentials are not configured.");
    }

    const merchantTransactionId = `phonepe_${Date.now()}`;
    const merchantOrderId = String(orderId);
    const payload = {
      merchantId: PHONEPE_MERCHANT_ID,
      merchantTransactionId,
      merchantOrderId,
      amount: amount.toFixed(2),
      callbackUrl: PHONEPE_CALLBACK_URL,
      redirectUrl: PHONEPE_REDIRECT_URL,
      merchantUserId: String(orderId),
      message: `Payment for order ${merchantOrderId}`,
    };
    const bodyString = JSON.stringify(payload);
    const response = await fetch(`${getPhonePeBaseUrl()}/pg/v1/pay`, {
      method: "POST",
      headers: getPhonePeHeaders(bodyString),
      body: bodyString,
    });
    const data = await response.json();

    if (!response.ok || data.code !== "SUCCESS") {
      throw new Error(data.message || "PhonePe payment creation failed.");
    }

    const paymentData = data.data || data;
    const paymentId = paymentData.transactionId || merchantTransactionId;
    const upiUrl = paymentData.paymentUrl || paymentData.redirectUrl || "";
    const qrCodeData = upiUrl ? await generateQrCodeDataUrl(upiUrl) : undefined;

    return {
      paymentId,
      qrCodeData,
      upiUrl,
      status: "Pending" as PaymentStatus,
      providerReference: merchantTransactionId,
    };
  }

  async verifyPayment({ paymentId, providerReference, orderId }: { paymentId: string; paymentMethod: PaymentMethod; providerReference?: string; orderId?: string }) {
    return this.getStatus(paymentId, providerReference, orderId);
  }

  async getStatus(paymentId: string, providerReference?: string, orderId?: string) {
    if (!PHONEPE_MERCHANT_ID || !PHONEPE_SECRET_KEY) {
      throw new Error("PhonePe merchant credentials are not configured.");
    }

    const merchantTransactionId = providerReference || paymentId;
    const merchantOrderId = orderId || "";
    const signaturePayload = `${PHONEPE_MERCHANT_ID}|${merchantTransactionId}|${merchantOrderId}`;
    const url = `${getPhonePeBaseUrl()}/pg/v1/status/${PHONEPE_MERCHANT_ID}/${merchantTransactionId}?merchantOrderId=${encodeURIComponent(merchantOrderId)}`;
    const response = await fetch(url, {
      method: "GET",
      headers: getPhonePeHeaders(signaturePayload),
    });
    const data = await response.json();

    if (!response.ok || data.code !== "SUCCESS") {
      const statusValue = data.status || data.data?.status || data.data?.transactionInfo?.status;
      if (statusValue) return mapPhonePeStatus(statusValue);
      throw new Error(data.message || "PhonePe status lookup failed.");
    }

    const statusValue = data.data?.status || data.data?.transactionInfo?.status || data.status;
    return mapPhonePeStatus(statusValue);
  }
}

class PaytmProvider implements PaymentProvider {
  async createPayment() { return { paymentId: "paytm", status: "Pending" as PaymentStatus };
  }
  async verifyPayment() { return "Pending" as PaymentStatus; }
  async getStatus() { return "Pending" as PaymentStatus; }
}

class CashfreeProvider implements PaymentProvider {
  async createPayment() { return { paymentId: "cashfree", status: "Pending" as PaymentStatus };
  }
  async verifyPayment() { return "Pending" as PaymentStatus; }
  async getStatus() { return "Pending" as PaymentStatus; }
}

export class PaymentService {
  private providers: Record<PaymentMethod, PaymentProvider>;

  constructor(config: PaymentProviderConfig = {}) {
    const cashProvider = new CashProvider();
    const upiProvider = new UPIProvider();
    this.providers = {
      cash: cashProvider,
      upi: upiProvider,
      razorpay: new RazorpayProvider(),
      phonepe: new PhonePeProvider(),
      paytm: new PaytmProvider(),
      cashfree: new CashfreeProvider(),
    };
  }

  async createPayment(input: { orderId: string; amount: number; paymentMethod: PaymentMethod; storeId?: string }) {
    const provider = this.providers[input.paymentMethod] ?? this.providers.upi;
    return provider.createPayment(input);
  }

  async verifyPayment(input: { paymentId: string; paymentMethod: PaymentMethod; providerReference?: string; orderId?: string }) {
    const provider = this.providers[input.paymentMethod] ?? this.providers.upi;
    return provider.verifyPayment(input);
  }

  async getStatus(paymentId: string, paymentMethod: PaymentMethod, providerReference?: string, orderId?: string) {
    const provider = this.providers[paymentMethod] ?? this.providers.upi;
    return provider.getStatus(paymentId, providerReference, orderId);
  }
}
