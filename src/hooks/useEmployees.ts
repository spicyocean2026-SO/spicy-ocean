"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/api";
import type { Employee } from "@/lib/types/employee";
import type { EmployeeInput } from "@/lib/validators/employee";

export function useEmployees() {
  return useQuery<Employee[], Error>({
    queryKey: ["employees"],
    queryFn: () => fetcher<Employee[]>("/api/employees"),
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation<Employee, Error, EmployeeInput>({
    mutationFn: (payload) =>
      fetcher<Employee>("/api/employees", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation<Employee, Error, { id: string; payload: EmployeeInput }>({
    mutationFn: (args) =>
      fetcher<Employee>(`/api/employees/${args.id}`, {
        method: "PUT",
        body: JSON.stringify(args.payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();
  return useMutation<unknown, Error, string>({
    mutationFn: (id) =>
      fetcher<unknown>(`/api/employees/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}
