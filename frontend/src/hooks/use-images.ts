"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ImageGeneration } from "@/types";

export type GenerateImagePayload = {
  prompt: string;
  size: string;
  quality: string;
  background: string;
  output_format: string;
  count: number;
  client_id?: string | null;
  enhance: boolean;
};

export function useImages(clientId?: string | null) {
  const qs = clientId ? `?client_id=${clientId}` : "";
  return useQuery<ImageGeneration[]>({
    queryKey: ["images", clientId ?? "all"],
    queryFn: () => api.get<ImageGeneration[]>(`/images${qs}`),
  });
}

export function useGenerateImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: GenerateImagePayload) => api.post<ImageGeneration>("/images/generate", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["images"] }),
  });
}

export function useDeleteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/images/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["images"] }),
  });
}

// Paths (not full URLs) -- pass these to triggerDownload() from lib/api,
// which fetches and saves the file itself rather than relying on a plain
// <a download> link, which is unreliable across origins (see api.ts).
export function zipDownloadPath(id: string) {
  return `/images/${id}/download-zip`;
}

export function imageDownloadPath(id: string, index: number) {
  return `/images/${id}/files/${index}/download`;
}
