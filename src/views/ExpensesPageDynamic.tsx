"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  CalendarDays,
  CalendarRange,
  Package,
  ShoppingBag,
  PiggyBank,
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Eye,
  AlertTriangle,
  Receipt,
  Filter,
  Upload,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";
import { buildQueryString, fetcher } from "@/lib/api";
import { useBudget } from "@/hooks/useBudget";
import { useUpdateBudget } from "@/hooks/useBudgetActions";
import { useCreateExpenseCategory, useExpenseCategories } from "@/hooks/useExpenseCategories";
import { useCreateExpense, useDeleteExpense, useExpenses, useUpdateExpense } from "@/hooks/useExpenses";
import type { ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseQueryInput } from "@/lib/validators/expense";
import type { ExpenseResponse, ExpenseListResponse } from "@/lib/types/expense";
import type { BudgetResponse } from "@/lib/types/budget";
import type { ExpenseCategory } from "@/lib/types/expenseCategory";
import PinGate from "@/components/PinGate";

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque"] as const;
const STATUS_OPTIONS = ["all", "paid", "pending"] as const;
const UNITS = ["Kg", "Gram", "Litre", "Packet", "Piece", "Box", "Dozen", "Bag", "Unit", "Other"];
const OTHER_CATEGORY_VALUE = "__other__";
const CATEGORY_GROUPS = {
  Inventory: ["Chicken", "Prawns", "Fish", "Rice", "Oil", "Vegetables", "Spices", "Dairy Products", "Beverages"],
  Operations: ["Electricity", "Water", "Gas", "Internet"],
  Staff: ["Salaries", "Incentives"],
  Maintenance: ["Repairs", "Cleaning", "Equipment Maintenance"],
  Marketing: ["Ads", "Social Media Promotions"],
  Other: ["Other Expenses"],
};

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const PIE_COLORS = ["#EA6113", "#F88F22", "#F88931", "#FFE383", "#FFB562", "#C94A0B", "#FFD27A", "#FF7A3D"];

type ItemRow = {
  itemName: string;
  category: string;
  quantity: number;
  unit: string;
  totalCost: number;
  // Per-item date — set when a row is imported from Excel with its own Date
  // column. Falls back to the shared batchDate when unset.
  date?: string;
  // Marks rows imported from Excel — only those rows get an editable date
  // field, since manual rows share the batch date above.
  fromExcel?: boolean;
  // Draft name typed when category is set to the "Other" sentinel value.
  newCategoryName?: string;
};

const emptyItemRow: ItemRow = {
  itemName: "",
  category: "",
  quantity: 0,
  unit: "Kg",
  totalCost: 0,
};

const ExpensesPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_OPTIONS[number]>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseResponse | null>(null);
  const [viewingExpense, setViewingExpense] = useState<ExpenseResponse | null>(null);
  const [budgetValue, setBudgetValue] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  // Shared fields for the whole batch — one date/invoice can cover multiple line items
  const [batchDate, setBatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [batchInvoiceNumber, setBatchInvoiceNumber] = useState("");
  const [batchPaymentMethod, setBatchPaymentMethod] = useState<typeof PAYMENT_METHODS[number]>("Cash");
  const [batchStatus, setBatchStatus] = useState<"paid" | "pending">("paid");
  const [batchNotes, setBatchNotes] = useState("");
  const [items, setItems] = useState<ItemRow[]>([emptyItemRow]);

  const budgetQuery = useBudget();
  const budgetActions = useUpdateBudget();
  const categoriesQuery = useExpenseCategories();
  const createCategory = useCreateExpenseCategory();
  const excelInputRef = useRef<HTMLInputElement>(null);
  const [importingExcel, setImportingExcel] = useState(false);

  const filters = useMemo<ExpenseQueryInput>(
    () => ({
      page,
      limit: 8,
      search: search.trim() || undefined,
      category: categoryFilter === "all" ? undefined : categoryFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      sortBy: "date",
      sortOrder: "desc",
    }),
    [page, search, categoryFilter, statusFilter, dateFrom, dateTo]
  );

  const expensesQuery = useExpenses(filters);
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const budgetData = budgetQuery.data as BudgetResponse | undefined;

  useEffect(() => {
    if (budgetData) {
      setBudgetValue(budgetData.monthlyBudget);
    }
  }, [budgetData]);

  const makeEmptyItem = (): ItemRow => ({
    ...emptyItemRow,
    category: categoriesQuery.data?.[0]?._id ?? "",
  });

  const openAdd = () => {
    setSelectedExpense(null);
    setBatchDate(new Date().toISOString().slice(0, 10));
    setBatchInvoiceNumber("");
    setBatchPaymentMethod("Cash");
    setBatchStatus("paid");
    setBatchNotes("");
    setItems([makeEmptyItem()]);
    setFormOpen(true);
  };

  const openEdit = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setViewingExpense(null);
    setBatchDate(expense.date.slice(0, 10));
    setBatchInvoiceNumber(expense.invoiceNumber);
    setBatchPaymentMethod(expense.paymentMethod as typeof PAYMENT_METHODS[number]);
    setBatchStatus(expense.status);
    setBatchNotes(expense.notes);
    setItems([{
      itemName: expense.itemName,
      category: expense.category?.id ?? "",
      quantity: expense.quantity,
      unit: expense.unit,
      totalCost: expense.totalCost,
    }]);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setSelectedExpense(null);
  };

  const addItemRow = () => setItems((prev) => [...prev, makeEmptyItem()]);
  const removeItemRow = (index: number) => setItems((prev) => prev.filter((_, i) => i !== index));
  const updateItemRow = (index: number, patch: Partial<ItemRow>) =>
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const grandTotal = items.reduce((sum, item) => sum + item.totalCost, 0);

  // Accepts columns named Item/Category/Qty/Unit/"Total Cost" in any order.
  const findHeaderIndex = (headers: string[], ...names: string[]) => {
    const normalized = headers.map((h) => h.trim().toLowerCase());
    for (const name of names) {
      const idx = normalized.indexOf(name);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  // Excel serial dates count days since 1899-12-30 (Excel's epoch quirk).
  const excelSerialToDate = (serial: number) => new Date(Date.UTC(1899, 11, 30) + serial * 86400000);

  const normalizeDateValue = (raw: unknown): string | null => {
    if (raw instanceof Date && !isNaN(raw.getTime())) return raw.toISOString().slice(0, 10);
    if (typeof raw === "number") {
      const d = excelSerialToDate(raw);
      if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    }
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) return null;
      const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
      const dmy = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
      if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
    }
    return null;
  };

  const resolvePaymentMethod = (raw: string): typeof PAYMENT_METHODS[number] | undefined =>
    PAYMENT_METHODS.find((p) => p.toLowerCase() === raw.trim().toLowerCase());

  const resolveStatus = (raw: string): "paid" | "pending" | undefined => {
    const v = raw.trim().toLowerCase();
    return v === "paid" || v === "pending" ? v : undefined;
  };

  type BatchMeta = { date?: string; paymentMethod?: typeof PAYMENT_METHODS[number]; status?: "paid" | "pending"; invoiceNumber?: string };

  const applyBatchMeta = (meta: BatchMeta) => {
    if (meta.date) setBatchDate(meta.date);
    if (meta.paymentMethod) setBatchPaymentMethod(meta.paymentMethod);
    if (meta.status) setBatchStatus(meta.status);
    if (meta.invoiceNumber) setBatchInvoiceNumber(meta.invoiceNumber);
  };

  const importRowsFromExcel = async (
    rows: { itemName: string; categoryName: string; quantity: number; unit: string; totalCost: number; date?: string }[]
  ) => {
    if (rows.length === 0) {
      toast.error("No item rows found in the file");
      return;
    }

    const existing = new Map(
      (categoriesQuery.data ?? []).map((c) => [c.name.trim().toLowerCase(), c._id])
    );
    const createdNames = new Map<string, string>();
    for (const row of rows) {
      const key = row.categoryName.trim().toLowerCase();
      if (!key || existing.has(key) || createdNames.has(key)) continue;
      try {
        const created = await createCategory.mutateAsync({ name: row.categoryName.trim() });
        createdNames.set(key, created._id);
      } catch {
        // Leave unmatched — the row still imports, just without a category preselected.
      }
    }
    if (createdNames.size > 0) {
      await categoriesQuery.refetch();
    }

    const resolveCategoryId = (name: string) => {
      const key = name.trim().toLowerCase();
      return existing.get(key) ?? createdNames.get(key) ?? "";
    };

    const newItems: ItemRow[] = rows.map((row) => ({
      itemName: row.itemName,
      category: resolveCategoryId(row.categoryName),
      quantity: row.quantity,
      unit: row.unit.trim() || "Unit",
      totalCost: row.totalCost,
      date: row.date,
      fromExcel: true,
    }));

    const distinctDates = new Set(newItems.map((item) => item.date).filter(Boolean));

    setItems((prev) => {
      const isBlank = prev.length === 1 && !prev[0].itemName && !prev[0].totalCost;
      return isBlank ? newItems : [...prev, ...newItems];
    });

    const createdCount = createdNames.size;
    toast.success(
      `${newItems.length} item${newItems.length > 1 ? "s" : ""} imported from Excel` +
        (distinctDates.size > 1 ? ` across ${distinctDates.size} dates` : "") +
        (createdCount > 0 ? `, ${createdCount} new categor${createdCount > 1 ? "ies" : "y"} created` : "")
    );
  };

  const handleExcelFile = async (file: File) => {
    setImportingExcel(true);
    try {
      const isCsv = file.name.toLowerCase().endsWith(".csv");
      const rows: { itemName: string; categoryName: string; quantity: number; unit: string; totalCost: number; date?: string }[] = [];
      const meta: BatchMeta = {};

      if (isCsv) {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
        if (lines.length < 2) { toast.error("No item rows found in the file"); return; }
        const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
        const itemIdx = findHeaderIndex(headers, "item", "item name", "itemname");
        const categoryIdx = findHeaderIndex(headers, "category");
        const qtyIdx = findHeaderIndex(headers, "qty", "quantity");
        const unitIdx = findHeaderIndex(headers, "unit");
        const costIdx = findHeaderIndex(headers, "total cost", "totalcost", "total", "cost");
        const dateIdx = findHeaderIndex(headers, "date");
        const paymentIdx = findHeaderIndex(headers, "payment method", "payment", "paymentmethod");
        const statusIdx = findHeaderIndex(headers, "status");
        const invoiceIdx = findHeaderIndex(headers, "invoice", "invoice #", "invoice number", "invoicenumber");
        for (const line of lines.slice(1)) {
          const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          const itemName = cells[itemIdx === -1 ? 0 : itemIdx] ?? "";
          if (!itemName.trim()) continue;
          const rowDate = dateIdx !== -1 ? normalizeDateValue(cells[dateIdx]) ?? undefined : undefined;
          rows.push({
            itemName: itemName.trim(),
            categoryName: (cells[categoryIdx === -1 ? 1 : categoryIdx] ?? "").trim(),
            quantity: parseFloat(cells[qtyIdx === -1 ? 2 : qtyIdx] ?? "0") || 0,
            unit: (cells[unitIdx === -1 ? 3 : unitIdx] ?? "").trim(),
            totalCost: parseFloat(cells[costIdx === -1 ? 4 : costIdx] ?? "0") || 0,
            date: rowDate,
          });
          if (!meta.date && rowDate) meta.date = rowDate;
          if (!meta.paymentMethod && paymentIdx !== -1) meta.paymentMethod = resolvePaymentMethod(cells[paymentIdx] ?? "");
          if (!meta.status && statusIdx !== -1) meta.status = resolveStatus(cells[statusIdx] ?? "");
          if (!meta.invoiceNumber && invoiceIdx !== -1) meta.invoiceNumber = (cells[invoiceIdx] ?? "").trim() || undefined;
        }
      } else {
        const { default: ExcelJS } = await import("exceljs");
        const buffer = await file.arrayBuffer();
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(buffer);
        const sheet = workbook.worksheets[0];
        if (!sheet) { toast.error("No sheet found in the file"); return; }

        const headerCells = (sheet.getRow(1).values as (string | undefined)[]) ?? [];
        const headers = headerCells.map((v) => String(v ?? "").trim().toLowerCase());
        const itemCol = findHeaderIndex(headers, "item", "item name", "itemname");
        const categoryCol = findHeaderIndex(headers, "category");
        const qtyCol = findHeaderIndex(headers, "qty", "quantity");
        const unitCol = findHeaderIndex(headers, "unit");
        const costCol = findHeaderIndex(headers, "total cost", "totalcost", "total", "cost");
        const dateCol = findHeaderIndex(headers, "date");
        const paymentCol = findHeaderIndex(headers, "payment method", "payment", "paymentmethod");
        const statusCol = findHeaderIndex(headers, "status");
        const invoiceCol = findHeaderIndex(headers, "invoice", "invoice #", "invoice number", "invoicenumber");

        sheet.eachRow((row, rowNumber) => {
          if (rowNumber === 1) return;
          const cellAt = (idx: number, fallback: number) => row.getCell(idx === -1 ? fallback : idx).value;
          const itemName = String(cellAt(itemCol, 1) ?? "").trim();
          if (!itemName) return;
          const rowDate = dateCol !== -1 ? normalizeDateValue(row.getCell(dateCol).value) ?? undefined : undefined;
          rows.push({
            itemName,
            categoryName: String(cellAt(categoryCol, 2) ?? "").trim(),
            quantity: parseFloat(String(cellAt(qtyCol, 3) ?? "0")) || 0,
            unit: String(cellAt(unitCol, 4) ?? "").trim(),
            totalCost: parseFloat(String(cellAt(costCol, 5) ?? "0")) || 0,
            date: rowDate,
          });
          if (!meta.date && rowDate) meta.date = rowDate;
          if (!meta.paymentMethod && paymentCol !== -1) meta.paymentMethod = resolvePaymentMethod(String(row.getCell(paymentCol).value ?? ""));
          if (!meta.status && statusCol !== -1) meta.status = resolveStatus(String(row.getCell(statusCol).value ?? ""));
          if (!meta.invoiceNumber && invoiceCol !== -1) meta.invoiceNumber = String(row.getCell(invoiceCol).value ?? "").trim() || undefined;
        });
      }

      applyBatchMeta(meta);
      await importRowsFromExcel(rows);
    } catch {
      toast.error("Unable to read that file. Use columns: Item, Category, Qty, Unit, Total Cost.");
    } finally {
      setImportingExcel(false);
    }
  };

  const handleExcelInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) handleExcelFile(file);
  };

  // Groups rows by their effective date (own date if set from Excel, else
  // the shared batchDate) so a multi-date Excel upload lands in one expense
  // record per date instead of all under a single day.
  const groupItemsByDate = (rows: ItemRow[]) => {
    const groups = new Map<string, ItemRow[]>();
    for (const row of rows) {
      const key = row.date || batchDate;
      const bucket = groups.get(key);
      if (bucket) bucket.push(row);
      else groups.set(key, [row]);
    }
    return groups;
  };

  const handleSaveBatch = async () => {
    if (items.some((item) => !item.itemName.trim())) { toast.error("Every item needs a name"); return; }
    if (items.some((item) => !item.category)) { toast.error("Every item needs a category"); return; }
    if (items.some((item) => item.category === OTHER_CATEGORY_VALUE && !item.newCategoryName?.trim())) {
      toast.error("Enter a name for the new category");
      return;
    }
    if (items.some((item) => item.quantity <= 0)) { toast.error("Quantity must be greater than 0"); return; }
    if (items.some((item) => item.totalCost < 0)) { toast.error("Total cost cannot be negative"); return; }

    setSaving(true);
    try {
      let resolvedItems = items;
      if (items.some((item) => item.category === OTHER_CATEGORY_VALUE)) {
        const existing = new Map((categoriesQuery.data ?? []).map((c) => [c.name.trim().toLowerCase(), c._id]));
        const createdNames = new Map<string, string>();
        for (const item of items) {
          if (item.category !== OTHER_CATEGORY_VALUE) continue;
          const key = item.newCategoryName!.trim().toLowerCase();
          if (existing.has(key) || createdNames.has(key)) continue;
          const created = await createCategory.mutateAsync({ name: item.newCategoryName!.trim() });
          createdNames.set(key, created._id);
        }
        if (createdNames.size > 0) await categoriesQuery.refetch();
        resolvedItems = items.map((item) => {
          if (item.category !== OTHER_CATEGORY_VALUE) return item;
          const key = item.newCategoryName!.trim().toLowerCase();
          return { ...item, category: existing.get(key) ?? createdNames.get(key)! };
        });
      }

      if (selectedExpense) {
        const [item, ...extraItems] = resolvedItems;
        const payload: ExpenseUpdateRequest = {
          date: item.date || batchDate,
          itemName: item.itemName,
          category: item.category,
          subcategory: "",
          quantity: item.quantity,
          unit: item.unit,
          costPerUnit: item.quantity > 0 ? item.totalCost / item.quantity : item.totalCost,
          invoiceNumber: batchInvoiceNumber,
          paymentMethod: batchPaymentMethod,
          status: batchStatus,
          notes: batchNotes,
        };
        await updateExpense.mutateAsync({ id: selectedExpense.id, payload });

        // Any rows added via "Add Item" while editing are new items, not
        // part of the item being edited — create them on their own date
        // (each date group becomes its own request/record).
        if (extraItems.length > 0) {
          const extraGroups = groupItemsByDate(extraItems);
          for (const [date, groupItems] of extraGroups) {
            const extraPayload: ExpenseCreateRequest = {
              date,
              invoiceNumber: batchInvoiceNumber,
              paymentMethod: batchPaymentMethod,
              status: batchStatus,
              notes: batchNotes,
              items: groupItems.map((extraItem) => ({
                itemName: extraItem.itemName,
                category: extraItem.category,
                subcategory: "",
                quantity: extraItem.quantity,
                unit: extraItem.unit,
                costPerUnit: extraItem.quantity > 0 ? extraItem.totalCost / extraItem.quantity : extraItem.totalCost,
              })),
            };
            await createExpense.mutateAsync(extraPayload);
          }
        }

        toast.success(
          extraItems.length > 0
            ? `Expense updated, ${extraItems.length} item${extraItems.length > 1 ? "s" : ""} added`
            : "Expense updated"
        );
      } else {
        // One request per date — the backend writes every item sharing a
        // date into that date's single record. Rows imported from Excel
        // with different Date columns land in separate records here.
        const groups = groupItemsByDate(resolvedItems);
        for (const [date, groupItems] of groups) {
          const payload: ExpenseCreateRequest = {
            date,
            invoiceNumber: batchInvoiceNumber,
            paymentMethod: batchPaymentMethod,
            status: batchStatus,
            notes: batchNotes,
            items: groupItems.map((item) => ({
              itemName: item.itemName,
              category: item.category,
              subcategory: "",
              quantity: item.quantity,
              unit: item.unit,
              costPerUnit: item.quantity > 0 ? item.totalCost / item.quantity : item.totalCost,
            })),
          };
          await createExpense.mutateAsync(payload);
        }
        toast.success(
          `${resolvedItems.length} item${resolvedItems.length > 1 ? "s" : ""} added` +
            (groups.size > 1 ? ` across ${groups.size} dates` : "")
        );
      }
      closeForm();
    } catch {
      toast.error("Unable to save expense.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (expense: ExpenseResponse) => {
    try {
      await deleteExpense.mutateAsync(expense.id);
      toast.success("Expense deleted");
      setViewingExpense(null);
    } catch {
      toast.error("Unable to delete expense.");
    }
  };

  const data = expensesQuery.data as ExpenseListResponse | undefined;
  const summary = data?.summary;
  const tableItems = data?.items ?? [];
  const totalPages = data?.meta?.totalPages ?? 1;

  // All items entered for the same date share one underlying document (batchId) —
  // group rows by that instead of guessing from date/invoice.
  const rowGroupKey = (item: ExpenseResponse) => item.batchId;

  const groupTotals = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    tableItems.forEach((item) => {
      const key = rowGroupKey(item);
      if (!map[key]) map[key] = { count: 0, total: 0 };
      map[key].count += 1;
      map[key].total += item.totalCost;
    });
    return map;
  }, [tableItems]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  const monthlyTrend = useMemo(() => {
    const buckets: Record<string, number> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets[d.toLocaleString("en", { month: "short" })] = 0;
    }
    tableItems.forEach((item) => {
      const date = new Date(item.date);
      const month = date.toLocaleString("en", { month: "short" });
      if (month in buckets) buckets[month] += item.totalCost;
    });
    return Object.entries(buckets).map(([month, total]) => ({ month, total }));
  }, [tableItems]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    tableItems.forEach((item) => {
      const name = item.category?.name ?? "Unknown";
      map[name] = (map[name] || 0) + item.totalCost;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [tableItems]);

  const topItems = useMemo(() => {
    const map: Record<string, { qty: number; cost: number; unit: string; count: number }> = {};
    tableItems
      .filter((item) => item.category?.name === "Inventory")
      .forEach((item) => {
        if (!map[item.itemName]) {
          map[item.itemName] = { qty: 0, cost: 0, unit: item.unit, count: 0 };
        }
        map[item.itemName].qty += item.quantity;
        map[item.itemName].cost += item.totalCost;
        map[item.itemName].count += 1;
      });
    return Object.entries(map)
      .map(([name, value]) => ({ name, ...value, avg: value.cost / value.count }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 6);
  }, [tableItems]);

  const mostPurchased = topItems.slice(0, 5).map((item) => ({ name: item.name, qty: item.qty }));

  const EXPORT_HEADERS = ["Date", "Item", "Category", "Qty", "Unit", "Cost/Unit", "Total", "Invoice", "Payment", "Status"];

  const buildExportRows = (list: ExpenseResponse[]) =>
    list.map((item) => [
      new Date(item.date).toLocaleDateString(),
      item.itemName,
      item.category?.name ?? "",
      item.quantity,
      item.unit,
      item.costPerUnit,
      item.totalCost,
      item.invoiceNumber,
      item.paymentMethod,
      item.status,
    ]);

  // Exports cover every page matching the current filters, not just the page
  // on screen — the table only ever renders one page at a time.
  const [exporting, setExporting] = useState(false);
  const fetchAllForExport = async (): Promise<ExpenseResponse[]> => {
    const exportLimit = 100;
    const baseParams = {
      search: filters.search,
      category: filters.category,
      status: filters.status,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    };
    const first = await fetcher<ExpenseListResponse>(
      `/api/expenses?${buildQueryString({ ...baseParams, page: 1, limit: exportLimit })}`
    );
    const all = [...first.items];
    for (let p = 2; p <= first.meta.totalPages; p += 1) {
      const res = await fetcher<ExpenseListResponse>(
        `/api/expenses?${buildQueryString({ ...baseParams, page: p, limit: exportLimit })}`
      );
      all.push(...res.items);
    }
    return all;
  };

  const runExport = async (run: (list: ExpenseResponse[], grandTotal: number) => void) => {
    setExporting(true);
    try {
      const list = await fetchAllForExport();
      const grandTotal = list.reduce((sum, item) => sum + item.totalCost, 0);
      run(list, grandTotal);
    } catch {
      toast.error("Unable to prepare export.");
    } finally {
      setExporting(false);
    }
  };

  const exportCSV = () =>
    runExport((list, grandTotal) => {
      const rows = buildExportRows(list);
      const grandTotalRow = ["", "", "", "", "", "Grand Total", grandTotal, "", "", ""];
      const csv = [EXPORT_HEADERS, ...rows, grandTotalRow]
        .map((row) => row.map((cell) => `"${cell}"`).join(","))
        .join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `expenses-${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    });

  const exportExcel = () =>
    runExport((list, grandTotal) => {
      const rows = buildExportRows(list);
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><tr>${EXPORT_HEADERS.map((cell) => `<th>${cell}</th>`).join("")}</tr>${rows
        .map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`)
        .join("")}<tr><td colspan="6" style="text-align:right;font-weight:bold;">Grand Total</td><td style="font-weight:bold;">${grandTotal}</td><td colspan="3"></td></tr></table></body></html>`;
      const blob = new Blob([html], { type: "application/vnd.ms-excel" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `expenses-${Date.now()}.xls`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Excel exported");
    });

  const exportPDF = () => {
    // window.open must run synchronously inside the click handler or browsers
    // block it as a popup — open it first, fill it in once data is ready.
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Unable to open PDF preview.");
      return;
    }
    win.document.write('<p style="font-family:Arial,sans-serif;padding:24px;">Preparing export…</p>');
    setExporting(true);
    fetchAllForExport()
      .then((list) => {
        const grandTotal = list.reduce((sum, item) => sum + item.totalCost, 0);
        const rows = buildExportRows(list);
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Expenses</title><style>body{font-family:Arial,sans-serif;padding:24px;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background:#f3f4f6;}</style></head><body><h1>Expense Report</h1><table><tr>${EXPORT_HEADERS.map((c) => `<th>${c}</th>`).join("")}</tr>${rows
          .map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`)
          .join("")}<tr><td colspan="6" style="text-align:right;font-weight:bold;">Grand Total</td><td style="font-weight:bold;">${inr(grandTotal)}</td><td colspan="3"></td></tr></table></body></html>`;
        win.document.open();
        win.document.write(html);
        win.document.close();
        win.focus();
        win.print();
      })
      .catch(() => {
        win.document.open();
        win.document.write('<p style="font-family:Arial,sans-serif;padding:24px;color:#b91c1c;">Unable to prepare export.</p>');
        win.document.close();
        toast.error("Unable to prepare export.");
      })
      .finally(() => setExporting(false));
  };

  const budgetAmount = budgetData?.monthlyBudget ?? 0;
  const budgetRemaining = budgetData?.remainingBudget ?? 0;
  const usedAmount = budgetAmount - budgetRemaining;
  const usedPercent = budgetAmount ? Math.min(100, Math.round((usedAmount / budgetAmount) * 100)) : 0;

  const navCategories = (categoriesQuery.data ?? []) as ExpenseCategory[];
  const hasExcelItems = items.some((item) => item.fromExcel);

  const kpis = [
    { label: "This Month", value: inr(summary?.thisMonthExpense ?? 0), icon: Wallet, accent: "from-primary to-orange-400" },
    { label: "Today's Expense", value: inr(summary?.todayExpense ?? 0), icon: Calendar, accent: "from-orange-400 to-amber-300" },
    { label: "This Week", value: inr(summary?.thisWeekExpense ?? 0), icon: CalendarDays, accent: "from-amber-400 to-yellow-300" },
    { label: "Last Month", value: inr(summary?.lastMonthExpense ?? 0), icon: CalendarRange, accent: "from-yellow-400 to-orange-300" },
    { label: "Inventory Cost", value: inr(summary?.inventoryCost ?? 0), icon: Package, accent: "from-primary to-amber-400" },
    { label: "Items Purchased", value: `${summary?.itemsPurchased ?? 0}`, icon: ShoppingBag, accent: "from-orange-500 to-yellow-300" },
    { label: "Remaining Budget", value: inr(budgetRemaining), icon: PiggyBank, accent: "from-amber-300 to-yellow-200" },
  ];

  return (
    <PinGate>
    <div className="p-4 md:p-6 lg:p-8 max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gradient">Expense Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Track, manage and analyze restaurant expenditure</p>
        </div>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm"><PiggyBank className="h-4 w-4 mr-2" />Budget</Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader><DialogTitle>Monthly Budget</DialogTitle></DialogHeader>
              <Input type="number" value={budgetValue} onChange={(e) => setBudgetValue(parseFloat(e.target.value) || 0)} min={0} />
              <DialogFooter>
                <Button
                  onClick={async () => {
                    try {
                      await budgetActions.mutateAsync({ monthlyBudget: budgetValue });
                      toast.success("Budget updated");
                    } catch {
                      toast.error("Unable to update budget.");
                    }
                  }}
                >
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button onClick={openAdd} className="gradient-primary text-primary-foreground shadow-md">
            <Plus className="h-4 w-4 mr-2" />Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map((k, index) => (
          <motion.div
            key={k.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <Card className="overflow-hidden border-border/60 hover:shadow-lg transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${k.accent} shadow-sm`}>
                    <k.icon className="h-4 w-4 text-white" />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide">{k.label}</p>
                <p className="text-lg md:text-xl font-bold mt-1 truncate">{k.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search item, invoice, date…"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><Filter className="h-3.5 w-3.5 mr-1" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {navCategories.map((category) => (
                    <SelectItem key={category._id} value={category._id}>{category.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as typeof STATUS_OPTIONS[number]); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status}>{status === "all" ? "All Statuses" : status}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="w-36" />
              <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="w-36" />
              <Button variant="outline" size="sm" onClick={exportCSV} disabled={exporting}><Download className="h-4 w-4 mr-1" />CSV</Button>
              <Button variant="outline" size="sm" onClick={exportExcel} disabled={exporting}><Download className="h-4 w-4 mr-1" />Excel</Button>
              <Button variant="outline" size="sm" onClick={exportPDF} disabled={exporting}>{exporting ? "Preparing…" : (<><Download className="h-4 w-4 mr-1" />PDF</>)}</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left p-3">Date</th>
                  <th className="text-left p-3">Item</th>
                  <th className="text-left p-3">Category</th>
                  <th className="text-right p-3">Qty</th>
                  <th className="text-left p-3">Unit</th>
                  <th className="text-right p-3">Cost/Unit</th>
                  <th className="text-right p-3">Total</th>
                  <th className="text-center p-3">Status</th>
                  <th className="text-center p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expensesQuery.isLoading ? (
                  <tr><td colSpan={9} className="text-center p-8 text-muted-foreground">Loading expenses…</td></tr>
                ) : tableItems.length === 0 ? (
                  <tr><td colSpan={9} className="text-center p-8 text-muted-foreground">No expenses found</td></tr>
                ) : tableItems.map((item, index) => {
                  const key = rowGroupKey(item);
                  const isFirstOfGroup = index === 0 || rowGroupKey(tableItems[index - 1]) !== key;
                  const isLastOfGroup = index === tableItems.length - 1 || rowGroupKey(tableItems[index + 1]) !== key;
                  const group = groupTotals[key];
                  const isBatch = group.count > 1;
                  return (
                    <React.Fragment key={item.id}>
                      <tr className={`border-t border-border/40 hover:bg-muted/30 transition-colors ${isBatch ? "border-l-2 border-l-primary/50 bg-primary/[0.03]" : ""}`}>
                        <td className="p-3 whitespace-nowrap">{isFirstOfGroup ? new Date(item.date).toLocaleDateString() : ""}</td>
                        <td className="p-3 font-medium">{item.itemName}</td>
                        <td className="p-3"><Badge variant="secondary" className="text-[10px]">{item.category?.name ?? "—"}</Badge></td>
                        <td className="p-3 text-right">{item.quantity}</td>
                        <td className="p-3">{item.unit}</td>
                        <td className="p-3 text-right">{inr(item.costPerUnit)}</td>
                        <td className="p-3 text-right font-semibold text-primary">{inr(item.totalCost)}</td>
                        <td className="p-3 text-center">
                          <Badge variant={item.status === "paid" ? "default" : "outline"} className={item.status === "paid" ? "bg-green-500/15 text-green-700 hover:bg-green-500/20 border-0" : "border-amber-400 text-amber-700"}>
                            {item.status}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setViewingExpense(item)}><Eye className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(item)}><Pencil className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteExpense(item)}><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </tr>
                      {isBatch && isLastOfGroup && (
                        <tr className="border-l-2 border-l-primary/50 bg-primary/[0.06]">
                          <td colSpan={6} className="p-2 text-right text-xs font-semibold text-muted-foreground">
                            Batch Total ({group.count} items)
                          </td>
                          <td className="p-2 text-right text-sm font-bold text-primary">{inr(group.total)}</td>
                          <td colSpan={1}></td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
              {tableItems.length > 0 && (
                <tfoot>
                  <tr className="border-t-2 border-primary/40 bg-primary/[0.08]">
                    <td colSpan={6} className="p-3 text-right font-semibold">
                      Grand Total ({data?.meta.totalCount ?? 0} items)
                    </td>
                    <td className="p-3 text-right text-base font-bold text-primary">
                      {inr(data?.meta.totalAmount ?? 0)}
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          <div className="flex items-center justify-between mt-4 text-xs text-muted-foreground">
            <div className="flex flex-col gap-0.5">
              <span>Showing {tableItems.length} of {data?.meta.totalCount ?? 0}</span>
              <span className="font-semibold text-foreground">
                Page Total: <span className="text-primary">{inr(tableItems.reduce((sum, item) => sum + item.totalCost, 0))}</span>
              </span>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Prev</Button>
              <span className="px-3 py-1.5 rounded-md bg-muted">{page} / {totalPages}</span>
              <Button size="sm" variant="outline" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expense Form Dialog */}
      <Dialog open={formOpen} onOpenChange={(open) => { if (!open) closeForm(); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedExpense ? "Edit Expense" : "Add Expense"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <Label>Date</Label>
                <Input type="date" value={batchDate} onChange={(e) => setBatchDate(e.target.value)} />
              </div>
              <div>
                <Label>Payment Method</Label>
                <select value={batchPaymentMethod} onChange={(e) => setBatchPaymentMethod(e.target.value as typeof PAYMENT_METHODS[number])} className="w-full h-10 rounded-md border px-3 py-2 text-sm">
                  {PAYMENT_METHODS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Status</Label>
                <select value={batchStatus} onChange={(e) => setBatchStatus(e.target.value as "paid" | "pending")} className="w-full h-10 rounded-md border px-3 py-2 text-sm">
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </select>
              </div>
              <div className="col-span-2">
                <Label>Invoice #</Label>
                <Input value={batchInvoiceNumber} onChange={(e) => setBatchInvoiceNumber(e.target.value)} placeholder="INV-1234" />
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <Textarea value={batchNotes} onChange={(e) => setBatchNotes(e.target.value)} rows={1} placeholder="Optional notes…" />
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-sm font-semibold text-primary">Items</h4>
                <div className="flex gap-2">
                  <input
                    ref={excelInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleExcelInputChange}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={importingExcel}
                    onClick={() => excelInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5 mr-1" />{importingExcel ? "Importing…" : "Upload Excel"}
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={addItemRow}>
                    <Plus className="h-3.5 w-3.5 mr-1" />Add Item
                  </Button>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mb-3">
                Columns: Item, Category, Qty, Unit, Total Cost — unknown categories are created automatically.
                An optional Date column lets rows carry their own date — different dates in the file are
                saved as separate expense records. Payment Method, Status and Invoice # columns fill in the fields above.
              </p>
              <div className="overflow-x-auto rounded-lg border border-border/60">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="text-left p-2">Item *</th>
                      <th className="text-left p-2">Category *</th>
                      <th className="text-right p-2 w-24">Qty *</th>
                      <th className="text-left p-2 w-24">Unit</th>
                      <th className="text-right p-2 w-28">Total Cost *</th>
                      {hasExcelItems && <th className="text-left p-2 w-36">Date</th>}
                      <th className="p-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={index} className="border-t border-border/40">
                        <td className="p-2">
                          <Input value={item.itemName} onChange={(e) => updateItemRow(index, { itemName: e.target.value })} placeholder="e.g. Chicken" />
                        </td>
                        <td className="p-2">
                          <select
                            value={item.category}
                            onChange={(e) => updateItemRow(index, { category: e.target.value, newCategoryName: e.target.value === OTHER_CATEGORY_VALUE ? item.newCategoryName : undefined })}
                            className="w-full h-10 rounded-md border px-2 py-2 text-sm"
                          >
                            <option value="">Select</option>
                            {navCategories.map((c) => (
                              <option key={c._id} value={c._id}>{c.name}</option>
                            ))}
                            <option value={OTHER_CATEGORY_VALUE}>Other…</option>
                          </select>
                          {item.category === OTHER_CATEGORY_VALUE && (
                            <Input
                              className="mt-1"
                              placeholder="Enter category name"
                              value={item.newCategoryName || ""}
                              onChange={(e) => updateItemRow(index, { newCategoryName: e.target.value })}
                            />
                          )}
                        </td>
                        <td className="p-2">
                          <Input type="number" step="any" value={item.quantity || ""} onChange={(e) => updateItemRow(index, { quantity: parseFloat(e.target.value) || 0 })} className="text-right" />
                        </td>
                        <td className="p-2">
                          <select
                            value={UNITS.includes(item.unit) ? item.unit : "Other"}
                            onChange={(e) => updateItemRow(index, { unit: e.target.value === "Other" ? "" : e.target.value })}
                            className="w-full h-10 rounded-md border px-2 py-2 text-sm"
                          >
                            {UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                          {!UNITS.includes(item.unit) && (
                            <Input
                              className="mt-1"
                              placeholder="Enter unit"
                              value={item.unit}
                              onChange={(e) => updateItemRow(index, { unit: e.target.value })}
                            />
                          )}
                        </td>
                        <td className="p-2">
                          <Input type="number" step="any" value={item.totalCost || ""} onChange={(e) => updateItemRow(index, { totalCost: parseFloat(e.target.value) || 0 })} className="text-right font-semibold text-primary" />
                        </td>
                        {hasExcelItems && (
                          <td className="p-2">
                            {item.fromExcel ? (
                              <Input type="date" value={item.date || batchDate} onChange={(e) => updateItemRow(index, { date: e.target.value })} />
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                        )}
                        <td className="p-2 text-center">
                          {items.length > 1 && (
                            <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => removeItemRow(index)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t pt-3">
              <span className="text-sm text-muted-foreground">Grand Total</span>
              <span className="text-xl font-bold text-primary">{inr(grandTotal)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeForm}>Cancel</Button>
            <Button onClick={handleSaveBatch} disabled={saving} className="ml-2 gradient-primary text-primary-foreground">
              {saving ? "Saving…" : selectedExpense ? "Update Expense" : `Save ${items.length > 1 ? `${items.length} Items` : "Expense"}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Expense Dialog */}
      <Dialog open={!!viewingExpense} onOpenChange={(open) => { if (!open) setViewingExpense(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Expense Details</DialogTitle>
          </DialogHeader>
          {viewingExpense ? (
            <div className="space-y-2">
              <div><strong>Date:</strong> {new Date(viewingExpense.date).toLocaleString()}</div>
              <div><strong>Item:</strong> {viewingExpense.itemName}</div>
              <div><strong>Category:</strong> {viewingExpense.category?.name}</div>
              <div><strong>Qty:</strong> {viewingExpense.quantity} {viewingExpense.unit}</div>
              <div><strong>Cost/Unit:</strong> {inr(viewingExpense.costPerUnit)}</div>
              <div><strong>Total:</strong> {inr(viewingExpense.totalCost)}</div>
              <div><strong>Invoice:</strong> {viewingExpense.invoiceNumber}</div>
              <div><strong>Payment:</strong> {viewingExpense.paymentMethod}</div>
              <div><strong>Status:</strong> {viewingExpense.status}</div>
              <div><strong>Notes:</strong> {viewingExpense.notes}</div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => { if (viewingExpense) { openEdit(viewingExpense); setViewingExpense(null); } }}>Edit</Button>
            <Button className="ml-2" onClick={() => { if (viewingExpense) handleDeleteExpense(viewingExpense); }}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </PinGate>
  );
};

export default ExpensesPage;
