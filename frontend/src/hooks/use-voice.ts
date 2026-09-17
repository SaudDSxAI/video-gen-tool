"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, downloadUrl } from "@/lib/api";
import type { Voiceover, VoicePart, VoiceTuning, VoicePreset } from "@/types";

export function useVoicesList() {
  return useQuery<{ voices: string[] }>({ queryKey: ["voices"], queryFn: () => api.get("/voice/voices") });
}

export function useVoiceovers(clientId?: string | null) {
  const qs = clientId ? `?client_id=${clientId}` : "";
  return useQuery<Voiceover[]>({ queryKey: ["voiceovers", clientId ?? "all"], queryFn: () => api.get(`/voice${qs}`) });
}

export function useVoiceover(id: string) {
  return useQuery<Voiceover>({
    queryKey: ["voiceover", id],
    queryFn: () => api.get<Voiceover>(`/voice/${id}`),
    enabled: !!id,
  });
}

export function useCreateVoiceover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; client_id?: string | null; gap_ms?: number }) =>
      api.post<Voiceover>("/voice", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceovers"] }),
  });
}

export function useUpdateVoiceover(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title?: string; gap_ms?: number }) => api.patch<Voiceover>(`/voice/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["voiceover", id] });
      qc.invalidateQueries({ queryKey: ["voiceovers"] });
    },
  });
}

export function useDeleteVoiceover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/voice/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceovers"] }),
  });
}

export function useAddPart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { text: string; voice: string; tuning?: VoiceTuning; instructions?: string | null }) =>
      api.post<VoicePart>(`/voice/${voiceoverId}/parts`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] }),
  });
}

export function useUpdatePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; text?: string; voice?: string; tuning?: VoiceTuning; instructions?: string | null }) =>
      api.patch<VoicePart>(`/voice/parts/${id}`, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] }),
  });
}

export function useDeletePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (partId: string) => api.delete(`/voice/parts/${partId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] }),
  });
}

export function useReorderParts(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedPartIds: string[]) =>
      api.post(`/voice/${voiceoverId}/parts/reorder`, { ordered_part_ids: orderedPartIds }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] }),
  });
}

export function useGeneratePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (partId: string) => api.post<VoicePart>(`/voice/parts/${partId}/generate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] }),
  });
}

export function useMergeVoiceover(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (outputFormat: string = "mp3") =>
      api.post<Voiceover>(`/voice/${voiceoverId}/merge?output_format=${outputFormat}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["voiceover", voiceoverId] });
      qc.invalidateQueries({ queryKey: ["voiceovers"] });
    },
  });
}

export function usePresets() {
  return useQuery<VoicePreset[]>({ queryKey: ["presets"], queryFn: () => api.get("/voice/presets/all") });
}

export function useCreatePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { name: string; voice: string; tuning?: VoiceTuning; instructions?: string | null }) =>
      api.post<VoicePreset>("/voice/presets", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["presets"] }),
  });
}

export function useDeletePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/voice/presets/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["presets"] }),
  });
}

export function mergedDownloadUrl(url: string) {
  return downloadUrl(url);
}
