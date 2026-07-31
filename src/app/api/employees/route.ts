import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { listEmployees, createEmployee } from "@/lib/services/employeeService";
import { employeeSchema } from "@/lib/validators/employee";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const employees = await listEmployees();
    return NextResponse.json(employees);
  } catch (error) {
    console.error("GET /api/employees failed:", error);
    return NextResponse.json({ error: "Could not load employees." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const payload = await request.json();
    const parsed = employeeSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const employee = await createEmployee(parsed.data);
    return NextResponse.json(employee, { status: 201 });
  } catch (error) {
    console.error("POST /api/employees failed:", error);
    return NextResponse.json({ error: "Could not create employee." }, { status: 500 });
  }
}
