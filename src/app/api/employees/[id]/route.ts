import { NextResponse } from "next/server";
import { requireRole } from "@/lib/session";
import { getEmployeeById, updateEmployee, deleteEmployee } from "@/lib/services/employeeService";
import { employeeSchema } from "@/lib/validators/employee";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireRole(["owner"]);
    if ("response" in auth) return auth.response;

    const { id } = await params;
    const employee = await getEmployeeById(id);
    if (!employee) return NextResponse.json({ error: "Employee not found." }, { status: 404 });
    return NextResponse.json(employee);
  } catch (error) {
    console.error("GET /api/employees/:id failed:", error);
    return NextResponse.json({ error: "Could not load employee." }, { status: 500 });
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
    const parsed = employeeSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }

    const { id } = await params;
    const employee = await updateEmployee(id, parsed.data);
    if (!employee) return NextResponse.json({ error: "Employee not found." }, { status: 404 });
    return NextResponse.json(employee);
  } catch (error) {
    console.error("PUT /api/employees/:id failed:", error);
    return NextResponse.json({ error: "Could not update employee." }, { status: 500 });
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
    await deleteEmployee(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/employees/:id failed:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not delete employee." }, { status: 500 });
  }
}
