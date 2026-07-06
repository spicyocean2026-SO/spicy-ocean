import mongoose from "mongoose";
import { Budget } from "@/models/Budget";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";

export async function getMonthlyExpenseTotal(year: number, month: number) {
  await connectDB();
  const start = new Date(year, month - 1, 1);
  const end = month === 12 ? new Date(year + 1, 0, 1) : new Date(year, month, 1);
  const result = await Expense.aggregate([
    { $match: { deletedAt: null, date: { $gte: start, $lt: end } } },
    { $group: { _id: null, total: { $sum: "$totalCost" } } },
  ]);
  return result[0]?.total ?? 0;
}

export async function getBudgetEntry(year: number, month: number) {
  await connectDB();
  return Budget.findOne({ year, month }).lean();
}

export async function upsertBudget(year: number, month: number, monthlyBudget: number) {
  await connectDB();
  const spent = await getMonthlyExpenseTotal(year, month);
  const remainingBudget = Math.max(0, monthlyBudget - spent);
  return Budget.findOneAndUpdate(
    { year, month },
    { monthlyBudget, remainingBudget },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();
}

export async function syncBudgetForMonth(year: number, month: number) {
  await connectDB();
  const budgetDoc = await Budget.findOne({ year, month });
  if (!budgetDoc) {
    return null;
  }
  const spent = await getMonthlyExpenseTotal(year, month);
  budgetDoc.remainingBudget = Math.max(0, budgetDoc.monthlyBudget - spent);
  await budgetDoc.save();
  return budgetDoc.toObject();
}

export async function getCurrentBudget() {
  const now = new Date();
  return getBudgetEntry(now.getFullYear(), now.getMonth() + 1);
}

export async function recalculateBudgetForExpenseChange(oldDate: Date | null, newDate: Date | null) {
  const yearsAndMonths = new Set<string>();
  if (oldDate) {
    yearsAndMonths.add(`${oldDate.getUTCFullYear()}-${oldDate.getUTCMonth() + 1}`);
  }
  if (newDate) {
    yearsAndMonths.add(`${newDate.getUTCFullYear()}-${newDate.getUTCMonth() + 1}`);
  }
  const results = [];
  for (const entry of yearsAndMonths) {
    const [year, month] = entry.split("-").map(Number);
    const budgetDoc = await Budget.findOne({ year, month });
    if (!budgetDoc) continue;
    results.push(await syncBudgetForMonth(year, month));
  }
  return results;
}
