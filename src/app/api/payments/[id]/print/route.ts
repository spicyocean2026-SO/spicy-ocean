import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const printSchema = z.object({ receiptNumber: z.string().min(1) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const parsed = printSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    await connectDB();
    const payment = await Payment.findOne({ paymentId: id });
    if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    if (payment.status !== "Paid") return NextResponse.json({ error: "Payment not paid" }, { status: 400 });
    if (payment.receiptPrinted) return NextResponse.json({ ok: true, alreadyPrinted: true });

    payment.receiptPrinted = true;
    await payment.save();

    const order = await Order.findById(payment.orderId);
    if (order) {
      order.receiptNumber = parsed.data.receiptNumber;
      order.receiptPrinted = true;
      await order.save();
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/payments/[id]/print failed:", error);
    return NextResponse.json({ error: "Could not register receipt print" }, { status: 500 });
  }
}
