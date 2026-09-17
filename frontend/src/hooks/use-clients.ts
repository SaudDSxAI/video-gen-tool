"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ClientItem } from "@/types";

export function useClients() {
  return useQuery<ClientItem[]>({ queryKey: ["clients"], queryFn: () => api.get<ClientItem[]>("/clients") });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; brand_colors?: string[]; notes?: string }) =>
      api.post<ClientItem>("/clients", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; name?: string; notes?: string; brand_colors?: string[]; logo_url?: string }) =>
      api.patch<ClientItem>(`/clients/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}

export function useDeleteClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
  });
}
