import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { Order, ITEM_STATUSES, serializeOrder } from "@/models/Order";
import { publishOrdersChanged } from "@/lib/ably";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/orders/[id] — single order (used by a table to poll its status).
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;
    const { id } = await params;
    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json(serializeOrder(order));
  } catch (err) {
    console.error("GET /api/orders/[id] failed:", err);
    return NextResponse.json({ error: "Could not load order." }, { status: 500 });
  }
}

const patchSchema = z.object({
  // Update specific items' kitchen status. `batch` targets one specific KOT
  // line (a table can have several lines for the same item across rounds);
  // omit it to apply the status to every line for that menu item.
  itemStatuses: z.array(z.object({ menuItemId: z.string(), batch: z.number().int().optional(), status: z.enum(ITEM_STATUSES) })).optional(),
  // Set every item to one status (e.g. mark whole order done).
  allStatus: z.enum(ITEM_STATUSES).optional(),
  // Change quantity / remove (quantity 0 removes the item). Removal clears
  // every line for that menu item — the customer invoice shows one merged
  // line per item, so removing it removes all of its rounds.
  itemQuantities: z.array(z.object({ menuItemId: z.string(), quantity: z.number().int().min(0) })).optional(),
  paymentStatus: z.enum(["pending", "paid"]).optional(),
  tableFreed: z.boolean().optional(),
  // Mark these items as fully printed to the kitchen (printedQty = quantity),
  // so the next KOT only prints newly added quantity. `batch` targets one
  // specific line, same as itemStatuses above.
  markPrintedItemIds: z.array(z.object({ menuItemId: z.string(), batch: z.number().int().optional() })).optional(),
});

// PATCH /api/orders/[id] — update item statuses, quantities, or payment.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;
    const { id } = await params;
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }
    await connectDB();
    const order = await Order.findById(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

    const { itemStatuses, allStatus, itemQuantities, paymentStatus, tableFreed, markPrintedItemIds } = parsed.data;

    if (allStatus) {
      order.items.forEach((i: any) => (i.status = allStatus));
    }
    if (itemStatuses) {
      for (const u of itemStatuses) {
        const matches = u.batch != null
          ? order.items.filter((i: any) => i.menuItemId === u.menuItemId && (i.batch ?? 1) === u.batch)
          : order.items.filter((i: any) => i.menuItemId === u.menuItemId);
        matches.forEach((it: any) => { it.status = u.status; });
      }
    }
    if (itemQuantities) {
      for (const u of itemQuantities) {
        if (u.quantity === 0) {
          // Remove every line for this menu item (all rounds/batches).
          order.items = order.items.filter((i: any) => i.menuItemId !== u.menuItemId) as any;
        } else {
          const it = order.items.find((i: any) => i.menuItemId === u.menuItemId);
          if (it) it.quantity = u.quantity;
        }
      }
      order.items = order.items.filter((i: any) => i.quantity > 0) as any;
    }
    if (markPrintedItemIds) {
      for (const u of markPrintedItemIds) {
        const matches = u.batch != null
          ? order.items.filter((i: any) => i.menuItemId === u.menuItemId && (i.batch ?? 1) === u.batch)
          : order.items.filter((i: any) => i.menuItemId === u.menuItemId);
        matches.forEach((it: any) => { it.printedQty = it.quantity; });
      }
    }
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (typeof tableFreed === "boolean") order.tableFreed = tableFreed;

    await order.save();
    await publishOrdersChanged({ action: "update", id });
    return NextResponse.json(serializeOrder(order));
  } catch (err) {
    console.error("PATCH /api/orders/[id] failed:", err);
    return NextResponse.json({ error: "Could not update order." }, { status: 500 });
  }
}

// DELETE /api/orders/[id] — clear the order from active lists (soft, keeps record).
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;
    const { id } = await params;
    await connectDB();
    const order = await Order.findByIdAndUpdate(id, { $set: { status: "cleared" } }, { new: true });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    await publishOrdersChanged({ action: "clear", id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/orders/[id] failed:", err);
    return NextResponse.json({ error: "Could not clear order." }, { status: 500 });
  }
}
