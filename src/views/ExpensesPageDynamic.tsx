"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { useBudget } from "@/hooks/useBudget";
import { useUpdateBudget } from "@/hooks/useBudgetActions";
import { useCategories } from "@/hooks/useCategories";
import { useSuppliers } from "@/hooks/useSuppliers";
import { useCreateExpense, useDeleteExpense, useExpenses, useUpdateExpense } from "@/hooks/useExpenses";
import { expenseCreateSchema, type ExpenseQueryInput } from "@/lib/validators/expense";
import type { ExpenseResponse, ExpenseListResponse } from "@/lib/types/expense";
import type { BudgetResponse } from "@/lib/types/budget";
import type { Category } from "@/lib/types/category";
import type { Supplier } from "@/lib/types/supplier";

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque"] as const;
const STATUS_OPTIONS = ["all", "paid", "pending"] as const;
const UNITS = ["Kg", "Gram", "Litre", "Packet", "Piece", "Box", "Dozen", "Bag", "Unit"];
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

type ExpenseFormValues = z.input<typeof expenseCreateSchema>;

const defaultFormValues: ExpenseFormValues = {
  date: new Date().toISOString().slice(0, 10),
  itemName: "",
  category: "",
  subcategory: "",
  quantity: 0,
  unit: "Kg",
  costPerUnit: 0,
  supplier: "",
  invoiceNumber: "",
  paymentMethod: "Cash",
  status: "paid",
  notes: "",
};

const ExpensesPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [supplierFilter, setSupplierFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<typeof STATUS_OPTIONS[number]>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseResponse | null>(null);
  const [viewingExpense, setViewingExpense] = useState<ExpenseResponse | null>(null);
  const [budgetValue, setBudgetValue] = useState<number>(0);

  const budgetQuery = useBudget();
  const budgetActions = useUpdateBudget();
  const categoriesQuery = useCategories();
  const suppliersQuery = useSuppliers();

  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseCreateSchema),
    defaultValues: defaultFormValues,
  });

  const filters = useMemo<ExpenseQueryInput>(
    () => ({
      page,
      limit: 8,
      search: search.trim() || undefined,
      category: categoryFilter === "all" ? undefined : categoryFilter,
      supplier: supplierFilter === "all" ? undefined : supplierFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      sortBy: "date",
      sortOrder: "desc",
    }),
    [page, search, categoryFilter, supplierFilter, statusFilter, dateFrom, dateTo]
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

  useEffect(() => {
    if (selectedExpense) {
      form.reset({
        date: selectedExpense.date.slice(0, 10),
        itemName: selectedExpense.itemName,
        category: selectedExpense.category?.id ?? "",
        subcategory: selectedExpense.subcategory ?? "",
        quantity: selectedExpense.quantity,
        unit: selectedExpense.unit,
        costPerUnit: selectedExpense.costPerUnit,
        supplier: selectedExpense.supplier?.id ?? "",
        invoiceNumber: selectedExpense.invoiceNumber,
        paymentMethod: selectedExpense.paymentMethod as typeof PAYMENT_METHODS[number],
        status: selectedExpense.status,
        notes: selectedExpense.notes,
      });
    }
  }, [selectedExpense, form]);

  const openAdd = () => {
    setSelectedExpense(null);
    const firstCategory = categoriesQuery.data?.[0]?._id ?? "";
    const firstSupplier = suppliersQuery.data?.[0]?._id ?? "";
    form.reset({
      ...defaultFormValues,
      category: firstCategory,
      supplier: firstSupplier,
    });
    setFormOpen(true);
  };

  const openEdit = (expense: ExpenseResponse) => {
    setSelectedExpense(expense);
    setViewingExpense(null);
    setFormOpen(true);
  };

  const transformValues = (values: ExpenseFormValues) => ({
    ...values,
    // send date as string (YYYY-MM-DD) so server-side zod schema can parse/transform it
    date: values.date,
  });

  const handleSave = async (values: ExpenseFormValues) => {
    try {
      const payload = transformValues(values);
      if (selectedExpense) {
        await updateExpense.mutateAsync({ id: selectedExpense.id, payload });
        toast.success("Expense updated");
      } else {
        await createExpense.mutateAsync(payload);
        toast.success("Expense added");
      }
      setFormOpen(false);
      setSelectedExpense(null);
      form.reset(defaultFormValues);
    } catch {
      toast.error("Unable to save expense.");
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

  const exportRows = tableItems.map((item) => [
    new Date(item.date).toLocaleDateString(),
    item.itemName,
    item.category?.name ?? "",
    item.quantity,
    item.unit,
    item.costPerUnit,
    item.totalCost,
    item.supplier?.supplierName ?? "",
    item.invoiceNumber,
    item.paymentMethod,
    item.status,
  ]);

  const exportCSV = () => {
    const headers = ["Date", "Item", "Category", "Qty", "Unit", "Cost/Unit", "Total", "Supplier", "Invoice", "Payment", "Status"];
    const csv = [headers, ...exportRows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  const exportExcel = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><tr>${["Date", "Item", "Category", "Qty", "Unit", "Cost/Unit", "Total", "Supplier", "Invoice", "Payment", "Status"].map((cell) => `<th>${cell}</th>`).join("")}</tr>${exportRows
      .map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`)
      .join("")}</table></body></html>`;
    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `expenses-${Date.now()}.xls`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Excel exported");
  };

  const exportPDF = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>Expenses</title><style>body{font-family:Arial,sans-serif;padding:24px;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #ddd;padding:8px;text-align:left;}th{background:#f3f4f6;}</style></head><body><h1>Expense Report</h1><table><tr>${["Date", "Item", "Category", "Qty", "Unit", "Cost/Unit", "Total", "Supplier", "Invoice", "Payment", "Status"].map((c) => `<th>${c}</th>`).join("")}</tr>${exportRows
      .map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join("")}</tr>`)
      .join("")}</table></body></html>`;
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Unable to open PDF preview.");
      return;
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  const budgetAmount = budgetData?.monthlyBudget ?? 0;
  const budgetRemaining = budgetData?.remainingBudget ?? 0;
  const usedAmount = budgetAmount - budgetRemaining;
  const usedPercent = budgetAmount ? Math.min(100, Math.round((usedAmount / budgetAmount) * 100)) : 0;

  const navCategories = (categoriesQuery.data ?? []) as Category[];
  const navSuppliers = (suppliersQuery.data ?? []) as Supplier[];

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
                placeholder="Search item, supplier, invoice…"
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
              <Select value={supplierFilter} onValueChange={(v) => { setSupplierFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  {navSuppliers.map((supplier) => (
                    <SelectItem key={supplier._id} value={supplier._id}>{supplier.supplierName}</SelectItem>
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
              <Button variant="outline" size="sm" onClick={exportCSV}><Download className="h-4 w-4 mr-1" />CSV</Button>
              <Button variant="outline" size="sm" onClick={exportExcel}><Download className="h-4 w-4 mr-1" />Excel</Button>
              <Button variant="outline" size="sm" onClick={exportPDF}><Download className="h-4 w-4 mr-1" />PDF</Button>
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
                  <th className="text-left p-3">Supplier</th>
                  <th className="text-center p-3">Status</th>
                  <th className="text-center p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expensesQuery.isLoading ? (
                  <tr><td colSpan={10} className="text-center p-8 text-muted-foreground">Loading expenses…</td></tr>
                ) : tableItems.length === 0 ? (
                  <tr><td colSpan={10} className="text-center p-8 text-muted-foreground">No expenses found</td></tr>
                ) : tableItems.map((item) => (
                  <tr key={item.id} className="border-t border-border/40 hover:bg-muted/30 transition-colors">
                    <td className="p-3 whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</td>
                    <td className="p-3 font-medium">{item.itemName}</td>
                    <td className="p-3"><Badge variant="secondary" className="text-[10px]">{item.category?.name ?? "—"}</Badge></td>
                    <td className="p-3 text-right">{item.quantity}</td>
                    <td className="p-3">{item.unit}</td>
                    <td className="p-3 text-right">{inr(item.costPerUnit)}</td>
                    <td className="p-3 text-right font-semibold text-primary">{inr(item.totalCost)}</td>
                    <td className="p-3">{item.supplier?.supplierName ?? "—"}</td>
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
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between mt-4 text-xs text-muted-foreground">
            <span>Showing {tableItems.length} of {data?.meta.totalCount ?? 0}</span>
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1}>Prev</Button>
              <span className="px-3 py-1.5 rounded-md bg-muted">{page} / {totalPages}</span>
              <Button size="sm" variant="outline" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expense Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedExpense ? "Edit Expense" : "Add Expense"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSave)} className="grid grid-cols-2 gap-4">
            <div className="col-span-1">
              <Label>Date</Label>
              <Input type="date" {...form.register("date")} />
            </div>
            <div className="col-span-1">
              <Label>Item</Label>
              <Input {...form.register("itemName")} />
            </div>
            <div className="col-span-1">
              <Label>Category</Label>
              <select {...form.register("category")} className="w-full rounded-md border px-3 py-2">
                {navCategories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="col-span-1">
              <Label>Supplier</Label>
              <select {...form.register("supplier")} className="w-full rounded-md border px-3 py-2">
                {navSuppliers.map((s) => (
                  <option key={s._id} value={s._id}>{s.supplierName}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Quantity</Label>
              <Input type="number" step="any" {...form.register("quantity", { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Unit</Label>
              <Input {...form.register("unit")} />
            </div>
            <div>
              <Label>Cost / Unit</Label>
              <Input type="number" step="any" {...form.register("costPerUnit", { valueAsNumber: true })} />
            </div>
            <div>
              <Label>Invoice #</Label>
              <Input {...form.register("invoiceNumber")} />
            </div>
            <div className="col-span-2">
              <Label>Notes</Label>
              <Textarea {...form.register("notes")} />
            </div>
            <DialogFooter className="col-span-2">
              <Button variant="outline" onClick={() => { setFormOpen(false); setSelectedExpense(null); form.reset(defaultFormValues); }}>Cancel</Button>
              <Button type="submit" className="ml-2">Save</Button>
            </DialogFooter>
          </form>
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
              <div><strong>Supplier:</strong> {viewingExpense.supplier?.supplierName}</div>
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
  );
};

export default ExpensesPage;
