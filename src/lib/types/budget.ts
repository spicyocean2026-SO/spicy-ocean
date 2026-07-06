export type BudgetResponse = {
  _id?: string;
  month: number;
  year: number;
  monthlyBudget: number;
  remainingBudget: number;
  updatedAt?: string;
};
