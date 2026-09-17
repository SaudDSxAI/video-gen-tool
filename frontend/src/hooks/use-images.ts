"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, downloadUrl } from "@/lib/api";
import type { ImageGeneration } from "@/types";

export type GenerateImagePayload = {
  prompt: string;
  size: string;
  quality: string;
  background: string;
  output_format: string;
  count: number;
  client_id?: string | null;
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

export function zipDownloadUrl(id: string) {
  return downloadUrl(`/images/${id}/download-zip`);
}

export function imageDownloadUrl(id: string, index: number) {
  return downloadUrl(`/images/${id}/files/${index}/download`);
}
