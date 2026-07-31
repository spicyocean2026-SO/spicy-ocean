"use client";

import { useMemo } from "react";
import { useQuery, useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { buildQueryString, fetcher } from "@/lib/api";
import type { ExpenseQueryInput, ExpenseCreateRequest, ExpenseUpdateRequest } from "@/lib/validators/expense";
import type { ExpenseListResponse } from "@/lib/types/expense";

export function useExpenses(filters: ExpenseQueryInput) {
  const queryKey = ["expenses", filters] as const;
  return useQuery<ExpenseListResponse, Error>({
    queryKey,
    queryFn: async () => {
      const qs = buildQueryString(filters);
      return fetcher<ExpenseListResponse>(`/api/expenses?${qs}`);
    },
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, ExpenseCreateRequest>({
    mutationFn: (payload) =>
      fetcher<unknown>("/api/expenses", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, { id: string; payload: ExpenseUpdateRequest }>({
    mutationFn: (args) =>
      fetcher<unknown>(`/api/expenses/${args.id}`, {
        method: "PUT",
        body: JSON.stringify(args.payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, string>({
    mutationFn: (id) =>
      fetcher<unknown>(`/api/expenses/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });
}
