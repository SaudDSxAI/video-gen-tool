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
    // Prepend the new image straight into the cache instead of invalidating
    // and refetching the whole history. Refetching would hand back a fresh
    // signed link for every past image too (not just the new one) -- since
    // those links change every time, the browser can't tell they're the
    // same file and re-downloads all of them from storage. That's what was
    // making things feel slower and slower as the history grew.
    onSuccess: (newImage) => {
      qc.setQueryData<ImageGeneration[]>(["images", "all"], (old) => (old ? [newImage, ...old] : [newImage]));
      if (newImage.client_id) {
        qc.setQueryData<ImageGeneration[]>(["images", newImage.client_id], (old) =>
          old ? [newImage, ...old] : [newImage]
        );
      }
    },
  });
}

export function useDeleteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/images/${id}`),
    // Same idea as above: drop the deleted image from whatever image lists
    // are already cached instead of refetching (and re-signing/re-downloading)
    // everything else.
    onSuccess: (_data, id) => {
      qc.setQueriesData<ImageGeneration[]>({ queryKey: ["images"] }, (old) => old?.filter((img) => img.id !== id));
    },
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
