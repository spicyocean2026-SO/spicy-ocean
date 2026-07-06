"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { BudgetResponse } from "@/lib/types/budget";

export function useUpdateBudget() {
  const queryClient = useQueryClient();
  return useMutation<BudgetResponse, Error, Partial<BudgetResponse>>({
    mutationFn: (payload) =>
      fetcher<BudgetResponse>("/api/budget", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["budget"] });
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });
}
