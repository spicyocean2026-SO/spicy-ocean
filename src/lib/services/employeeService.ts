import { Employee } from "@/models/Employee";
import { connectDB } from "@/lib/mongodb";
import { EmployeeInput } from "@/lib/validators/employee";

export async function listEmployees(status?: string) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return Employee.find(filter).sort({ name: 1 }).lean();
}

export async function getEmployeeById(id: string) {
  await connectDB();
  return Employee.findById(id).lean();
}

export async function createEmployee(data: EmployeeInput) {
  await connectDB();
  return Employee.create(data);
}

export async function updateEmployee(id: string, data: Partial<EmployeeInput>) {
  await connectDB();
  return Employee.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteEmployee(id: string) {
  await connectDB();
  return Employee.findByIdAndDelete(id).lean();
}
