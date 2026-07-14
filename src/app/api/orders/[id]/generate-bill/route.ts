import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order, serializeOrder } from "@/models/Order";
import { computeBill } from "@/lib/bill";
import { publishOrdersChanged } from "@/lib/ably";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const billSchema = z.object({
  discountType: z.enum(["amount", "percentage"]).default("amount"),
  discountValue: z.number().min(0).default(0),
  notes: z.string().max(500).optional(),
});

// POST /api/orders/[id]/generate-bill
// Computes subtotal, discount and grand total on the SERVER (source of truth)
// and marks the order as billed. Does NOT take payment.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const parsed = billSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (!order.items?.length) return NextResponse.json({ error: "Order has no items to bill" }, { status: 400 });

    const { discountType, discountValue, notes } = parsed.data;
    const totals = computeBill(
      order.items.map((i: any) => ({ price: i.price, quantity: i.quantity })),
      discountType,
      discountValue,
    );

    order.subtotal = totals.subtotal;
    order.discountType = totals.discountType;
    order.discountValue = totals.discountValue;
    order.discountAmount = totals.discountAmount;
    order.grandTotal = totals.grandTotal;
    if (typeof notes === "string") order.notes = notes;
    order.billGenerated = true;
    await order.save();

    await publishOrdersChanged({ action: "update", id });
    return NextResponse.json(serializeOrder(order));
  } catch (error) {
    console.error("POST /api/orders/[id]/generate-bill failed:", error);
    return NextResponse.json({ error: "Could not generate bill" }, { status: 500 });
  }
}
