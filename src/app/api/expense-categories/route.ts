import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { listExpenseCategories, createExpenseCategory } from "@/lib/services/expenseCategoryService";
import { expenseCategorySchema } from "@/lib/validators/expenseCategory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const categories = await listExpenseCategories();
    return NextResponse.json(categories);
  } catch (error) {
    console.error("GET /api/expense-categories failed:", error);
    return NextResponse.json({ error: "Could not load expense categories." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = expenseCategorySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const category = await createExpenseCategory(parsed.data);
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error("POST /api/expense-categories failed:", error);
    return NextResponse.json({ error: "Could not create expense category." }, { status: 500 });
  }
}
