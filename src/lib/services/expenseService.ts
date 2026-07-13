import mongoose from "mongoose";
import { Expense } from "@/models/Expense";
import { Category } from "@/models/Category";
import { Supplier } from "@/models/Supplier";
import { connectDB } from "@/lib/mongodb";
import { ExpenseCreateInput, ExpenseQueryInput, ExpenseUpdateInput } from "@/lib/validators/expense";
import { Budget } from "@/models/Budget";
import { getMonthlyExpenseTotal, syncBudgetForMonth } from "@/lib/services/budgetService";

function objectId(value: string) {
  return mongoose.Types.ObjectId.isValid(value) ? new mongoose.Types.ObjectId(value) : null;
}

function toExpenseResponse(doc: any) {
  return {
    id: String(doc._id),
    date: doc.date,
    itemName: doc.itemName,
    category: doc.categoryDoc ? { id: String(doc.categoryDoc._id), name: doc.categoryDoc.name } : null,
    subcategory: doc.subcategory,
    quantity: doc.quantity,
    unit: doc.unit,
    costPerUnit: doc.costPerUnit,
    totalCost: doc.totalCost,
    supplier: doc.supplierDoc ? { id: String(doc.supplierDoc._id), supplierName: doc.supplierDoc.supplierName } : null,
    invoiceNumber: doc.invoiceNumber,
    paymentMethod: doc.paymentMethod,
    status: doc.status,
    notes: doc.notes,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function fetchExpenses(params: ExpenseQueryInput) {
  await connectDB();

  const match: Record<string, any> = { deletedAt: null };
  if (params.category) {
    const id = objectId(params.category);
    if (id) match.category = id;
  }
  if (params.supplier) {
    const id = objectId(params.supplier);
    if (id) match.supplier = id;
  }
  if (params.status) {
    match.status = params.status;
  }
  if (params.dateFrom || params.dateTo) {
    match.date = {};
    if (params.dateFrom) {
      const from = new Date(params.dateFrom);
      if (!Number.isNaN(from.getTime())) match.date.$gte = from;
    }
    if (params.dateTo) {
      const to = new Date(params.dateTo);
      if (!Number.isNaN(to.getTime())) match.date.$lte = new Date(to.setHours(23, 59, 59, 999));
    }
  }

  const searchMatch: Record<string, any> | null = params.search
    ? {
        $or: [
          { itemName: { $regex: params.search, $options: "i" } },
          { invoiceNumber: { $regex: params.search, $options: "i" } },
          { notes: { $regex: params.search, $options: "i" } },
          { "categoryDoc.name": { $regex: params.search, $options: "i" } },
          { "supplierDoc.supplierName": { $regex: params.search, $options: "i" } },
        ],
      }
    : null;

  const sortDirection = params.sortOrder === "asc" ? 1 : -1;
  const allowedSort = ["date", "itemName", "quantity", "costPerUnit", "totalCost"] as const;
  const sortBy = allowedSort.includes(params.sortBy) ? params.sortBy : "date";

  const pipeline: any[] = [{ $match: match }];
  pipeline.push(
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $lookup: {
        from: "suppliers",
        localField: "supplier",
        foreignField: "_id",
        as: "supplierDoc",
      },
    },
    {
      $set: {
        categoryDoc: { $arrayElemAt: ["$categoryDoc", 0] },
        supplierDoc: { $arrayElemAt: ["$supplierDoc", 0] },
      },
    }
  );
  if (searchMatch) pipeline.push({ $match: searchMatch });

  const facetPipeline = [
    {
      $facet: {
        data: [
          { $sort: { [sortBy]: sortDirection, _id: -1 } },
          { $skip: (params.page - 1) * params.limit },
          { $limit: params.limit },
          { $project: { categoryDoc: 1, supplierDoc: 1, itemName: 1, subcategory: 1, date: 1, quantity: 1, unit: 1, costPerUnit: 1, totalCost: 1, invoiceNumber: 1, paymentMethod: 1, status: 1, notes: 1, createdAt: 1, updatedAt: 1 } },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const result = await Expense.aggregate([...pipeline, ...facetPipeline]);
  const data = result[0]?.data ?? [];
  const totalCount = result[0]?.totalCount?.[0]?.count ?? 0;

  const items = data.map(toExpenseResponse);
  const summary = await buildExpenseSummary();
  return {
    items,
    meta: {
      page: params.page,
      limit: params.limit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / params.limit)),
    },
    summary,
  };
}

export async function fetchExpenseById(id: string) {
  await connectDB();
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Expense.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(id), deletedAt: null } },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $lookup: {
        from: "suppliers",
        localField: "supplier",
        foreignField: "_id",
        as: "supplierDoc",
      },
    },
    {
      $set: {
        categoryDoc: { $arrayElemAt: ["$categoryDoc", 0] },
        supplierDoc: { $arrayElemAt: ["$supplierDoc", 0] },
      },
    },
  ]);
  return doc[0] ? toExpenseResponse(doc[0]) : null;
}

