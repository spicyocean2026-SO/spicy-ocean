export type ExpenseCategory = {
  _id: string;
  name: string;
  icon?: string;
  color?: string;
  status: "active" | "inactive";
};
