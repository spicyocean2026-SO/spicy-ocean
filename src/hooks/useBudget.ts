"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { BudgetResponse } from "@/lib/types/budget";

export function useBudget() {
  return useQuery<BudgetResponse, Error>({
    queryKey: ["budget"],
    queryFn: () => fetcher<BudgetResponse>("/api/budget"),
  });
}
