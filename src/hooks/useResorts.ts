"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { Resort } from "@/lib/types/resort";
import type { ResortInput } from "@/lib/validators/resort";

export function useResorts() {
  return useQuery<Resort[], Error>({
    queryKey: ["resorts"],
    queryFn: () => fetcher<Resort[]>("/api/resorts"),
  });
}

export function useCreateResort() {
  const queryClient = useQueryClient();
  return useMutation<Resort, Error, ResortInput>({
    mutationFn: (payload) =>
      fetcher<Resort>("/api/resorts", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resorts"] });
    },
  });
}

export function useUpdateResort() {
  const queryClient = useQueryClient();
  return useMutation<Resort, Error, { id: string; payload: ResortInput }>({
    mutationFn: (args) =>
      fetcher<Resort>(`/api/resorts/${args.id}`, {
        method: "PUT",
        body: JSON.stringify(args.payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resorts"] });
    },
  });
}

export function useDeleteResort() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, string>({
    mutationFn: (id) =>
      fetcher<unknown>(`/api/resorts/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resorts"] });
    },
  });
}
