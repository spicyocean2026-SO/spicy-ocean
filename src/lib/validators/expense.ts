import { z } from "zod";

export const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"] as const;
export const EXPENSE_STATUS = ["paid", "pending"] as const;
export const EXPENSE_SORT_FIELDS = ["date", "itemName", "quantity", "costPerUnit", "totalCost"] as const;

export const expenseItemInputSchema = z.object({
  itemName: z.string().trim().min(1, "Item name is required"),
  category: z.string().trim().min(1, "Category is required"),
  subcategory: z.string().trim().optional().default(""),
  quantity: z.number().min(0.01, "Quantity must be greater than 0"),
  unit: z.string().trim().min(1, "Unit is required"),
  costPerUnit: z.number().min(0, "Cost per unit must be at least 0"),
});

// One expense record per date — every item purchased on that date is submitted
// together so the backend writes them into a single document's `items` array
// instead of creating a separate document per item.
export const expenseCreateSchema = z.object({
  date: z
    .string()
    .trim()
    .min(1, "Purchase date is required")
    .transform((value) => new Date(value)),
  invoiceNumber: z.string().trim().optional().default(""),
  paymentMethod: z.enum(PAYMENT_METHODS),
  status: z.enum(EXPENSE_STATUS).default("paid"),
  notes: z.string().trim().optional().default(""),
  items: z.array(expenseItemInputSchema).min(1, "At least one item is required"),
});

export const expenseUpdateSchema = expenseItemInputSchema.extend({
  date: z
    .string()
    .trim()
    .min(1, "Purchase date is required")
    .transform((value) => new Date(value)),
  invoiceNumber: z.string().trim().optional().default(""),
  paymentMethod: z.enum(PAYMENT_METHODS),
  status: z.enum(EXPENSE_STATUS).default("paid"),
  notes: z.string().trim().optional().default(""),
});

export const expenseQuerySchema = z.object({
  page: z
    .preprocess((value) => Number(value), z.number().int().min(1).default(1)),
  limit: z
    .preprocess((value) => Number(value), z.number().int().min(1).max(100).default(10)),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  status: z.enum(EXPENSE_STATUS).optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
  sortBy: z.enum(EXPENSE_SORT_FIELDS).optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type ExpenseItemInput = z.infer<typeof expenseItemInputSchema>;
export type ExpenseCreateInput = z.infer<typeof expenseCreateSchema>;
export type ExpenseUpdateInput = z.infer<typeof expenseUpdateSchema>;
export type ExpenseQueryInput = z.infer<typeof expenseQuerySchema>;
// Client-side request shapes (before zod transform) — date is a string here.
export type ExpenseCreateRequest = z.input<typeof expenseCreateSchema>;
export type ExpenseUpdateRequest = z.input<typeof expenseUpdateSchema>;
