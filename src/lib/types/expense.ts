export type CategoryOption = {
  id: string;
  name: string;
};

export type SupplierOption = {
  id: string;
  supplierName: string;
};

export type ExpenseResponse = {
  id: string;
  /** id of the shared per-date document this item belongs to — items sharing a batchId were saved together */
  batchId: string;
  date: string;
  itemName: string;
  category: CategoryOption | null;
  subcategory: string;
  quantity: number;
  unit: string;
  costPerUnit: number;
  totalCost: number;
  supplier: SupplierOption | null;
  invoiceNumber: string;
  paymentMethod: string;
  status: "paid" | "pending";
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
};

export type ExpenseSummary = {
  thisMonthExpense: number;
  todayExpense: number;
  thisWeekExpense: number;
  lastMonthExpense: number;
  inventoryCost: number;
  itemsPurchased: number;
  budget: {
    month: number;
    year: number;
    monthlyBudget: number;
    remainingBudget: number;
    usedAmount: number;
    remainingAmount: number;
    usedPercent: number;
    remainingPercent: number;
  };
};

export type ExpenseListResponse = {
  items: ExpenseResponse[];
  meta: PaginationMeta;
  summary: ExpenseSummary;
};
