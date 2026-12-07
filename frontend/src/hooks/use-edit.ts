"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, uploadFile } from "@/lib/api";
import type { Media, Timeline } from "@/app/(app)/folders/studio/model";

export type { Clip, Timeline, Track, Media } from "@/app/(app)/folders/studio/model";

export type EditUpdate = { at: number; text: string };
export type EditCommand = {
  id: string; video: string; scene: string | null; at_s: number | null; text: string;
  status: "pending" | "working" | "done" | "failed" | "question" | "cancelled"; created: number; updates: EditUpdate[];
};
export type EditScene = {
  id: string; title: string; from: number; to: number; voice?: string; notes?: string;
  start_s: number; end_s: number; clip: string | null; clip_mtime: number | null; thumb: string | null; thumb_v: number;
  render: { state?: "queued" | "rendering" | "done" | "failed"; seconds?: number; error?: string; at?: number };
};
export type Span = { id: string; a: number; b: number; text?: string; name?: string };
export type Mark = { id: string; at: number; name: string };
export type EditMap = {
  tracks?: { voice?: Span[]; text?: Span[]; sfx?: Mark[]; music?: Span[]; ambience?: Span[] };
  changes?: { at: string; text: string }[];
};

export type ProgressStep = {
  id: string; name: string; state: "waiting" | "working" | "done" | "needs_you" | "failed";
  note?: string; at?: number; files?: { path: string; label?: string }[];
};

/** A file in this video's edit/imports (Media / Audio tab). src is relative to the video folder. */
export type ImportItem = { src: string; name: string; media: Media; bytes: number; dur?: number | null };
export type LibrarySound = { file: string; name: string; kind: "music" | "effect" | "voice"; bytes: number };
/** Something Claude made for this video: `file` = in studio/public (copied into edit/imports when used),
 *  `src` = already inside the video folder (assets/, jobs/). group = the folder it came from. */
export type ClaudeFile = { file?: string; src?: string; name: string; media: Media; group: string; at: number };

export type EditState = {
  path: string; title: string; channel: string | null; has_scenes: boolean; fps: number;
  scenes: EditScene[]; map: EditMap; preview: string | null;
  wave: { duration: number; peaks: number[] } | null;
  /** edit/full_render.json: the Studio's Export ("export") or Claude's final render ("final"); old files have no kind */
  final: { kind?: "export" | "final"; state: string; step?: string; error?: string; file?: string; seconds?: number; at?: number; progress?: number;
    note?: string | null; missing?: string[] | null; cut?: string | null; tracks_error?: string | null;
    /** the finished file, checked (length, sound, size, fps, black, upload copy) */
    check?: { ok: boolean; problems?: string[]; summary?: string; file?: string } | null } | null;
  timeline: Timeline;
  frames: { fps: number; count: number; cols: number; rows: number; w: number; h: number; url: string; v: number } | null;
  progress: { steps: ProgressStep[] }; preview_mtime: number | null; full_render: string | null; assets_v: number;
  asset_v?: Record<string, number>;
  /** true while the app re-copies voice/music/sfx after studio/public audio changed (auto resync) */
  audio_refreshing?: boolean;
  commands: EditCommand[]; listening: { at: number; video: string | null; state: string } | null;
  imports: ImportItem[];
  claude_files?: ClaudeFile[];
  /** a video with no scenes: the finished file the Studio plays (self-registration), or why nothing can play */
  base?: { file?: string; how?: string; seconds?: number; note?: string } | null;
  project?: { stage?: string | null; looks?: string | null; stage_note?: string | null; approvals?: Record<string, { at: string; note?: string; file?: string }> | null; settings?: Record<string, unknown> | null };
  render_history?: RenderEntry[];
};

/** One render of this video (edit/render_history.jsonl, plus waiting/running requests). */
export type RenderEntry = {
  /** kind "task:resync" / "task:voice" = a step the app ran for Claude (not a render);
   *  "script" = a script Claude ran through the app's job queue (3D / parts renders), named by `label` */
  id: string; state: "waiting" | "rendering" | "done" | "failed";
  kind?: "scenes" | "final" | "export" | "script" | `task:${string}`;
  scenes?: string[] | null; queued?: number; started?: number; finished?: number; seconds?: number; error?: string;
  label?: string; script?: string;
};

/** The Studio page state. Polls so Claude's replies, new renders and export progress show up right away. */
export function useEditState(path: string | null) {
  return useQuery<EditState>({
    queryKey: ["edit", path],
    queryFn: () => api.get<EditState>(`/edit?path=${encodeURIComponent(path ?? "")}`),
    enabled: !!path,
    refetchInterval: 2000,
  });
}

export function useSendCommand(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { text: string; scene: string | null; at_s: number | null }) =>
      api.post<EditCommand>("/edit/commands", { path, ...b }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}

export function useCancelCommand(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<EditCommand>(`/edit/commands/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}

/** Saves the timeline. `rev` = the version this edit was based on; the server answers 409 if it changed meanwhile. */
export function useSaveTimeline(path: string | null) {
  return useMutation({
    mutationFn: (b: { timeline: Timeline; rev: number }) => api.put<{ saved: boolean; rev: number }>("/edit/timeline", { path, ...b }),
  });
}

/** The Export button: builds the final video from the timeline and files it as the next version. */
export type ExportOptions = { height?: number; fps?: number; quality?: "recommended" | "high" };
export function useStartFinal(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (o: ExportOptions = {}) => api.post<{ queued: boolean }>("/edit/final", { path, ...o }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}

/** Import: uploads a file into this video's edit/imports/. */
export function useImportFile(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadFile<ImportItem>("/edit/import", file, { path: path ?? "" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}

/** Every sound already used in any video (studio/public) -- the Audio tab's library. */
export function useSoundLibrary() {
  return useQuery<LibrarySound[]>({ queryKey: ["edit-library"], queryFn: () => api.get<LibrarySound[]>("/edit/library"), staleTime: 300_000 });
}

/** Copies a library sound into this video's edit/imports; returns where it landed. */
export function useLibraryUse(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: string) => api.post<ImportItem>("/edit/library/use", { path, file }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}

/** Freeze frame: a still picture of a video at a source time, saved in edit/imports. */
export function useFreeze(path: string | null) {
  return useMutation({
    mutationFn: (b: { src: string; at: number }) => api.post<ImportItem>("/edit/freeze", { path, ...b }),
  });
}

/** Clip tools: reverse / extract audio / measure loudness / voice effects. New files land in edit/processed/. */
export function useClipOp(path: string | null) {
  return useMutation({
    mutationFn: (b: { op: "reverse" | "extract" | "normalize" | "audiofx"; src: string; inp?: number; length?: number; fx?: string[] }) =>
      api.post<{ src?: string; dur?: number | null; gain_db?: number }>("/edit/op", { path, ...b }),
  });
}

/** Record voiceover: uploads the browser recording; the server turns it into an .m4a in edit/imports/. */
export function useRecordVoice(path: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadFile<ImportItem>("/edit/record", file, { path: path ?? "" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["edit", path] }),
  });
}
