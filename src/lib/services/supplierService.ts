import { Supplier } from "@/models/Supplier";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";
import { SupplierInput } from "@/lib/validators/supplier";

export async function listSuppliers(status?: string) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return Supplier.find(filter).sort({ supplierName: 1 }).lean();
}

export async function getSupplierById(id: string) {
  await connectDB();
  return Supplier.findById(id).lean();
}

export async function createSupplier(data: SupplierInput) {
  await connectDB();
  return Supplier.create(data);
}

export async function updateSupplier(id: string, data: Partial<SupplierInput>) {
  await connectDB();
  return Supplier.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteSupplier(id: string) {
  await connectDB();
  const linked = await Expense.exists({ items: { $elemMatch: { supplier: id, deletedAt: null } } });
  if (linked) {
    throw new Error("Supplier is still used by expenses and cannot be removed.");
  }
  return Supplier.findByIdAndDelete(id).lean();
}
