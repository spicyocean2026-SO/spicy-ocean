import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getSupplierById, updateSupplier, deleteSupplier } from "@/lib/services/supplierService";
import { supplierSchema } from "@/lib/validators/supplier";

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
    const supplier = await getSupplierById(id);
    if (!supplier) return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    return NextResponse.json(supplier);
  } catch (error) {
    console.error("GET /api/suppliers/:id failed:", error);
    return NextResponse.json({ error: "Could not load supplier." }, { status: 500 });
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
    const parsed = supplierSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { id } = await params;
    const supplier = await updateSupplier(id, parsed.data);
    if (!supplier) return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    return NextResponse.json(supplier);
  } catch (error) {
    console.error("PUT /api/suppliers/:id failed:", error);
    return NextResponse.json({ error: "Could not update supplier." }, { status: 500 });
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
    await deleteSupplier(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/suppliers/:id failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete supplier." }, { status: 500 });
  }
}
