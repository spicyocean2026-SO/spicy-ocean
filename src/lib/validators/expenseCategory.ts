import { z } from "zod";

export const expenseCategoryStatusSchema = z.enum(["active", "inactive"]);

export const expenseCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required"),
  icon: z.string().trim().optional().default(""),
  color: z.string().trim().optional().default(""),
  status: expenseCategoryStatusSchema.default("active"),
});

export type ExpenseCategoryInput = z.infer<typeof expenseCategorySchema>;
