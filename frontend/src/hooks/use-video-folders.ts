"use client";
import { useQuery } from "@tanstack/react-query";
import { api, fileUrl } from "@/lib/api";
import type { FolderPlaylist, FolderVideo, VideoLibrary } from "@/types";

/** Everything in the project's videos/ folder: playlists (with their videos) and standalone videos. */
export function useVideoLibrary() {
  return useQuery<VideoLibrary>({ queryKey: ["video-folders"], queryFn: () => api.get<VideoLibrary>("/video-folders"), refetchInterval: 15000 });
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
