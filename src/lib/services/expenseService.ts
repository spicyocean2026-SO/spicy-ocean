import mongoose from "mongoose";
import { Expense } from "@/models/Expense";
import { connectDB } from "@/lib/mongodb";
import { ExpenseCreateInput, ExpenseQueryInput } from "@/lib/validators/expense";
import { Budget } from "@/models/Budget";
import { syncBudgetForMonth } from "@/lib/services/budgetService";

function objectId(value: string) {
  return mongoose.Types.ObjectId.isValid(value) ? new mongoose.Types.ObjectId(value) : null;
}

function normalizeToDayStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function recomputeParentTotal(parent: any) {
  parent.totalCost = parent.items
    .filter((item: any) => !item.deletedAt)
    .reduce((sum: number, item: any) => sum + (item.totalCost || 0), 0);
}

function toExpenseResponse(parentDate: Date, parentId: string, item: any, categoryDoc: any, supplierDoc: any) {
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
    supplier: supplierDoc ? { id: String(supplierDoc._id), supplierName: supplierDoc.supplierName } : null,
    invoiceNumber: item.invoiceNumber,
    paymentMethod: item.paymentMethod,
    status: item.status,
    notes: item.notes,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

function buildNewItem(data: ExpenseCreateInput, userId?: string) {
  return {
    itemName: data.itemName,
    category: new mongoose.Types.ObjectId(data.category),
    subcategory: data.subcategory,
    quantity: data.quantity,
    unit: data.unit,
    costPerUnit: data.costPerUnit,
    totalCost: data.quantity * data.costPerUnit,
    supplier: new mongoose.Types.ObjectId(data.supplier),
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
  if (params.supplier) {
    const id = objectId(params.supplier);
    if (id) itemMatch["items.supplier"] = id;
  }
  if (params.status) {
    itemMatch["items.status"] = params.status;
  }

  const searchMatch: Record<string, any> | null = params.search
    ? {
        $or: [
          { "items.itemName": { $regex: params.search, $options: "i" } },
          { "items.invoiceNumber": { $regex: params.search, $options: "i" } },
          { "items.notes": { $regex: params.search, $options: "i" } },
          { "categoryDoc.name": { $regex: params.search, $options: "i" } },
          { "supplierDoc.supplierName": { $regex: params.search, $options: "i" } },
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
        from: "categories",
        localField: "items.category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $lookup: {
        from: "suppliers",
        localField: "items.supplier",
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
  ];
  if (searchMatch) pipeline.push({ $match: searchMatch });

  const facetPipeline = [
    {
      $facet: {
        data: [
          { $sort: { [sortField]: sortDirection, "items._id": -1 } },
          { $skip: (params.page - 1) * params.limit },
          { $limit: params.limit },
          { $project: { _id: 1, date: 1, items: 1, categoryDoc: 1, supplierDoc: 1 } },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const result = await Expense.aggregate([...pipeline, ...facetPipeline]);
  const data = result[0]?.data ?? [];
  const totalCount = result[0]?.totalCount?.[0]?.count ?? 0;

  const items = data.map((doc: any) =>
    toExpenseResponse(doc.date, String(doc._id), doc.items, doc.categoryDoc, doc.supplierDoc)
  );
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
        from: "categories",
        localField: "items.category",
        foreignField: "_id",
        as: "categoryDoc",
      },
    },
    {
      $lookup: {
        from: "suppliers",
        localField: "items.supplier",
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
  const doc = result[0];
  if (!doc) return null;
  return toExpenseResponse(doc.date, String(doc._id), doc.items, doc.categoryDoc, doc.supplierDoc);
}

export async function createExpense(data: ExpenseCreateInput, userId?: string) {
  await connectDB();
  if (!(data.date instanceof Date) || Number.isNaN(data.date.getTime())) {
    throw new Error("Invalid date provided for expense");
  }
  if (!mongoose.Types.ObjectId.isValid(data.category)) {
    throw new Error("Invalid category id");
  }
  if (!mongoose.Types.ObjectId.isValid(data.supplier)) {
    throw new Error("Invalid supplier id");
  }

  const day = normalizeToDayStart(data.date);
  let parent = await Expense.findOne({ date: day });
  if (!parent) {
    parent = new Expense({ date: day, totalCost: 0, items: [] });
  }

  parent.items.push(buildNewItem(data, userId) as any);
  recomputeParentTotal(parent);
  await parent.save();

  const newItem = parent.items[parent.items.length - 1];
  try {
    await syncBudgetForMonth(day.getUTCFullYear(), day.getUTCMonth() + 1);
  } catch (err) {
    console.error("syncBudgetForMonth failed:", err instanceof Error ? err.message : err);
  }
  return fetchExpenseById(String(newItem._id));
}

export async function updateExpense(id: string, data: ExpenseCreateInput, userId?: string) {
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
      supplier: new mongoose.Types.ObjectId(data.supplier),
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
        from: "categories",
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
