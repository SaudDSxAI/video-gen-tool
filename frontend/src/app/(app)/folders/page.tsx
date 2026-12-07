"use client";

/* Home (7 Dec 2026): only what matters for making videos.
   1. what needs attention now (renders running / failed, problems on this computer)
   2. continue a recent video: stage, render state, latest export
   3. the four channels
   4. how to start a new one (here, or by asking Claude in the chat) */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, ArrowRight, Check, CheckCircle2, Copy, Film, Loader2, MessageSquare, Plus, Search, XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { allVideos, folderFileUrl, useSystemStatus, useVideoLibrary } from "@/hooks/use-video-folders";
import { ago, CHANNELS, num, openedTimes, STAGE_NAMES, STAGE_ORDER, studioHref, touchedAt } from "@/lib/video-nav";
import type { FolderVideo } from "@/types";

/* ---------------------------------------------------------------- status helpers */

type Work = "rendering" | "queued" | "failed" | null;

/** The one thing to say about a video's renders right now. Failures older than 3 days are history, not news. */
function workOf(v: FolderVideo): { kind: Work; text: string; progress?: number } {
  const f = v.work?.final;
  if (f?.state === "rendering") return { kind: "rendering", text: f.step || "Rendering", progress: f.progress ?? undefined };
  if (f?.state === "queued") return { kind: "queued", text: "Waiting to render" };
  if (v.work?.scenes === "rendering") return { kind: "rendering", text: "Rendering scenes" };
  const s = v.work?.script;
  if (s?.state === "running") return { kind: "rendering", text: `Running: ${s.label || "script"}` };
  const fresh = (f?.at ?? 0) * 1000 > Date.now() - 3 * 86400_000;
  if (f?.state === "failed" && fresh) return { kind: "failed", text: f.error || "The last render failed." };
  if (v.work?.scenes === "failed") return { kind: "failed", text: "A scene render failed. Open the video to see why." };
  if (s?.state === "failed" && (s.at ?? 0) * 1000 > Date.now() - 3 * 86400_000)
    return { kind: "failed", text: `${s.label || "A script"} failed: ${s.error || "open the video to see why"}` };
  return { kind: null, text: "" };
}

function latestExport(v: FolderVideo): { tag: string; when: number } | null {
  const last = v.versions[v.versions.length - 1];
  if (!last) return null;
  const times = Object.values(last.files).map((f) => Date.parse(f.modified)).filter(Number.isFinite);
  return { tag: last.tag, when: times.length ? Math.max(...times) : 0 };
}

/* ---------------------------------------------------------------- pieces */

function Thumb({ v, className }: { v: FolderVideo; className?: string }) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-[8px] border border-border bg-bg-subtle", className)}>
      {v.thumbnail ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={folderFileUrl(v.thumbnail)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center"><Film className="h-4 w-4 text-text-faint" /></div>
      )}
    </div>
  );
}

/** Nine small steps, filled up to the video's stage. */
function StageMeter({ stage, looks, note }: { stage?: string | null; looks?: string | null; note?: string | null }) {
  const at = stage ? STAGE_ORDER.indexOf(stage) : -1;
  return (
    <div className="flex items-center gap-2"
      title={(stage ? `Stage: ${STAGE_NAMES[stage] ?? stage}` : "No stage yet") + (looks ? ` · the files show: ${looks}` : "")}>
      <div className="flex gap-[3px]" aria-hidden>
        {STAGE_ORDER.map((s, i) => (
          <span key={s} className={cn("h-[5px] w-[9px] rounded-full", i <= at ? (stage === "done" ? "bg-success" : "bg-text") : "bg-border-strong")} />
        ))}
      </div>
      <span className="text-[12.5px] text-text-muted">{stage ? STAGE_NAMES[stage] ?? stage : "Not started"}</span>
      {/* audit B2: the label is set by hand; when the files say more (or less), show what they really show */}
      {note && looks && <span className="truncate text-[12px] text-warning">· files show: {looks}</span>}
    </div>
  );
}

