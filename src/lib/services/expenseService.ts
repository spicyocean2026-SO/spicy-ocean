import mongoose from "mongoose";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";
import { ExpenseCreateInput, ExpenseQueryInput, ExpenseUpdateInput } from "@/lib/validators/expense";
import { Budget } from "@/models/Budget";
import { syncBudgetForMonth } from "@/lib/services/budgetService";

function objectId(value: string) {
  return mongoose.Types.ObjectId.isValid(value) ? new mongoose.Types.ObjectId(value) : null;
}

function dayRange(year: number, month: number, day: number) {
  if (!year || !month || !day || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const start = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(Date.UTC(year, month - 1, day + 1));
  return { $gte: start, $lt: end };
}

// Lets the search box also match a typed date — accepts ISO (2026-07-28),
// dd-mm-yyyy (28-07-2026) and the m/d/yyyy shown in the table (7/28/2026).
function parseSearchDateMatch(raw: string) {
  const value = raw.trim();
  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return dayRange(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const dashDMY = value.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dashDMY) return dayRange(Number(dashDMY[3]), Number(dashDMY[2]), Number(dashDMY[1]));

  const slashMDY = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMDY) return dayRange(Number(slashMDY[3]), Number(slashMDY[1]), Number(slashMDY[2]));

  return null;
}

function normalizeToDayStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function recomputeParentTotal(parent: any) {
  parent.totalCost = parent.items
    .filter((item: any) => !item.deletedAt)
    .reduce((sum: number, item: any) => sum + (item.totalCost || 0), 0);
}

function toExpenseResponse(parentDate: Date, parentId: string, item: any, categoryDoc: any) {
  return {
    id: String(item._id),
    batchId: parentId,
    date: parentDate,
    itemName: item.itemName,
    category: categoryDoc ? { id: String(categoryDoc._id), name: categoryDoc.name } : null,
    subcategory: item.subcategory,
    quantity: item.quantity,
    unit: item.unit,
    costPerUnit: item.costPerUnit,
    totalCost: item.totalCost,
    invoiceNumber: item.invoiceNumber,
    paymentMethod: item.paymentMethod,
    status: item.status,
    notes: item.notes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

type NewItemFields = {
  itemName?: string;
  category?: string;
  subcategory?: string;
  quantity?: number;
  unit?: string;
  costPerUnit?: number;
  invoiceNumber?: string;
  paymentMethod?: string;
  status?: string;
  notes?: string;
};

function buildNewItem(data: NewItemFields, userId?: string) {
  return {
    itemName: data.itemName,
    category: new mongoose.Types.ObjectId(data.category),
    subcategory: data.subcategory,
    quantity: data.quantity,
    unit: data.unit,
    costPerUnit: data.costPerUnit,
    totalCost: data.quantity * data.costPerUnit,
    invoiceNumber: data.invoiceNumber,
    paymentMethod: data.paymentMethod,
    status: data.status,
    notes: data.notes,
    createdBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    updatedBy: userId ? new mongoose.Types.ObjectId(userId) : undefined,
    deletedAt: null,
  };
}

export async function fetchExpenses(params: ExpenseQueryInput) {
  await connectDB();

  const dateMatch: Record<string, any> = {};
  if (params.dateFrom || params.dateTo) {
    dateMatch.date = {};
    if (params.dateFrom) {
      const from = new Date(params.dateFrom);
      if (!Number.isNaN(from.getTime())) dateMatch.date.$gte = from;
    }
    if (params.dateTo) {
      const to = new Date(params.dateTo);
      if (!Number.isNaN(to.getTime())) dateMatch.date.$lte = new Date(to.setHours(23, 59, 59, 999));
    }
  }

  const itemMatch: Record<string, any> = { "items.deletedAt": null };
  if (params.category) {
    const id = objectId(params.category);
    if (id) itemMatch["items.category"] = id;
  }
  if (params.status) {
    itemMatch["items.status"] = params.status;
  }

  const searchDateMatch = params.search ? parseSearchDateMatch(params.search) : null;
  const searchMatch: Record<string, any> | null = params.search
    ? {
        $or: [
          { "items.itemName": { $regex: params.search, $options: "i" } },
          { "items.invoiceNumber": { $regex: params.search, $options: "i" } },
          { "items.notes": { $regex: params.search, $options: "i" } },
          { "categoryDoc.name": { $regex: params.search, $options: "i" } },
          ...(searchDateMatch ? [{ date: searchDateMatch }] : []),
        ],
      }
    : null;

  const sortDirection = params.sortOrder === "asc" ? 1 : -1;
  const sortFieldMap: Record<string, string> = {
    date: "date",
    itemName: "items.itemName",
    quantity: "items.quantity",
    costPerUnit: "items.costPerUnit",
    totalCost: "items.totalCost",
  };
  const sortField = sortFieldMap[params.sortBy] ?? "date";

  const pipeline: any[] = [
    { $match: dateMatch },
    { $unwind: "$items" },
    { $match: itemMatch },
    {
      $lookup: {
        from: "expense-categories",
        localField: "items.category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $set: {
        categoryDoc: { $arrayElemAt: ["$categoryDoc", 0] },
      },
    },
  ];
  if (searchMatch) pipeline.push({ $match: searchMatch });

  const facetPipeline = [
    {
      $facet: {
        data: [
          { $sort: { [sortField]: sortDirection, "items._id": -1 } },
          { $skip: (params.page - 1) * params.limit },
          { $limit: params.limit },
          { $project: { _id: 1, date: 1, items: 1, categoryDoc: 1 } },
        ],
        totalCount: [{ $count: "count" }],
        totalAmount: [{ $group: { _id: null, sum: { $sum: "$items.totalCost" } } }],
      },
    },
  ];

  const result = await Expense.aggregate([...pipeline, ...facetPipeline]);
  const data = result[0]?.data ?? [];
  const totalCount = result[0]?.totalCount?.[0]?.count ?? 0;
  const totalAmount = result[0]?.totalAmount?.[0]?.sum ?? 0;

  const items = data.map((doc: any) =>
    toExpenseResponse(doc.date, String(doc._id), doc.items, doc.categoryDoc)
  );
  const summary = await buildExpenseSummary();
  return {
    items,
    meta: {
      page: params.page,
      limit: params.limit,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / params.limit)),
      totalAmount,
    },
    summary,
  };
}

