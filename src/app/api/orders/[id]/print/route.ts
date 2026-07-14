import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order, serializeOrder } from "@/models/Order";
import { publishOrdersChanged } from "@/lib/ably";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const printSchema = z.object({ receiptNumber: z.string().min(1) });

// POST /api/orders/[id]/print
// Marks the receipt as printed. This is BEFORE payment in the checkout flow —
// it must NOT change payment status.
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
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    order.receiptPrinted = true;
    order.receiptNumber = parsed.data.receiptNumber;
    await order.save();

    await publishOrdersChanged({ action: "update", id });
    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    console.error("POST /api/orders/[id]/print failed:", error);
    return NextResponse.json({ error: "Could not mark receipt printed" }, { status: 500 });
  }
}
