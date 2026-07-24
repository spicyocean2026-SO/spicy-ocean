import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// GET /api/stats/payments?from=<ISO>
// Payment analytics over settled orders since `from`. Owner-only.
// No tax is applied — revenue is the stored grandTotal (Subtotal - Discount).
export async function GET(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const fromParam = sp.get("from");
    const toParam = sp.get("to");
    const from = fromParam ? new Date(fromParam) : new Date(0);
    const createdAt: Record<string, Date> = { $gte: from };
    if (toParam) createdAt.$lte = new Date(toParam);

    await connectDB();

    const settled = await Order.find({
      status: "cleared",
      paymentStatus: "paid",
      createdAt,
    })
      .select("items grandTotal discountAmount paymentMethod paidAt createdAt type")
      .lean();

    let totalRevenue = 0;
    let cashRevenue = 0;
    let upiRevenue = 0;
    let cashOrders = 0;
    let upiOrders = 0;
    let discountGiven = 0;
    let totalDiscountOrders = 0;
    let resortOrders = 0;
    let resortRevenue = 0;
    const points: { t: string; revenue: number; method: string }[] = [];

    for (const o of settled as any[]) {
      const itemsSum = (o.items ?? []).reduce((s: number, i: any) => s + i.price * i.quantity, 0);
      const amount = Number(o.grandTotal) || itemsSum;
      const method = o.paymentMethod === "cash" ? "cash" : "upi";
      const discount = Number(o.discountAmount) || 0;

      totalRevenue += amount;
      if (method === "cash") { cashRevenue += amount; cashOrders += 1; }
      else { upiRevenue += amount; upiOrders += 1; }
      if (discount > 0) { discountGiven += discount; totalDiscountOrders += 1; }
      if (o.type === "RESORT_TAKE_AWAY") { resortOrders += 1; resortRevenue += amount; }

      points.push({ t: new Date(o.paidAt || o.createdAt).toISOString(), revenue: amount, method });
    }

    const totalOrders = settled.length;
    const averageBill = totalOrders > 0 ? round2(totalRevenue / totalOrders) : 0;

    // Orders still awaiting payment (unbilled/open), since `from`.
    const pendingPayments = await Order.countDocuments({
      paymentStatus: "pending",
      createdAt,
    });

    return NextResponse.json({
      totalRevenue: round2(totalRevenue),
      cashRevenue: round2(cashRevenue),
      upiRevenue: round2(upiRevenue),
      cashOrders,
      upiOrders,
      totalOrders,
      averageBill,
      discountGiven: round2(discountGiven),
      totalDiscountOrders,
      resortOrders,
      resortRevenue: round2(resortRevenue),
      pendingPayments,
      cancelledOrders: 0,
      refunds: 0,
      points,
    });
  } catch (err) {
    console.error("GET /api/stats/payments failed:", err);
    return NextResponse.json({ error: "Could not load payment analytics." }, { status: 500 });
  }
}
