import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getResortById, updateResort, deleteResort } from "@/lib/services/resortService";
import { resortSchema } from "@/lib/validators/resort";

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
    const resort = await getResortById(id);
    if (!resort) return NextResponse.json({ error: "Resort not found." }, { status: 404 });
    return NextResponse.json(resort);
  } catch (error) {
    console.error("GET /api/resorts/:id failed:", error);
    return NextResponse.json({ error: "Could not load resort." }, { status: 500 });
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
    const parsed = resortSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { id } = await params;
    const resort = await updateResort(id, parsed.data);
    if (!resort) return NextResponse.json({ error: "Resort not found." }, { status: 404 });
    return NextResponse.json(resort);
  } catch (error) {
    console.error("PUT /api/resorts/:id failed:", error);
    return NextResponse.json({ error: "Could not update resort." }, { status: 500 });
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
    await deleteResort(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/resorts/:id failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete resort." }, { status: 500 });
  }
}
