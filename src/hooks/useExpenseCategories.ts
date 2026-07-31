"use client";

import { useQuery, useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { ExpenseCategory } from "@/lib/types/expenseCategory";

export type ExpenseCategoryInput = {
  name: string;
  icon?: string;
  color?: string;
  status?: "active" | "inactive";
};

export function useExpenseCategories() {
  return useQuery<ExpenseCategory[], Error>({
    queryKey: ["expense-categories"],
    queryFn: () => fetcher<ExpenseCategory[]>("/api/expense-categories"),
  });
}

export function useCreateExpenseCategory() {
  const queryClient = useQueryClient();
  return useMutation<ExpenseCategory, Error, ExpenseCategoryInput>({
    mutationFn: (payload) =>
      fetcher<ExpenseCategory>("/api/expense-categories", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense-categories"] });
    },
  });
}

export function useUpdateExpenseCategory() {
  const queryClient = useQueryClient();
  return useMutation<ExpenseCategory, Error, { id: string; payload: ExpenseCategoryInput }>({
    mutationFn: (args) =>
      fetcher<ExpenseCategory>(`/api/expense-categories/${args.id}`, {
        method: "PUT",
        body: JSON.stringify(args.payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense-categories"] });
    },
  });
}

export function useDeleteExpenseCategory() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, string>({
    mutationFn: (id) =>
      fetcher<unknown>(`/api/expense-categories/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense-categories"] });
    },
  });
}
