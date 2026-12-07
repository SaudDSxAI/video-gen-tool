"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Film, FolderOpen, Search, Trash2, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { buildIndex, search } from "@/lib/search";
import { allVideos, folderFileUrl, useVideoLibrary } from "@/hooks/use-video-folders";
import { CHANNELS, filesHref, num, STAGE_NAMES, studioHref } from "@/lib/video-nav";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { FolderVideo } from "@/types";

function DeleteProjectDialog({ v, open, onOpenChange }: { v: FolderVideo; open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = (v2: boolean) => {
    if (busy) return;
    onOpenChange(v2);
    if (!v2) setErr(null);
  };

  async function del() {
    setBusy(true);
    setErr(null);
    try {
      await api.delete(`/video-folders/item?path=${encodeURIComponent(v.path)}`);
      qc.invalidateQueries({ queryKey: ["video-folders"] });
      onOpenChange(false);
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not delete this project.");
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete “{v.title}”?</DialogTitle>
        </DialogHeader>
        <p className="text-[13.5px] text-text-muted">
          This removes it from the app right away. It isn&apos;t actually erased — it&apos;s moved into a hidden
          <code className="mx-1 rounded bg-bg-subtle px-1 py-0.5 font-mono text-[12px]">_deleted</code>
          folder inside your videos folder, so it can be recovered later if you need it.
        </p>
        {err && <p className="text-[13.5px] text-danger">{err}</p>}
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)} disabled={busy}>Cancel</Button>
          <Button variant="destructive" onClick={del} disabled={busy}>{busy ? "Deleting…" : "Delete"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VideoCard({ v }: { v: FolderVideo }) {
  const latest = v.versions[v.versions.length - 1];
  const n = num(v);
  const [confirmOpen, setConfirmOpen] = useState(false);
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
        {(v.stage || v.stage_note) && (
          <span title={v.stage_note ? `${v.stage_note} (the stage label is set by hand; this is what the files show)` : undefined}
            className={cn("absolute left-1.5 top-1.5 max-w-[92%] truncate rounded-full px-2 py-0.5 text-[11px] font-medium backdrop-blur",
            v.stage === "done" ? "bg-success/85 text-white" : "bg-black/55 text-white")}>
            {v.stage ? STAGE_NAMES[v.stage] ?? v.stage : "No stage"}
            {/* audit B2: "Building · files: ready to upload" */}
            {v.stage_note && v.looks && <span className="text-[#ffcf70]"> · files: {v.looks}</span>}
          </span>
        )}
        {v.work?.final?.state === "rendering" && (
          <span className="absolute inset-x-0 bottom-0 h-1 bg-black/40">
            <span className="block h-full bg-accent transition-[width] duration-700" style={{ width: `${Math.round((v.work.final.progress ?? 0) * 100)}%` }} />
          </span>
        )}
      </Link>
      <div className="min-w-0">
        <Link href={studioHref(v.path)} className="line-clamp-2 text-[13.5px] font-medium leading-snug text-text">{v.title}</Link>
        <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[12px] text-text-faint">
          <span className="truncate">{v.channel ?? "—"}{n ? ` · ${n}` : ""}{latest ? ` · ${latest.tag}` : ""}</span>
          <span className="flex shrink-0 items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
            <Link href={filesHref(v.path)} title="Files" className="hover:text-text"><FolderOpen className="h-3.5 w-3.5" /></Link>
            <button type="button" title="Delete project" aria-label="Delete project"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmOpen(true); }}
              className="hover:text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
          </span>
        </div>
      </div>
      <DeleteProjectDialog v={v} open={confirmOpen} onOpenChange={setConfirmOpen} />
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

  const all = useMemo(() => allVideos(data).sort((a, b) => Number(num(b) ?? 0) - Number(num(a) ?? 0)), [data]);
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
          <h1 className="text-[26px] font-semibold tracking-[-0.02em] text-text">All videos</h1>
          <p className="mt-1 text-[14px] text-text-muted">
            {isLoading ? "Loading…" : shown.length === all.length ? `${all.length} video${all.length === 1 ? "" : "s"}` : `${shown.length} of ${all.length} videos`}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <label className="flex flex-1 items-center gap-2.5 rounded-[10px] border border-border bg-bg-elevated px-3.5 py-2.5 focus-within:border-border-strong">
          <Search className="h-4 w-4 shrink-0 text-text-faint" />
          <input ref={box} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title, number, topic…"
            className="w-full bg-transparent text-[14.5px] text-text outline-none placeholder:text-text-faint" />
          {q ? <button onClick={() => setQ("")} className="text-text-faint hover:text-text"><X className="h-4 w-4" /></button>
            : <kbd className="rounded border border-border px-1.5 font-mono text-[12px] text-text-faint">/</kbd>}
        </label>
        <div className="flex flex-wrap gap-1.5">
          {[null, ...CHANNELS].map((c) => (
            <button key={c ?? "all"} onClick={() => setChannel(c)}
              className={cn("rounded-full border px-3 py-1.5 text-[14px] transition-colors",
                channel === c ? "border-text bg-text text-bg" : "border-border text-text-muted hover:border-border-strong")}>{c ?? "All"}</button>
          ))}
        </div>
      </div>

      {isLoading ? <p className="text-sm text-text-muted">Loading…</p>
        : error && !data ? <p className="text-sm text-danger">Could not read the videos folder. Is the app running?</p>
        : shown.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {shown.map((v) => <VideoCard key={v.path} v={v} />)}
          </div>
        ) : <p className="py-10 text-center text-[14px] text-text-muted">
          {!all.length ? "No videos yet. Start a new project, or ask Claude in the chat to make one."
            : q.trim() ? `Nothing matches “${q}”${channel ? ` in ${channel}` : ""}.` : `No videos in ${channel ?? "this view"} yet.`}
        </p>}

    </div>
  );
}

export default function VideosPageWrap() {
  return <Suspense fallback={<p className="text-sm text-text-muted">Loading…</p>}><VideosPage /></Suspense>;
}
