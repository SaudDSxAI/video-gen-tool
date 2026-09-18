"use client";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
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

// Patch one voiceover's cached copy directly instead of invalidating and
// refetching it. Refetching would hand back a fresh signed S3 link for
// every part (and the merged file) -- not just whatever actually changed
// -- and since those links differ every time, the browser can't tell
// they're the same file and re-downloads all of them. Same fix already
// applied to the image history.
function patchVoiceover(qc: QueryClient, id: string, patch: (v: Voiceover) => Voiceover) {
  qc.setQueryData<Voiceover>(["voiceover", id], (old) => (old ? patch(old) : old));
}

export function useCreateVoiceover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; client_id?: string | null; gap_ms?: number }) =>
      api.post<Voiceover>("/voice", payload),
    onSuccess: (created) => {
      qc.setQueriesData<Voiceover[]>({ queryKey: ["voiceovers"] }, (old) => (old ? [created, ...old] : [created]));
    },
  });
}

export function useUpdateVoiceover(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title?: string; gap_ms?: number }) => api.patch<Voiceover>(`/voice/${id}`, payload),
    onSuccess: (updated) => {
      patchVoiceover(qc, id, (v) => ({ ...v, title: updated.title, gap_ms: updated.gap_ms }));
      qc.setQueriesData<Voiceover[]>({ queryKey: ["voiceovers"] }, (old) =>
        old?.map((v) => (v.id === id ? { ...v, title: updated.title, gap_ms: updated.gap_ms } : v))
      );
    },
  });
}

export function useDeleteVoiceover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/voice/${id}`),
    onSuccess: (_data, id) => {
      qc.setQueriesData<Voiceover[]>({ queryKey: ["voiceovers"] }, (old) => old?.filter((v) => v.id !== id));
    },
  });
}

export function useAddPart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { text: string; voice: string; tuning?: VoiceTuning; instructions?: string | null }) =>
      api.post<VoicePart>(`/voice/${voiceoverId}/parts`, payload),
    onSuccess: (newPart) => {
      patchVoiceover(qc, voiceoverId, (v) => ({ ...v, parts: [...v.parts, newPart] }));
    },
  });
}

export function useUpdatePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; text?: string; voice?: string; tuning?: VoiceTuning; instructions?: string | null }) =>
      api.patch<VoicePart>(`/voice/parts/${id}`, payload),
    onSuccess: (updatedPart) => {
      patchVoiceover(qc, voiceoverId, (v) => ({
        ...v,
        parts: v.parts.map((p) => (p.id === updatedPart.id ? updatedPart : p)),
      }));
    },
  });
}

export function useDeletePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (partId: string) => api.delete(`/voice/parts/${partId}`),
    onSuccess: (_data, partId) => {
      patchVoiceover(qc, voiceoverId, (v) => ({ ...v, parts: v.parts.filter((p) => p.id !== partId) }));
    },
  });
}

export function useReorderParts(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedPartIds: string[]) =>
      api.post(`/voice/${voiceoverId}/parts/reorder`, { ordered_part_ids: orderedPartIds }),
    // Optimistic: reorder the cached parts immediately instead of waiting
    // for the server round trip, so dragging feels instant rather than
    // flickering back to the old order for a moment.
    onMutate: async (orderedPartIds) => {
      await qc.cancelQueries({ queryKey: ["voiceover", voiceoverId] });
      const previous = qc.getQueryData<Voiceover>(["voiceover", voiceoverId]);
      if (previous) {
        const byId = new Map(previous.parts.map((p) => [p.id, p]));
        const reordered = orderedPartIds
          .map((id, i) => {
            const part = byId.get(id);
            return part ? { ...part, order_index: i } : undefined;
          })
          .filter((p): p is VoicePart => !!p);
        qc.setQueryData<Voiceover>(["voiceover", voiceoverId], { ...previous, parts: reordered });
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData(["voiceover", voiceoverId], context.previous);
    },
  });
}

export function useGeneratePart(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      partId,
      overrides,
    }: {
      partId: string;
      overrides?: { text?: string; voice?: string; instructions?: string | null };
    }) => api.post<VoicePart>(`/voice/parts/${partId}/generate`, overrides ?? {}),
    onSuccess: (updatedPart) => {
      patchVoiceover(qc, voiceoverId, (v) => ({
        ...v,
        parts: v.parts.map((p) => (p.id === updatedPart.id ? updatedPart : p)),
      }));
    },
  });
}

export function useMergeVoiceover(voiceoverId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (outputFormat: string = "mp3") =>
      api.post<Voiceover>(`/voice/${voiceoverId}/merge?output_format=${outputFormat}`),
    onSuccess: (merged) => {
      qc.setQueryData(["voiceover", voiceoverId], merged);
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
    onSuccess: (created) => {
      qc.setQueryData<VoicePreset[]>(["presets"], (old) => (old ? [...old, created] : [created]));
    },
  });
}

export function useDeletePreset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/voice/presets/${id}`),
    onSuccess: (_data, id) => {
      qc.setQueryData<VoicePreset[]>(["presets"], (old) => old?.filter((p) => p.id !== id));
    },
  });
}
