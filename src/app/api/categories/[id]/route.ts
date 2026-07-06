import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getCategoryById, updateCategory, deleteCategory } from "@/lib/services/categoryService";
import { categorySchema } from "@/lib/validators/category";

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
    const category = await getCategoryById(id);
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    return NextResponse.json(category);
  } catch (error) {
    console.error("GET /api/categories/:id failed:", error);
    return NextResponse.json({ error: "Could not load category." }, { status: 500 });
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
    const parsed = categorySchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { id } = await params;
    const category = await updateCategory(id, parsed.data);
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    return NextResponse.json(category);
  } catch (error) {
    console.error("PUT /api/categories/:id failed:", error);
    return NextResponse.json({ error: "Could not update category." }, { status: 500 });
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
    await deleteCategory(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/categories/:id failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete category." }, { status: 500 });
  }
}
