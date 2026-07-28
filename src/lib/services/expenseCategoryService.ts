import { ExpenseCategory } from "@/models/ExpenseCategory";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";

type ExpenseCategoryPayload = {
  name?: string;
  icon?: string;
  color?: string;
  status?: "active" | "inactive";
};

export async function listExpenseCategories(status?: string) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return ExpenseCategory.find(filter).sort({ name: 1 }).lean();
}

export async function getExpenseCategoryById(id: string) {
  await connectDB();
  return ExpenseCategory.findById(id).lean();
}

export async function createExpenseCategory(data: ExpenseCategoryPayload) {
  await connectDB();
  return ExpenseCategory.create(data);
}

export async function updateExpenseCategory(id: string, data: ExpenseCategoryPayload) {
  await connectDB();
  return ExpenseCategory.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteExpenseCategory(id: string) {
  await connectDB();
  const linked = await Expense.exists({ items: { $elemMatch: { category: id, deletedAt: null } } });
  if (linked) {
    throw new Error("Expense category is still used by expenses and cannot be removed.");
  }
  return ExpenseCategory.findByIdAndDelete(id).lean();
}
