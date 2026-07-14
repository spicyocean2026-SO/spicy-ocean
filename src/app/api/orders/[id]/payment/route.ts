import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order, serializeOrder } from "@/models/Order";
import { Payment } from "@/models/Payment";
import { publishOrdersChanged } from "@/lib/ably";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paymentSchema = z.object({
  paymentMethod: z.enum(["cash", "upi"]),
  cashReceived: z.number().min(0).optional(),
  transactionId: z.string().max(120).optional(),
});

// POST /api/orders/[id]/payment
// Final step of checkout: records payment, computes change (cash), stores the
// UPI transaction id, marks the order paid and cleared. Amounts are taken from
// the server-computed grandTotal — never trusted from the client.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const parsed = paymentSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ error: "Order is already paid" }, { status: 409 });
    }
    if (!order.billGenerated) {
      return NextResponse.json({ error: "Generate the bill before collecting payment" }, { status: 400 });
    }

    const { paymentMethod, cashReceived, transactionId } = parsed.data;
    const amountDue = Number(order.grandTotal) || 0;

    if (paymentMethod === "cash") {
      const received = Number(cashReceived ?? 0);
      if (received < amountDue) {
        return NextResponse.json({ error: "Cash received is less than the grand total" }, { status: 400 });
      }
      order.cashReceived = received;
      order.changeAmount = Math.round((received - amountDue) * 100) / 100;
      order.transactionId = "";
    } else {
      order.cashReceived = 0;
      order.changeAmount = 0;
      order.transactionId = transactionId || "";
    }

    const paymentId = `pay_${Date.now()}`;
    order.paymentStatus = "paid";
    order.paymentMethod = paymentMethod;
    order.paidAmount = amountDue;
    order.paidAt = new Date();
    order.paymentId = paymentId;
    order.status = "cleared";
    await order.save();

    // Persist a Payment record for analytics/audit (best-effort).
    try {
      await Payment.create({
        paymentId,
        orderId: order._id,
        storeId: "primary",
        amount: amountDue,
        paymentMethod,
        provider: paymentMethod,
        transactionId: order.transactionId,
        status: "Paid",
        receiptPrinted: !!order.receiptPrinted,
      });
    } catch (e) {
      console.error("Payment record create failed (non-fatal):", e);
    }

    await publishOrdersChanged({ action: "update", id });
    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    console.error("POST /api/orders/[id]/payment failed:", error);
    return NextResponse.json({ error: "Could not complete payment" }, { status: 500 });
  }
}
