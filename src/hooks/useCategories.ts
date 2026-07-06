"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { Category } from "@/lib/types/category";

export function useCategories() {
  return useQuery<Category[], Error>({
    queryKey: ["categories"],
    queryFn: () => fetcher<Category[]>("/api/categories"),
  });
}
