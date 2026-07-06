import { z } from "zod";

export const budgetSchema = z.object({
  monthlyBudget: z.number().min(0, "Budget must be at least 0"),
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).optional(),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
