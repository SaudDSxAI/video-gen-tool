"use client";
import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, fileUrl } from "@/lib/api";
import type { FolderPlaylist, FolderVideo, SystemStatus, VideoLibrary } from "@/types";

/** Everything in the project's videos/ folder: playlists (with their videos) and standalone videos.
 *  A tiny "did anything change?" check runs every 2 s (/video-folders/stamp) and reloads the list the moment Claude
 *  creates or changes a video; the full list also refreshes every 30 s, or every 3 s while something renders (`fast`). */
export function useVideoLibrary(fast = false) {
  const qc = useQueryClient();
  const { data: st } = useQuery<{ stamp: string }>({ queryKey: ["video-folders-stamp"], queryFn: () => api.get("/video-folders/stamp"), refetchInterval: 2000 });
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!st?.stamp) return;
    if (last.current !== null && last.current !== st.stamp) void qc.invalidateQueries({ queryKey: ["video-folders"] });
    last.current = st.stamp;
  }, [st?.stamp, qc]);
  return useQuery<VideoLibrary>({ queryKey: ["video-folders"], queryFn: () => api.get<VideoLibrary>("/video-folders"), refetchInterval: fast ? 3000 : 30000 });
}

/** All videos once (playlists flattened, each path once). */
export function allVideos(data: VideoLibrary | undefined): FolderVideo[] {
  const vids = [...(data?.playlists ?? []).flatMap((p) => p.videos.map((v) => ({ ...v, playlist: v.playlist ?? p.title }))), ...(data?.videos ?? [])];
  const seen = new Set<string>();
  return vids.filter((v) => (seen.has(v.path) ? false : (seen.add(v.path), true)));
}

/** Plain-words health of this computer's app (tools, keys, Remotion, Claude's queue). */
export function useSystemStatus() {
  return useQuery<SystemStatus>({ queryKey: ["system-status"], queryFn: () => api.get<SystemStatus>("/video-folders/system"), refetchInterval: 20000 });
}

export type FolderDetail = (FolderVideo & { kind: "video"; files_base: string }) | (FolderPlaylist & { kind: "playlist"; files_base: string });

/** One video or playlist folder with all of its files. */
export function useVideoFolder(path: string | null) {
  return useQuery<FolderDetail>({
    queryKey: ["video-folder", path],
    queryFn: () => api.get<FolderDetail>(`/video-folders/item?path=${encodeURIComponent(path ?? "")}`),
    enabled: !!path,
    refetchInterval: 15000,
  });
}

/** URL of a file inside videos/ (paths come from the API, relative to videos/). */
export function folderFileUrl(path: string | null | undefined): string {
  if (!path) return "";
  return fileUrl(`/video-files/${path.split("/").map(encodeURIComponent).join("/")}`);
}

export type VideoPictureFile = { name: string; path: string; size_bytes: number; group: string };
export type VideoPictures = { slug: string; path: string; title: string; channel: string | null; count: number; files: VideoPictureFile[] };
/** All pictures made for videos (in the video folders), grouped by video. */
export function useVideoPictures() {
  return useQuery<{ videos: VideoPictures[] }>({ queryKey: ["video-pictures"], queryFn: () => api.get("/video-folders/pictures"), staleTime: 30000 });
}
