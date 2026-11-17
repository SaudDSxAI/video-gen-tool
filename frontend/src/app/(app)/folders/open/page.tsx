"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Film, FolderOpen, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { buildIndex, search } from "@/lib/search";
import { folderFileUrl, useVideoLibrary } from "@/hooks/use-video-folders";
import { CHANNELS, filesHref, num, studioHref } from "@/lib/video-nav";
import type { FolderVideo } from "@/types";

function VideoCard({ v }: { v: FolderVideo }) {
  const latest = v.versions[v.versions.length - 1];
  const n = num(v);
  return (
    <div className="group flex flex-col gap-2">
      <Link href={studioHref(v.path)}
        className="relative block aspect-[9/16] overflow-hidden rounded-[10px] border border-border bg-bg-subtle transition-colors group-hover:border-border-strong">
        {v.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={folderFileUrl(v.thumbnail)} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center"><Film className="h-6 w-6 text-text-faint" /></div>
        )}
      </Link>
      <div className="min-w-0">
        <Link href={studioHref(v.path)} className="line-clamp-2 text-[13.5px] font-medium leading-snug text-text">{v.title}</Link>
        <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10.5px] text-text-faint">
          <span className="truncate">{v.channel ?? "—"}{n ? ` · ${n}` : ""}{latest ? ` · ${latest.tag}` : ""}</span>
          <Link href={filesHref(v.path)} title="Files" className="shrink-0 opacity-0 transition-opacity hover:text-text group-hover:opacity-100">
            <FolderOpen className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

const ss = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};

function VideosPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { data, isLoading, error } = useVideoLibrary();
  // search and channel live in the address, so Back brings you to exactly the same list
  const [q, setQ] = useState(params.get("q") ?? "");
  const [channel, setChannel] = useState<string | null>(params.get("ch"));
  useEffect(() => {
    const id = setTimeout(() => {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      if (channel) sp.set("ch", channel);
      const url = `/folders/open${sp.toString() ? `?${sp}` : ""}`;
      router.replace(url, { scroll: false });
      ss.set("videos:list", url);
    }, 250);
    return () => clearTimeout(id);
  }, [q, channel, router]);
  const box = useRef<HTMLInputElement>(null);

  const all = useMemo(() => {
    const vids = [...(data?.playlists ?? []).flatMap((p) => p.videos.map((v) => ({ ...v, playlist: v.playlist ?? p.title }))), ...(data?.videos ?? [])];
    const seen = new Set<string>();
    return vids.filter((v) => (seen.has(v.path) ? false : (seen.add(v.path), true)))
      .sort((a, b) => Number(num(b) ?? 0) - Number(num(a) ?? 0));
  }, [data]);
  const { data: kw } = useQuery<Record<string, string>>({ queryKey: ["video-keywords"], queryFn: () => api.get("/edit/keywords"), staleTime: 120000 });
  const index = useMemo(() => buildIndex(all, (v) => [v.title, v.slug, v.channel, v.playlist, num(v), v.status, v.remotion?.composition], (v) => kw?.[v.path] ?? ""), [all, kw]);
  const shown = useMemo(() => search(index, q).filter((v) => !channel || v.channel === channel), [index, q, channel]);

  // remember and restore how far down the list you were
  const restored = useRef(false);
  useEffect(() => {
    const main = document.getElementById("app-main");
    if (!main) return;
    const save = () => ss.set("videos:scroll", String(main.scrollTop));
    main.addEventListener("scroll", save, { passive: true });
    return () => main.removeEventListener("scroll", save);
  }, []);
  useEffect(() => {
    if (restored.current || !data) return;
    restored.current = true;
    const y = Number(ss.get("videos:scroll") || 0);
    requestAnimationFrame(() => { const main = document.getElementById("app-main"); if (main) main.scrollTop = y; });
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea");
      if (e.key === "/" && !typing) { e.preventDefault(); box.current?.focus(); }
      if (e.key === "Escape" && document.activeElement === box.current) setQ("");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-text">All projects</h1>
          <p className="mt-1 text-[14px] text-text-muted">{all.length} videos. Open one to see its scenes, voice, text and sounds.</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex flex-1 items-center gap-2.5 rounded-[10px] border border-border bg-bg-elevated px-3.5 py-2.5 focus-within:border-border-strong">
          <Search className="h-4 w-4 shrink-0 text-text-faint" />
          <input ref={box} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, number, topic…"
            className="w-full bg-transparent text-[14.5px] text-text outline-none placeholder:text-text-faint" />
          {q ? <button onClick={() => setQ("")} className="text-text-faint hover:text-text"><X className="h-4 w-4" /></button>
            : <kbd className="rounded border border-border px-1.5 font-mono text-[10.5px] text-text-faint">/</kbd>}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[null, ...CHANNELS].map((c) => (
            <button key={c ?? "all"} onClick={() => setChannel(c)}
              className={cn("rounded-full border px-3 py-1.5 text-[13px] transition-colors",
                channel === c ? "border-text bg-text text-bg" : "border-border text-text-muted hover:border-border-strong")}>{c ?? "All"}</button>
          ))}
        </div>
      </div>

      {isLoading ? <p className="text-sm text-text-muted">Loading…</p>
        : error ? <p className="text-sm text-danger">Could not read the videos folder.</p>
        : shown.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {shown.map((v) => <VideoCard key={v.path} v={v} />)}
          </div>
        ) : <p className="py-10 text-center text-[14px] text-text-muted">Nothing matches “{q}”.</p>}

    </div>
  );
}

export default function VideosPageWrap() {
  return <Suspense fallback={<p className="text-sm text-text-muted">Loading…</p>}><VideosPage /></Suspense>;
}