function WorkLine({ v }: { v: FolderVideo }) {
  const w = workOf(v);
  if (w.kind === "rendering" || w.kind === "queued") {
    return (
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 text-[12.5px] text-text">
          <Loader2 className="h-3 w-3 animate-spin" /> {w.text}
        </span>
        {w.progress != null && (
          <div className="h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
            <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${Math.round(w.progress * 100)}%` }} />
          </div>
        )}
      </div>
    );
  }
  if (w.kind === "failed") {
    return <span className="flex items-start gap-1.5 text-[12.5px] text-danger"><XCircle className="mt-[2px] h-3 w-3 shrink-0" /><span className="line-clamp-2">{w.text}</span></span>;
  }
  const ex = latestExport(v);
  return (
    <span className="text-[12.5px] text-text-faint">
      {ex ? <>Exported <span className="font-mono text-text-muted">{ex.tag}</span>{ex.when ? ` · ${ago(ex.when)}` : ""}</> : "Not exported yet"}
    </span>
  );
}

function VideoRow({ v }: { v: FolderVideo }) {
  const n = num(v);
  return (
    <Link href={studioHref(v.path)}
      className="group flex items-center gap-4 rounded-[12px] border border-border bg-bg-elevated p-3 pr-4 transition-colors hover:border-border-strong">
      <Thumb v={v} className="h-[84px] w-[48px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="min-w-0">
          <p className="truncate text-[14.5px] font-medium text-text">{v.title}</p>
          <p className="truncate font-mono text-[11.5px] text-text-faint">{v.channel ?? "No channel"}{n ? ` · ${n}` : ""}{touchedAt(v) ? ` · ${ago(touchedAt(v))}` : ""}</p>
        </div>
        <StageMeter stage={v.stage} looks={v.looks} note={v.stage_note} />
        <WorkLine v={v} />
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 text-text-faint opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  );
}

function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-[12.5px] font-medium uppercase tracking-[0.1em] text-text-faint">{children}</h2>
      {right}
    </div>
  );
}

function SystemPanel() {
  const { data, isError } = useSystemStatus();
  if (isError) return null;   // the shell already says when the backend is down
  if (!data || !data.problems.length) return null;
  return (
    <section className="flex flex-col gap-2 rounded-[12px] border border-border bg-bg-elevated p-4">
      <p className="flex items-center gap-2 text-[14px] font-medium text-text">
        <AlertTriangle className={cn("h-4 w-4", data.ok ? "text-warning" : "text-danger")} />
        {data.ok ? "Mostly ready, with a few notes" : "Some things on this computer need fixing"}
      </p>
      <ul className="flex flex-col gap-1.5 pl-6">
        {data.problems.map((p) => (
          <li key={p.text} className="text-[13.5px]">
            <span className={p.level === "error" ? "text-danger" : "text-warning"}>{p.text}</span>{" "}
            <span className="text-text-muted">{p.fix}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ClaudeTip() {
  const [copied, setCopied] = useState(false);
  const prompt = "Make a video about ___ for the ___ channel.";
  return (
    <section className="flex flex-col gap-3 rounded-[12px] border border-dashed border-border-strong p-5 sm:flex-row sm:items-center">
      <MessageSquare className="h-5 w-5 shrink-0 text-text-faint" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-text">Or ask Claude to make the whole video</p>
        <p className="text-[13.5px] text-text-muted">Start a new chat and say what you want. Script, voice, visuals and the final render show up here as it works.</p>
      </div>
      <button type="button"
        onClick={() => { void navigator.clipboard?.writeText(prompt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}
        className="flex shrink-0 items-center gap-2 rounded-[8px] border border-border bg-bg-elevated px-3 py-2 font-mono text-[12px] text-text-muted transition-colors hover:border-border-strong hover:text-text">
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : `“${prompt}”`}
      </button>
    </section>
  );
}

/* ---------------------------------------------------------------- new video */

function NewProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState<string>(CHANNELS[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = (v: boolean) => {
    if (busy) return;
    onOpenChange(v);
    if (!v) { setTitle(""); setChannel(CHANNELS[0]); setErr(null); }
  };

  async function create() {
    if (!title.trim() || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api.post<{ path: string }>("/video-folders/new", { title: title.trim(), channel });
      onOpenChange(false);
      router.push(studioHref(res.path));
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Could not create the video.");
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New video</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="np-title">Title</Label>
            <Input id="np-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="What's this video about?" onKeyDown={(e) => { if (e.key === "Enter") void create(); }} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <p className="text-[13px] text-text-faint">
            Makes an empty video with the channel&apos;s settings and opens it in the Studio, ready for your own clips.
          </p>
          {err && <p className="text-[13.5px] text-danger">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => close(false)} disabled={busy}>Cancel</Button>
          <Button onClick={() => void create()} disabled={!title.trim() || busy}>{busy ? "Creating…" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- page */

export default function Home() {
  const router = useRouter();
  const [fast, setFast] = useState(false);
  const { data, isLoading, error } = useVideoLibrary(fast);
  const [newOpen, setNewOpen] = useState(false);
  const all = useMemo(() => allVideos(data), [data]);

  // newest first: the later of "opened here" (this browser) and "changed on disk" (Claude works without opening it)
  const [opened, setOpened] = useState<Map<string, number>>(new Map());
  useEffect(() => { setOpened(openedTimes()); }, [data]);
  const recent = useMemo(() => {
    const score = (v: FolderVideo) => Math.max(touchedAt(v), opened.get(v.path) ?? 0);
    return [...all].sort((a, b) => score(b) - score(a) || Number(num(b) ?? 0) - Number(num(a) ?? 0));
  }, [all, opened]);

  const active = useMemo(() => recent.filter((v) => workOf(v).kind), [recent]);
  const busy = active.some((v) => workOf(v).kind !== "failed");
  useEffect(() => setFast(busy), [busy]);
  const continueList = recent.filter((v) => !active.includes(v)).slice(0, 6);

  const counts = useMemo(() => {
    const m = new Map<string, { n: number; latest?: FolderVideo }>();
    for (const v of recent) {
      const c = v.channel ?? "General";
      const e = m.get(c) ?? { n: 0 };
      m.set(c, { n: e.n + 1, latest: e.latest ?? v });
    }
    return m;
  }, [recent]);

  // N = new video, / = search all videos
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest("input, textarea, [role=dialog]")) return;
      if (e.key === "n" || e.key === "N") { e.preventDefault(); setNewOpen(true); }
      if (e.key === "/") { e.preventDefault(); router.push("/folders/open"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-9">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-text">Your videos</h1>
          <p className="mt-1 text-[14px] text-text-muted">
            {isLoading ? "Loading…" : !all.length ? "Nothing here yet" : `${all.length} video${all.length === 1 ? "" : "s"} in ${counts.size} channel${counts.size === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/folders/open"
            className="flex h-9 items-center gap-2 rounded-[10px] border border-border px-3 text-[13.5px] text-text-muted transition-colors hover:border-border-strong hover:text-text">
            <Search className="h-4 w-4" /> Find
            <kbd className="rounded border border-border px-1 font-mono text-[11px] text-text-faint">/</kbd>
          </Link>
          <Button onClick={() => setNewOpen(true)} className="h-9 gap-2">
            <Plus className="h-4 w-4" /> New video
            <kbd className="rounded border border-current/30 px-1 font-mono text-[11px] opacity-60">N</kbd>
          </Button>
        </div>
      </header>

      <SystemPanel />

      {error && !data && (
        <p className="rounded-[12px] border border-danger/40 bg-danger-soft p-4 text-[14px] text-danger">
          Could not read the videos folder: {error instanceof ApiError ? error.message : "the backend did not answer"}.
        </p>
      )}

      {active.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>Needs attention</SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{active.map((v) => <VideoRow key={v.path} v={v} />)}</div>
        </section>
      )}

      {(isLoading || continueList.length > 0 || !active.length) && <section className="flex flex-col gap-3">
        <SectionTitle right={all.length > 0 && <Link href="/folders/open" className="text-[13px] text-text-muted hover:text-text">All videos</Link>}>
          Continue
        </SectionTitle>
        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-[110px] animate-pulse rounded-[12px] border border-border bg-bg-elevated" />)}
          </div>
        ) : continueList.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{continueList.map((v) => <VideoRow key={v.path} v={v} />)}</div>
        ) : !active.length && (
          <p className="rounded-[12px] border border-border bg-bg-elevated p-6 text-center text-[14px] text-text-muted">
            No videos yet. Make one with <span className="text-text">New video</span>, or ask Claude in the chat.
          </p>
        )}
      </section>}

      <section className="flex flex-col gap-3">
        <SectionTitle right={<Link href="/channels" className="text-[13px] text-text-muted hover:text-text">Channel settings</Link>}>
          Channels
        </SectionTitle>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {CHANNELS.map((c) => {
            const e = counts.get(c);
            return (
              <Link key={c} href={`/folders/open?ch=${encodeURIComponent(c)}`}
                className="flex flex-col gap-1 rounded-[12px] border border-border bg-bg-elevated p-4 transition-colors hover:border-border-strong">
                <span className="text-[14.5px] font-medium text-text">{c}</span>
                <span className="text-[12.5px] text-text-muted">{e ? `${e.n} video${e.n === 1 ? "" : "s"}` : "No videos yet"}</span>
                {e?.latest && <span className="truncate text-[12px] text-text-faint" title={e.latest.title}>Latest: {e.latest.title}</span>}
              </Link>
            );
          })}
        </div>
      </section>

      <ClaudeTip />
      <SystemFooter />

      <NewProjectDialog open={newOpen} onOpenChange={setNewOpen} />
    </div>
  );
}

/** One quiet line at the bottom: all good, and whether Claude's queue listener is on. */
function SystemFooter() {
  const { data } = useSystemStatus();
  if (!data) return null;
  const s = data.script_running;
  return (
    <>
      {s && (
        <p className="flex items-center justify-center gap-2 pb-2 text-[12.5px] text-text-muted">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Running for Claude: {s.label || s.name}
          {s.video ? ` (${s.video.split("/").pop()})` : ""} · {Math.max(1, Math.round((s.seconds || 0) / 60))} min
        </p>
      )}
      {!data.problems.length && (
        <p className="flex items-center justify-center gap-2 pb-4 text-[12.5px] text-text-faint">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" /> This computer is ready to render
          {data.claude_listening ? " · Claude is connected" : ""}
        </p>
      )}
    </>
  );
}