export async function createExpense(data: ExpenseCreateInput, userId?: string) {
  await connectDB();
  // Validate date and ids early for clearer errors
  if (!(data.date instanceof Date) || Number.isNaN(data.date.getTime())) {
    throw new Error("Invalid date provided for expense");
  }
  if (!mongoose.Types.ObjectId.isValid(data.category)) {
    throw new Error("Invalid category id");
  }
  if (!mongoose.Types.ObjectId.isValid(data.supplier)) {
    throw new Error("Invalid supplier id");
  }

  const expense = await Expense.create({
    ...data,
    category: new mongoose.Types.ObjectId(data.category),
    supplier: new mongoose.Types.ObjectId(data.supplier),
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    updatedBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    deletedAt: null,
  });
  try {
    await syncBudgetForMonth(data.date.getUTCFullYear(), data.date.getUTCMonth() + 1);
  } catch (err) {
    console.error("syncBudgetForMonth failed:", err instanceof Error ? err.message : err);
  }
  return fetchExpenseById(String(expense._id));
}

export async function updateExpense(id: string, data: ExpenseUpdateInput, userId?: string) {
  await connectDB();
  const existing = await Expense.findOne({ _id: id, deletedAt: null });
  if (!existing) return null;
  const originalDate = existing.date;
  existing.set({
    date: data.date,
    itemName: data.itemName,
    category: new mongoose.Types.ObjectId(data.category),
    subcategory: data.subcategory,
    quantity: data.quantity,
    unit: data.unit,
    costPerUnit: data.costPerUnit,
    supplier: new mongoose.Types.ObjectId(data.supplier),
    invoiceNumber: data.invoiceNumber,
    paymentMethod: data.paymentMethod,
    status: data.status,
    notes: data.notes,
    updatedBy: userId ? new mongoose.Types.ObjectId(userId) : existing.updatedBy,
  });
  await existing.save();
  await syncBudgetForMonth(originalDate.getUTCFullYear(), originalDate.getUTCMonth() + 1);
  await syncBudgetForMonth(data.date.getUTCFullYear(), data.date.getUTCMonth() + 1);
  return fetchExpenseById(id);
}

export async function softDeleteExpense(id: string, userId?: string) {
  await connectDB();
  const existing = await Expense.findOne({ _id: id, deletedAt: null });
  if (!existing) return null;
  existing.deletedAt = new Date();
  existing.updatedBy = userId ? new mongoose.Types.ObjectId(userId) : existing.updatedBy;
  await existing.save();
  await syncBudgetForMonth(existing.date.getUTCFullYear(), existing.date.getUTCMonth() + 1);
  return true;
}

export async function buildExpenseSummary() {
  await connectDB();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(today);
  weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const stats = await Expense.aggregate([
    { $match: { deletedAt: null } },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $unwind: {
        path: "$categoryDoc",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $group: {
        _id: null,
        today: {
          $sum: {
            $cond: [{ $gte: ["$date", today] }, "$totalCost", 0],
          },
        },
        week: {
          $sum: {
            $cond: [{ $gte: ["$date", weekStart] }, "$totalCost", 0],
          },
        },
        month: {
          $sum: {
            $cond: [{ $gte: ["$date", monthStart] }, "$totalCost", 0],
          },
        },
        lastMonth: {
          $sum: {
            $cond: [{ $and: [{ $gte: ["$date", lastMonthStart] }, { $lt: ["$date", monthStart] }] }, "$totalCost", 0],
          },
        },
        inventoryCost: {
          $sum: {
            $cond: [
              { $or: [
                { $eq: ["$categoryDoc.status", "active"] },
                { $eq: ["$categoryDoc.name", "Vegetables"] },
                { $eq: ["$categoryDoc.name", "Meat"] },
                { $eq: ["$categoryDoc.name", "Seafood"] },
                { $eq: ["$categoryDoc.name", "Groceries"] },
              ] },
              "$totalCost",
              0,
            ],
          },
        },
        itemsPurchased: { $sum: "$quantity" },
      },
    },
  ]);

  const values = stats[0] ?? { today: 0, week: 0, month: 0, lastMonth: 0, inventoryCost: 0, itemsPurchased: 0 };
  const budgetDoc = await Budget.findOne({ year: currentYear, month: currentMonth }).lean();
  const usedAmount = budgetDoc ? budgetDoc.monthlyBudget - budgetDoc.remainingBudget : 0;
  const remainingAmount = budgetDoc ? budgetDoc.remainingBudget : 0;
  const monthlyBudget = budgetDoc ? budgetDoc.monthlyBudget : 0;
  const usedPercent = monthlyBudget > 0 ? Math.min(100, Math.round((usedAmount / monthlyBudget) * 100)) : 0;
  const remainingPercent = monthlyBudget > 0 ? Math.max(0, 100 - usedPercent) : 0;

  return {
    thisMonthExpense: values.month,
    todayExpense: values.today,
    thisWeekExpense: values.week,
    lastMonthExpense: values.lastMonth,
    inventoryCost: values.inventoryCost,
    itemsPurchased: values.itemsPurchased,
    budget: {
      month: currentMonth,
      year: currentYear,
      monthlyBudget,
      remainingBudget: remainingAmount,
      usedAmount,
      remainingAmount,
      usedPercent,
      remainingPercent,
    },
  };
}