export async function fetchExpenseById(itemId: string) {
  await connectDB();
  if (!mongoose.Types.ObjectId.isValid(itemId)) return null;
  const itemObjectId = new mongoose.Types.ObjectId(itemId);
  const result = await Expense.aggregate([
    { $match: { "items._id": itemObjectId } },
    { $unwind: "$items" },
    { $match: { "items._id": itemObjectId } },
    {
      $lookup: {
        from: "expense-categories",
        localField: "items.category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $set: {
        categoryDoc: { $arrayElemAt: ["$categoryDoc", 0] },
      },
    },
  ]);
  const doc = result[0];
  if (!doc) return null;
  return toExpenseResponse(doc.date, String(doc._id), doc.items, doc.categoryDoc);
}

// Writes every item for the batch into the single document that represents
// its date — one findOne+save for the whole batch, not one per item, so
// concurrent items never race to create duplicate date documents.
export async function createExpenseBatch(data: ExpenseCreateInput, userId?: string) {
  await connectDB();
  if (!(data.date instanceof Date) || Number.isNaN(data.date.getTime())) {
    throw new Error("Invalid date provided for expense");
  }
  for (const item of data.items) {
    if (!mongoose.Types.ObjectId.isValid(item.category)) {
      throw new Error("Invalid category id");
    }
  }

  const day = normalizeToDayStart(data.date);
  let parent = await Expense.findOne({ date: day });
  if (!parent) {
    parent = new Expense({ date: day, totalCost: 0, items: [] });
  }

  const shared = {
    invoiceNumber: data.invoiceNumber,
    paymentMethod: data.paymentMethod,
    status: data.status,
    notes: data.notes,
  };
  const startIndex = parent.items.length;
  data.items.forEach((item) => {
    parent.items.push(buildNewItem({ ...item, ...shared }, userId) as any);
  });
  recomputeParentTotal(parent);
  await parent.save();

  const savedItems = parent.items.slice(startIndex);
  try {
    await syncBudgetForMonth(day.getUTCFullYear(), day.getUTCMonth() + 1);
  } catch (err) {
    console.error("syncBudgetForMonth failed:", err instanceof Error ? err.message : err);
  }

  const results = await Promise.all(savedItems.map((item: any) => fetchExpenseById(String(item._id))));
  return results.filter(Boolean);
}

