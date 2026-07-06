import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getCurrentBudget, upsertBudget } from "@/lib/services/budgetService";
import { budgetSchema } from "@/lib/validators/budget";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const budget = await getCurrentBudget();
    return NextResponse.json(budget ?? { monthlyBudget: 0, remainingBudget: 0, month: new Date().getMonth() + 1, year: new Date().getFullYear() });
  } catch (error) {
    console.error("GET /api/budget failed:", error);
    return NextResponse.json({ error: "Could not load budget." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = budgetSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const now = new Date();
    const budget = await upsertBudget(now.getFullYear(), now.getMonth() + 1, parsed.data.monthlyBudget);
    return NextResponse.json(budget);
  } catch (error) {
    console.error("PUT /api/budget failed:", error);
    return NextResponse.json({ error: "Could not update budget." }, { status: 500 });
  }
}
