import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getExpenseCategoryById, updateExpenseCategory, deleteExpenseCategory } from "@/lib/services/expenseCategoryService";
import { expenseCategorySchema } from "@/lib/validators/expenseCategory";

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
    const category = await getExpenseCategoryById(id);
    if (!category) return NextResponse.json({ error: "Expense category not found." }, { status: 404 });
    return NextResponse.json(category);
  } catch (error) {
    console.error("GET /api/expense-categories/:id failed:", error);
    return NextResponse.json({ error: "Could not load expense category." }, { status: 500 });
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
    const parsed = expenseCategorySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { id } = await params;
    const category = await updateExpenseCategory(id, parsed.data);
    if (!category) return NextResponse.json({ error: "Expense category not found." }, { status: 404 });
    return NextResponse.json(category);
  } catch (error) {
    console.error("PUT /api/expense-categories/:id failed:", error);
    return NextResponse.json({ error: "Could not update expense category." }, { status: 500 });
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
    await deleteExpenseCategory(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/expense-categories/:id failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete expense category." }, { status: 500 });
  }
}
