import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { listResorts, createResort } from "@/lib/services/resortService";
import { resortSchema } from "@/lib/validators/resort";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public: the signup form (unauthenticated) needs this list to let a new
// "Resort Owner" account pick which resort they manage.
export async function GET() {
  try {
    const resorts = await listResorts();
    return NextResponse.json(resorts);
  } catch (error) {
    console.error("GET /api/resorts failed:", error);
    return NextResponse.json({ error: "Could not load resorts." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = resortSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const resort = await createResort(parsed.data);
    return NextResponse.json(resort, { status: 201 });
  } catch (error) {
    console.error("POST /api/resorts failed:", error);
    return NextResponse.json({ error: "Could not create resort." }, { status: 500 });
  }
}
