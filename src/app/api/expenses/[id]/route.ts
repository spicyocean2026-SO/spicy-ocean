import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { fetchExpenseById, updateExpense, softDeleteExpense } from "@/lib/services/expenseService";
import { expenseUpdateSchema } from "@/lib/validators/expense";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const expense = await fetchExpenseById(id);
    if (!expense) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }
    return NextResponse.json(expense);
  } catch (error) {
    console.error("GET /api/expenses/:id failed:", error);
    return NextResponse.json({ error: "Could not load expense." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = expenseUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const { id } = await params;
    const expense = await updateExpense(id, parsed.data, auth.session.sub);
    if (!expense) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }
    return NextResponse.json(expense);
  } catch (error) {
    console.error("PUT /api/expenses/:id failed:", error);
    return NextResponse.json({ error: "Could not update expense." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const result = await softDeleteExpense(id, auth.session.sub);
    if (!result) {
      return NextResponse.json({ error: "Expense not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/expenses/:id failed:", error);
    return NextResponse.json({ error: "Could not delete expense." }, { status: 500 });
  }
}
