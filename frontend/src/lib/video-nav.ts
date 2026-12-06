/** Shared bits between the launcher, the all-projects grid and the Studio page. */
import type { FolderVideo } from "@/types";

export const CHANNELS = ["Easy Go", "Saud Ahmad", "LearnDigit", "General"] as const;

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

/** Most-recently-opened paths, newest first. */
export function recentPaths(): string[] {
  return readRecents()
    .sort((a, b) => b.at - a.at)
    .map((r) => r.path);
}
