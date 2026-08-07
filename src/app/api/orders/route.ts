import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order, makeOrderNo, serializeOrder } from "@/models/Order";
import { publishOrdersChanged } from "@/lib/ably";
import { resetActiveOrdersForNewDay } from "@/lib/daily-order-reset";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/orders?active=1&type=DINE_IN&table=1 — list orders (active by default).
export async function GET(request: Request) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;
    await resetActiveOrdersForNewDay();
    const sp = new URL(request.url).searchParams;
    const filter: Record<string, unknown> = {};
    const status = sp.get("status");
    if (status) filter.status = status; // explicit: active | cleared
    else if (sp.get("active") !== "0") filter.status = "active";
    const type = sp.get("type");
    if (type) filter.type = type;
    const table = sp.get("table");
    if (table) filter.tableNumber = Number(table);
    const resortId = sp.get("resortId");
    if (resortId) filter.resortId = resortId;
    const from = sp.get("from");
    const to = sp.get("to");
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lt = new Date(to);
      filter.createdAt = range;
    }

    const orders = await Order.find(filter as any).sort({ createdAt: 1 });
    return NextResponse.json(orders.map(serializeOrder));
  } catch (err) {
    console.error("GET /api/orders failed:", err);
    return NextResponse.json({ error: "Could not load orders." }, { status: 500 });
  }
}

const createSchema = z.object({
  type: z.enum(["DINE_IN", "TAKE_AWAY", "TEA_SNACKS", "RESORT_TAKE_AWAY"]),
  tableNumber: z.number().int().optional(),
  resortId: z.string().optional(),
  resortName: z.string().optional(),
  orderId: z.string().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        name: z.string().min(1),
        price: z.number().min(0),
        category: z.string().optional(),
        quantity: z.number().int().min(1),
        note: z.string().optional(),
      })
    )
    .min(1, "Add at least one item"),
});

// POST /api/orders — "Send to Kitchen". Creates an order, or appends to the
// table's existing active dine-in order so a table has a single running bill.
export async function POST(request: Request) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }
    const { type, tableNumber = 0, resortId, resortName, orderId, items } = parsed.data;
    await connectDB();

    let order = null;
    if (orderId) {
      // Explicit target — e.g. adding more items to an existing take-away order.
      order = await Order.findOne({ _id: orderId, status: "active" });
    } else if (type === "DINE_IN" && tableNumber > 0) {
      // Only merge into the table's current (not-yet-freed) running order.
      order = await Order.findOne({ type: "DINE_IN", tableNumber, status: "active", tableFreed: { $ne: true } });
    }

    if (order) {
      // Append as a NEW batch so the kitchen can tell the latest additions
      // apart from earlier rounds. Each item always becomes its own new line —
      // even a re-ordered item keeps its own quantity in the new batch rather
      // than being summed into the earlier round's line — so the KOT shows the
      // fresh addition on its own (e.g. Qty 1) instead of a merged running
      // total. The customer invoice merges same-item lines back together
      // (see mergeBillItems in src/lib/bill.ts) when the bill is generated.
      const nextBatch = Math.max(1, ...order.items.map((i: any) => i.batch ?? 1)) + 1;
      for (const incoming of items) {
        order.items.push({ ...incoming, status: "added", batch: nextBatch } as any);
      }
      await order.save();
    } else {
      order = await Order.create({
        orderNo: makeOrderNo(type),
        type,
        tableNumber,
        resortId: resortId ?? "",
        resortName: resortName ?? "",
        items: items.map((i) => ({ ...i, status: "added", batch: 1 })),
      });
    }

    await publishOrdersChanged({ action: "create", type });
    return NextResponse.json(serializeOrder(order), { status: 201 });
  } catch (err) {
    console.error("POST /api/orders failed:", err);
    return NextResponse.json({ error: "Could not create order." }, { status: 500 });
  }
}
