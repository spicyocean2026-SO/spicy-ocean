import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Order } from "@/models/Order";
import { Expense } from "@/models/Expense";
import { Employee } from "@/models/Employee";
import { requireRole } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const DAY_MS = 24 * 60 * 60 * 1000;

// GET /api/stats/profit-loss?from=<ISO>&to=<ISO> — owner-only.
// Net profit/loss over a date range: revenue from settled paid orders, minus
// purchase expenses logged in that range, minus employee salary. Salary is a
// flat monthly figure per employee (no payroll-by-date records exist), so it
// is prorated by the number of days the selected range covers.
export async function GET(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const sp = new URL(request.url).searchParams;
    const fromParam = sp.get("from");
    const toParam = sp.get("to");
    const from = fromParam ? new Date(fromParam) : new Date(0);
    const to = toParam ? new Date(toParam) : new Date();

    await connectDB();

    const [orders, expenseDocs, employees] = await Promise.all([
      Order.find({ status: "cleared", paymentStatus: "paid", createdAt: { $gte: from, $lte: to } })
        .select("items grandTotal")
        .lean(),
      Expense.find({ date: { $gte: from, $lte: to } }).select("totalCost").lean(),
      Employee.find({ status: "active" }).select("salary").lean(),
    ]);

    const totalRevenue = (orders as any[]).reduce((sum, o) => {
      const itemsSum = (o.items ?? []).reduce((s: number, i: any) => s + i.price * i.quantity, 0);
      return sum + (Number(o.grandTotal) || itemsSum);
    }, 0);

    const totalExpenses = (expenseDocs as any[]).reduce((sum, e) => sum + (Number(e.totalCost) || 0), 0);

    const totalMonthlySalary = (employees as any[]).reduce((sum, e) => sum + (Number(e.salary) || 0), 0);
    const daysInRange = Math.max(1, Math.round((to.getTime() - from.getTime()) / DAY_MS) + 1);
    const daysInMonth = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
    const totalSalary = totalMonthlySalary * (daysInRange / daysInMonth);

    const netProfit = totalRevenue - totalExpenses - totalSalary;

    return NextResponse.json({
      totalOrders: orders.length,
      totalRevenue: round2(totalRevenue),
      totalExpenses: round2(totalExpenses),
      totalSalary: round2(totalSalary),
      totalMonthlySalary: round2(totalMonthlySalary),
      netProfit: round2(netProfit),
    });
  } catch (err) {
    console.error("GET /api/stats/profit-loss failed:", err);
    return NextResponse.json({ error: "Could not load profit & loss." }, { status: 500 });
  }
}
