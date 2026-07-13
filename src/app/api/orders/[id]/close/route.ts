import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Payment } from "@/models/Payment";
import { publishOrdersChanged } from "@/lib/ably";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const closeSchema = z.object({ receiptNumber: z.string().min(1) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const parsed = closeSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.status === "cleared") return NextResponse.json({ ok: true, alreadyClosed: true });
    order.status = "cleared";
    order.receiptNumber = parsed.data.receiptNumber;
    await order.save();
    await publishOrdersChanged({ action: "clear", id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/orders/[id]/close failed:", error);
    return NextResponse.json({ error: "Could not close order" }, { status: 500 });
  }
}