export async function updateExpense(id: string, data: ExpenseUpdateInput, userId?: string) {
  await connectDB();
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const itemObjectId = new mongoose.Types.ObjectId(id);
  const parent = await Expense.findOne({ "items._id": itemObjectId });
  if (!parent) return null;
  const item = parent.items.id(itemObjectId);
  if (!item) return null;

  const newDay = normalizeToDayStart(data.date);
  const sameDay = newDay.getTime() === parent.date.getTime();

  if (sameDay) {
    item.set({
      itemName: data.itemName,
      category: new mongoose.Types.ObjectId(data.category),
      subcategory: data.subcategory,
      quantity: data.quantity,
      unit: data.unit,
      costPerUnit: data.costPerUnit,
      totalCost: data.quantity * data.costPerUnit,
      invoiceNumber: data.invoiceNumber,
      paymentMethod: data.paymentMethod,
      status: data.status,
      notes: data.notes,
      updatedBy: userId ? new mongoose.Types.ObjectId(userId) : item.updatedBy,
    });
    recomputeParentTotal(parent);
    await parent.save();
    await syncBudgetForMonth(newDay.getUTCFullYear(), newDay.getUTCMonth() + 1);
    return fetchExpenseById(id);
  }

  // Date moved to a different day — relocate the item into that day's document.
  const oldDay = parent.date;
  const createdBy = item.createdBy;
  parent.items.pull(itemObjectId);
  recomputeParentTotal(parent);
  await parent.save();

  let target = await Expense.findOne({ date: newDay });
  if (!target) {
    target = new Expense({ date: newDay, totalCost: 0, items: [] });
  }
  target.items.push({
    ...buildNewItem(data, userId),
    createdBy: createdBy ?? (userId ? new mongoose.Types.ObjectId(userId) : undefined),
  } as any);
  recomputeParentTotal(target);
  await target.save();

  const newItem = target.items[target.items.length - 1];
  await syncBudgetForMonth(oldDay.getUTCFullYear(), oldDay.getUTCMonth() + 1);
  await syncBudgetForMonth(newDay.getUTCFullYear(), newDay.getUTCMonth() + 1);
  return fetchExpenseById(String(newItem._id));
}

export async function softDeleteExpense(id: string, userId?: string) {
  await connectDB();
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const itemObjectId = new mongoose.Types.ObjectId(id);
  const parent = await Expense.findOne({ "items._id": itemObjectId });
  if (!parent) return null;
  const item = parent.items.id(itemObjectId);
  if (!item || item.deletedAt) return null;

  item.deletedAt = new Date();
  item.updatedBy = userId ? new mongoose.Types.ObjectId(userId) : item.updatedBy;
  recomputeParentTotal(parent);
  await parent.save();
  await syncBudgetForMonth(parent.date.getUTCFullYear(), parent.date.getUTCMonth() + 1);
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
    { $unwind: "$items" },
    { $match: { "items.deletedAt": null } },
    {
      $lookup: {
        from: "expense-categories",
        localField: "items.category",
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
            $cond: [{ $gte: ["$date", today] }, "$items.totalCost", 0],
          },
        },
        week: {
          $sum: {
            $cond: [{ $gte: ["$date", weekStart] }, "$items.totalCost", 0],
          },
        },
        month: {
          $sum: {
            $cond: [{ $gte: ["$date", monthStart] }, "$items.totalCost", 0],
          },
        },
        lastMonth: {
          $sum: {
            $cond: [{ $and: [{ $gte: ["$date", lastMonthStart] }, { $lt: ["$date", monthStart] }] }, "$items.totalCost", 0],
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
              "$items.totalCost",
              0,
            ],
          },
        },
        itemsPurchased: { $sum: "$items.quantity" },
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
