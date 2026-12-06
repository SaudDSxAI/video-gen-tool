/** Shared bits between the launcher, the all-projects grid and the Studio page. */
import type { FolderVideo } from "@/types";

export const CHANNELS = ["Easy Go", "Saud Ahmad", "LearnDigit", "General"] as const;

/** The project stages (studio_mcp/project.py STAGES), in order, with the names the app shows. */
export const STAGE_NAMES: Record<string, string> = {
  topic: "Topic", research: "Research", script: "Script", visuals: "Look", voice: "Voice",
  build: "Building", review: "Review", final: "Final", done: "Done",
};
export const STAGE_ORDER = Object.keys(STAGE_NAMES);

/** When a video was last touched: ISO string from video.json, or the newest render-status time. */
export function touchedAt(v: Pick<FolderVideo, "updated" | "work">): number {
  const t = v.updated ? Date.parse(v.updated) : 0;
  const f = (v.work?.final?.at ?? 0) * 1000;
  return Math.max(Number.isFinite(t) ? t : 0, f);
}

/** "5 min ago", "yesterday", "3 Dec". */
export function ago(ms: number): string {
  if (!ms) return "";
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 172800) return "yesterday";
  return new Date(ms).toLocaleDateString([], { day: "numeric", month: "short" });
}

export const num = (v: Pick<FolderVideo, "path">) => v.path.split("/").pop()?.match(/^(\d{3,})_/)?.[1] ?? null;
export const studioHref = (path: string) => `/folders/studio?path=${encodeURIComponent(path)}`;
export const filesHref = (path: string) => `/folders/view?path=${encodeURIComponent(path)}`;

const RECENTS_KEY = "recent-projects";
const RECENTS_MAX = 14;
type Recent = { path: string; at: number };

function readRecents(): Recent[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    const list = raw ? (JSON.parse(raw) as Recent[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

/** Call once a video's Studio page has actually loaded, so "recent projects" reflects what was opened. */
export function rememberRecent(path: string) {
  try {
    const list = readRecents().filter((r) => r.path !== path);
    list.unshift({ path, at: Date.now() });
    localStorage.setItem(RECENTS_KEY, JSON.stringify(list.slice(0, RECENTS_MAX)));
  } catch {
    // private mode / storage full -- the launcher just shows no recents, not worth surfacing
  }
}

/** path -> when it was last opened in this browser (ms). */
export function openedTimes(): Map<string, number> {
  return new Map(readRecents().map((r) => [r.path, r.at]));
}

/** Most-recently-opened paths, newest first. */
export function recentPaths(): string[] {
  return readRecents()
    .sort((a, b) => b.at - a.at)
    .map((r) => r.path);
}
