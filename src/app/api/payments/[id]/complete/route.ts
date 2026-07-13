import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/session";
import { publishOrdersChanged } from "@/lib/ably";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const completeSchema = z.object({ cashReceived: z.number().min(0) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const parsed = completeSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { cashReceived } = parsed.data;
    await connectDB();

    const payment = await Payment.findOne({ paymentId: id });
    if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    if (payment.status === "Paid") return NextResponse.json({ ok: true, status: payment.status });
    if (payment.paymentMethod !== "cash") return NextResponse.json({ error: "This endpoint is for cash payments only" }, { status: 400 });
    if (cashReceived < payment.amount) return NextResponse.json({ error: "Cash received is less than total" }, { status: 400 });

    payment.status = "Paid";
    payment.transactionId = `cash_${Date.now()}`;
    payment.providerReference = `cash_${Date.now()}`;
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order) {
      order.paymentStatus = "paid";
      order.paymentMethod = "cash";
      order.paidAmount = payment.amount;
      order.paidAt = new Date();
      order.paymentId = payment.paymentId;
      order.status = "cleared";
      await order.save();
      await publishOrdersChanged({ action: "update", id: String(order._id) });
    }

    return NextResponse.json({ ok: true, status: "Paid", change: cashReceived - payment.amount });
  } catch (error) {
    console.error("POST /api/payments/[id]/complete failed:", error);
    return NextResponse.json({ error: "Could not complete payment" }, { status: 500 });
  }
}
