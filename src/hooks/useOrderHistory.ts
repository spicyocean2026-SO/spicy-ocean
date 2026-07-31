"use client";

import { useQuery } from "@tanstack/react-query";
import { buildQueryString, fetcher } from "@/lib/api";

export type OrderHistoryItem = {
  orderId: string;
  orderNo: string;
  type: string;
  resortId?: string;
  resortName?: string;
  paymentStatus: "pending" | "paid";
  createdAt: string;
  items: { menuItem: { id: string; name: string; price: number; category?: string }; quantity: number }[];
};

export function useOrderHistory(filters: { type?: string; resortId?: string; from?: string; to?: string }) {
  const queryKey = ["order-history", filters] as const;
  return useQuery<OrderHistoryItem[], Error>({
    queryKey,
    queryFn: () => fetcher<OrderHistoryItem[]>(`/api/orders?${buildQueryString({ ...filters, active: 0 })}`),
    enabled: !!filters.resortId,
  });
}
