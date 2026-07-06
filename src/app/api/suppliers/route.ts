import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { listSuppliers, createSupplier } from "@/lib/services/supplierService";
import { supplierSchema } from "@/lib/validators/supplier";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireRole();
    if ("response" in auth) return auth.response;

    const suppliers = await listSuppliers();
    return NextResponse.json(suppliers);
  } catch (error) {
    console.error("GET /api/suppliers failed:", error);
    return NextResponse.json({ error: "Could not load suppliers." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = supplierSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const supplier = await createSupplier(parsed.data);
    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error("POST /api/suppliers failed:", error);
    return NextResponse.json({ error: "Could not create supplier." }, { status: 500 });
  }
}
