import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Order } from "@/models/Order";
import { PaymentService } from "@/lib/services/paymentService";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  orderId: z.string().min(1),
  paymentMethod: z.enum(["cash", "upi", "razorpay", "phonepe", "paytm", "cashfree"]),
  amount: z.number().min(0),
  refresh: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { orderId, paymentMethod, amount } = parsed.data;
    await connectDB();

    const order = await Order.findById(orderId);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const existing = await Payment.findOne({ orderId, status: { $in: ["Pending", "Paid"] } }).sort({ createdAt: -1 });
    if (existing && existing.status === "Paid") {
      return NextResponse.json({ error: "Payment already completed" }, { status: 409 });
    }

    if (existing && existing.status === "Pending") {
      const shouldReuse = existing.paymentMethod === paymentMethod && !parsed.data.refresh;
      if (shouldReuse) {
        return NextResponse.json({ paymentId: existing.paymentId, qrCodeData: existing.qrCodeData, status: existing.status, upiUrl: existing.upiUrl });
      }
      existing.status = "Expired";
      await existing.save();
    }

    const service = new PaymentService();
    const providerResult = await service.createPayment({ orderId, amount, paymentMethod, storeId: "primary" });
    const paymentId = providerResult.paymentId || `pay_${Date.now()}`;

    const payment = await Payment.create({
      paymentId,
      orderId,
      storeId: "primary",
      amount,
      paymentMethod,
      provider: paymentMethod,
      status: providerResult.status || "Pending",
      qrCodeData: providerResult.qrCodeData || "",
      qrCode: providerResult.qrCodeData || "",
      upiUrl: providerResult.upiUrl || "",
    });

    return NextResponse.json({ paymentId: payment.paymentId, qrCodeData: payment.qrCodeData, upiUrl: payment.upiUrl, status: payment.status });
  } catch (error) {
    console.error("POST /api/payments/create failed:", error);
    return NextResponse.json({ error: "Could not create payment" }, { status: 500 });
  }
}
