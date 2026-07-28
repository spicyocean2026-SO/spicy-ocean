import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/session";
import { fetchExpenses, createExpenseBatch } from "@/lib/services/expenseService";
import { expenseCreateSchema, expenseQuerySchema } from "@/lib/validators/expense";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const url = new URL(request.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const parsed = expenseQuerySchema.safeParse(query);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid query" }, { status: 400 });
    }

    const data = await fetchExpenses(parsed.data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/expenses failed:", error);
    return NextResponse.json({ error: "Could not load expenses." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = expenseCreateSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const expenses = await createExpenseBatch(parsed.data, auth.session.sub);
    return NextResponse.json(expenses, { status: 201 });
  } catch (error) {
    console.error("POST /api/expenses failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create expense." }, { status: 500 });
  }
}
