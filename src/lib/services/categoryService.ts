import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";

type CategoryPayload = {
  name?: string;
  icon?: string;
  color?: string;
  status?: "active" | "inactive";
};

export async function listCategories(status?: string) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return Category.find(filter).sort({ name: 1 }).lean();
}

export async function getCategoryById(id: string) {
  await connectDB();
  return Category.findById(id).lean();
}

export async function createCategory(data: CategoryPayload) {
  await connectDB();
  return Category.create(data);
}

export async function updateCategory(id: string, data: CategoryPayload) {
  await connectDB();
  return Category.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteCategory(id: string) {
  await connectDB();
  const linked = await Expense.exists({ items: { $elemMatch: { category: id, deletedAt: null } } });
  if (linked) {
    throw new Error("Category is still used by expenses and cannot be removed.");
  }
  return Category.findByIdAndDelete(id).lean();
}
