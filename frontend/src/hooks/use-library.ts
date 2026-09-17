"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { LibraryItem } from "@/types";

export function useLibrary(clientId?: string | null, kind?: string) {
  const params = new URLSearchParams();
  if (clientId) params.set("client_id", clientId);
  if (kind) params.set("kind", kind);
  const qs = params.toString() ? `?${params.toString()}` : "";
  return useQuery<LibraryItem[]>({
    queryKey: ["library", clientId ?? "all", kind ?? "all"],
    queryFn: () => api.get<LibraryItem[]>(`/library${qs}`),
  });
}

export function useCreateLibraryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { kind: string; title: string; content: string; client_id?: string | null }) =>
      api.post<LibraryItem>("/library", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["library"] }),
  });
}

export function useDeleteLibraryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/library/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["library"] }),
  });
}
