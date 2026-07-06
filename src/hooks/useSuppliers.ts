"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { Supplier } from "@/lib/types/supplier";

export function useSuppliers() {
  return useQuery<Supplier[], Error>({
    queryKey: ["suppliers"],
    queryFn: () => fetcher<Supplier[]>("/api/suppliers"),
  });
}
