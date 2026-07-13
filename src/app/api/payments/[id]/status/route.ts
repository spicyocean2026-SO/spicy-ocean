import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Order } from "@/models/Order";
import { PaymentService } from "@/lib/services/paymentService";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    await connectDB();
    const payment = await Payment.findOne({ paymentId: id });
    if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

    const service = new PaymentService();
    const providerStatus = await service.getStatus(payment.paymentId, payment.paymentMethod, payment.providerReference, payment.orderId?.toString());
    if (providerStatus !== payment.status) {
      payment.status = providerStatus;
      await payment.save();

      if (providerStatus === "Paid") {
        const order = await Order.findById(payment.orderId);
        if (order) {
          order.paymentStatus = "paid";
          order.paymentMethod = payment.paymentMethod;
          order.paidAmount = payment.amount;
          order.paidAt = new Date();
          order.paymentId = payment.paymentId;
          order.status = "cleared";
          await order.save();
        }
      }
    }

    return NextResponse.json({ status: payment.status });
  } catch (error) {
    console.error("GET /api/payments/[id]/status failed:", error);
    return NextResponse.json({ error: "Could not fetch payment status" }, { status: 500 });
  }
}
