"use client";

import { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, ArrowLeftToLine, ArrowRightToLine, ChevronDown, Copy, Diamond, Download, Eye, EyeOff, FlipHorizontal2, Flag,
  Image as ImageIcon, Keyboard, Loader2, Lock, Magnet, Maximize, Minimize, Mic, MousePointer2, Pause, Play, Plus, Redo2, RotateCw, Rewind, Scissors,
  Snowflake, Sparkles, Sticker, Trash2, Type, Undo2, Unlock, Video, Volume2, VolumeX, Wand2, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApiError, api } from "@/lib/api";
import { folderFileUrl } from "@/hooks/use-video-folders";
import { rememberRecent } from "@/lib/video-nav";
import {
  useClipOp, useEditState, useFreeze, useImportFile, useLibraryUse, useRecordVoice, useStartFinal,
  type EditState, type ExportOptions,
} from "@/hooks/use-edit";
import {
  type Clip, type TextStyle, type Timeline, type Track, LAYER_FX, RENDER, accepts, addTrack, asV2, clamp, clipAt, duration, end,
  filePos, findClip, fits, kindOf, mainTrack, mapClip, mapTrack, nextAdjacent, normalize, place, r3, removeClips, splitAt, srcTime,
  trimToPlayhead, uid,
} from "./model";
import { Player } from "./engine";
import { Clock, useClock, useClockThrottled } from "./clock";
import { fmtTC, PEAKS_PER_S, probeDuration, usePeaks, useThumbs } from "./media";
import { DRAG_MIME, LeftPanel, type DragItem } from "./left-panel";
import { Inspector, type ClipOps } from "./inspector";
import { Stage, studioFileUrl } from "./stage";
import { fontFaceCss } from "./fonts";
import { StepDetail } from "./progress";
import { ProjectStatus } from "./renders";
import { ShortcutsDialog } from "./shortcuts";

/* Studio = CapCut-style editor for one video. Every track is independent. Import media, drag it anywhere on the
   timeline (or "+" = at the playhead), cut it as often as you like, change it on the right. The preview and the
   Export use the same rules (look.ts), so what you see is what gets rendered. */

const backUrl = () => { try { return sessionStorage.getItem("videos:list") || "/folders/open"; } catch { return "/folders/open"; } };
const HEAD_W = 150;
const RULER_H = 28;
const rowH = (tr: Track) => (tr.main ? 72 : tr.kind === "audio" ? 52 : tr.clips.every((c) => c.media === "video" || c.media === "image") ? 56 : 36);
const sid = (id: string) => "S" + String(parseInt(id.replace(/\D/g, ""), 10));
const CLIP_COLOR: Record<Clip["media"], string> = {
  video: "bg-[#1d2a3a]", image: "bg-[#1d2a3a]", audio: "bg-[#0d4a4c]", text: "bg-[#a8641f]", sticker: "bg-[#a33f73]",
  effect: "bg-[#5b3fb0]", filter: "bg-[#2f5fb8]", adjust: "bg-[#2b7a5b]",
};

type Drag =
  | { mode: "seek" }
  | { mode: "move"; id: string; offset: number; x0: number; y0: number; moved: boolean }
  | { mode: "trim"; id: string; side: "l" | "r"; base: Clip; limLo: number; limHi: number }
  | { mode: "box"; x0: number; y0: number; moved: boolean; add: boolean };
type Ghost = { id: string; start: number; dur: number; target: string | "new-top" | "new-bottom" } | null;

function Studio({ path }: { path: string }) {
  const { data, isLoading, error, refetch } = useEditState(path);
  if (isLoading) return <div className="capcut flex h-screen items-center justify-center bg-bg text-sm text-text-muted">Loading…</div>;
  // React Query keeps `data` when a background poll fails (e.g. the backend restarting). Only show an error page when
  // there is nothing to edit at all -- never unmount the editor (and lose unsaved edits + undo) because of one failed poll.
  if (!data) {
    const missing = error instanceof ApiError && (error.status === 404 || error.status === 400);
    return (
      <div className="capcut flex h-screen flex-col items-center justify-center gap-3 bg-bg text-sm">
        <p className={missing ? "text-danger" : "text-text-muted"}>
          {missing ? "This video was not found."
            : error instanceof ApiError && error.status === 503 ? error.message   // e.g. timeline.json could not be read (file kept)
            : "Can't reach the app right now -- retrying…"}
        </p>
        <button onClick={() => void refetch()} className="rounded-[5px] bg-white/[0.07] px-3 py-1.5 text-[13px] text-text hover:bg-white/10">Try again</button>
      </div>
    );
  }
  return <Editor data={data} path={path} refetch={refetch} offline={!!error} />;
}

type Refetch = () => Promise<{ data?: EditState }>;

function Editor({ data, path, refetch, offline }: { data: EditState; path: string; refetch: Refetch; offline: boolean }) {
  const router = useRouter();
  const startFinal = useStartFinal(path);
  const doImport = useImportFile(path);
  const libUse = useLibraryUse(path);
  const freeze = useFreeze(path);
  const clipOp = useClipOp(path);
  const recordVoice = useRecordVoice(path);

  // the launcher's "Recent" row reads this
  useEffect(() => { rememberRecent(path); }, [path]);

  // ---------------- timeline state + history + autosave ----------------
  const [tl, setTlRaw] = useState<Timeline>(() => asV2(data.timeline));
  const tlRef = useRef(tl); tlRef.current = tl;
  const rev = useRef<number>(data.timeline?.rev ?? 0);
  const dirty = useRef(false);
  const undoStack = useRef<Timeline[]>([]);
  const redoStack = useRef<Timeline[]>([]);
  const [, bump] = useState(0);
  const lastKey = useRef<{ key: string; at: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const setTl = (next: Timeline) => { tlRef.current = next; dirty.current = true; setTlRaw(next); };
  const remember = () => { undoStack.current = [...undoStack.current.slice(-80), tlRef.current]; redoStack.current = []; bump((n) => n + 1); };
  const commit = (next: Timeline, key?: string) => {
    const now = Date.now();
    const merge = key && lastKey.current?.key === key && now - lastKey.current.at < 900;
    if (!merge) remember();
    lastKey.current = key ? { key, at: now } : null;
    setTl(next);
  };
  const doUndo = () => { const prev = undoStack.current.pop(); if (!prev) return; redoStack.current.push(tlRef.current); lastKey.current = null; setTl(prev); bump((n) => n + 1); };
  const doRedo = () => { const nx = redoStack.current.pop(); if (!nx) return; undoStack.current.push(tlRef.current); lastKey.current = null; setTl(nx); bump((n) => n + 1); };

  // Autosave: 600 ms after the last change. One save at a time; edits made while a save runs are saved right after.
  // Network/server errors retry with backoff (1 s, 2 s, 4 s ... 15 s); a rejected save (4xx) stops and says why.
  // Leaving the page or closing the tab sends the last change with keepalive, and the browser asks before closing
  // while something is unsaved. Export waits for the save first, so it never renders an older timeline.
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  const inflight = useRef<Promise<void> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fails = useRef(0);
  const alive = useRef(true);
  const putTimeline = (body: Timeline, keepalive = false) =>
    api.put<{ saved: boolean; rev: number }>("/edit/timeline", { path, timeline: body, rev: rev.current }, keepalive ? { keepalive: true } : {});
  /** another writer (Claude, another window) saved first: show their version, keep ours one Undo away. */
  const takeServer = async () => {
    const r = await refetch().catch(() => null);
    const srv = r?.data?.timeline;
    if (!srv) return;
    undoStack.current = [...undoStack.current.slice(-80), tlRef.current]; redoStack.current = [];
    rev.current = srv.rev ?? 0; dirty.current = false; lastKey.current = null;
    tlRef.current = asV2(srv); setTlRaw(tlRef.current); bump((n) => n + 1);
    setNote("This video was changed by Claude or another window -- showing the newest version. Undo (Cmd+Z) brings your edit back.");
  };
  const flush = async (): Promise<boolean> => {
    clearTimeout(retryTimer.current);
    while (inflight.current) await inflight.current;
    if (!dirty.current) return true;
    const body = tlRef.current;
    const res = { ok: false };
    const run = (async () => {
      setSaveState("saving");
      try {
        const r = await putTimeline(body);
        rev.current = r.rev; fails.current = 0; res.ok = true;
        if (tlRef.current === body) dirty.current = false;
        setSavedAt(Date.now()); setSaveState("idle");
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) { setSaveState("idle"); await takeServer(); return; }
        setSaveState("error");
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) { setNote(`Could not save: ${e.message}`); return; }
        fails.current += 1;
        const wait = Math.min(15000, 1000 * 2 ** (fails.current - 1));
        setNote(`Not saved yet -- the app is not answering. Retrying in ${Math.round(wait / 1000)} s…`);
        if (alive.current) retryTimer.current = setTimeout(() => void flush(), wait);
      }
    })();
    inflight.current = run;
    try { await run; } finally { inflight.current = null; }
    if (res.ok && dirty.current && alive.current) retryTimer.current = setTimeout(() => void flush(), 300);
    return res.ok && !dirty.current;
  };
  /** save everything now (used before Export). false = could not save the latest version. */
  const flushAll = async () => {
    for (let i = 0; i < 5 && dirty.current; i++) {
      const before = tlRef.current;
      if (!(await flush()) && dirty.current && tlRef.current === before) return false;
    }
    return !dirty.current;
  };
  useEffect(() => {
    if (!dirty.current) return;
    const id = setTimeout(() => void flush(), 600);
    return () => clearTimeout(id);
  }, [tl]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    alive.current = true;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!dirty.current) return;
      void putTimeline(tlRef.current, true).catch(() => {});
      e.preventDefault(); e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => {
      alive.current = false;
      window.removeEventListener("beforeunload", onUnload);
      clearTimeout(retryTimer.current);
      // leaving the Studio inside the app (Back button): send the last change, don't wait for the 600 ms timer
      void (inflight.current ?? Promise.resolve()).then(() => { if (dirty.current) return putTimeline(tlRef.current, true); }).catch(() => {});
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const srv = data.timeline;
    if (srv && (srv.rev ?? 0) > rev.current && !dirty.current && !inflight.current) {
      rev.current = srv.rev ?? 0; tlRef.current = asV2(srv); setTlRaw(tlRef.current);
    }
  }, [data.timeline]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------- player ----------------
  const rel = data.path;
  const renderUrl = useMemo(() => {
    // no scenes -> no preview.mp4; play the registered finished file (self-registration, audit A1)
    const p = data.preview ?? data.full_render ?? data.base?.file;
    return p ? `${folderFileUrl(p)}?v=${Math.round(data.preview_mtime ?? 0)}` : "";
  }, [data.preview, data.full_render, data.base, data.preview_mtime]);
  // Non-RENDER sources (e.g. edit/stems/*) are plain files that can be overwritten in place by an audio/video fix
  // made outside the app (another conversation, a script). Without a version on the URL, an already-loaded
  // <video>/<audio> element -- and sometimes the browser's own HTTP cache -- keeps the old content indefinitely.
  // `asset_v` (7 Dec 2026) = one version per file the timeline uses (its change time), so a file rewritten in place
  // anywhere in the video folder (stems, imports, assets) gets a new URL and the engine reloads just that element.
  // `assets_v` (newest change under edit/stems/) stays as the fallback for files not in the map yet.
  const urlOf = useCallback(
    (src: string) => (src === RENDER ? renderUrl
      : `${folderFileUrl(`${rel}/${src}`)}?v=${data.asset_v?.[src] ?? data.assets_v ?? 0}`),
    [renderUrl, rel, data.assets_v, data.asset_v],
  );
  const clockRef = useRef<Clock | null>(null);
  if (!clockRef.current) clockRef.current = new Clock();
  const clock = clockRef.current;
  const [playing, setPlaying] = useState(false);
  const player = useRef<Player | null>(null);
  if (!player.current) player.current = new Player(tl, urlOf, clock.set, setPlaying);
  useEffect(() => { player.current?.setUrlOf(urlOf); }, [urlOf]);
  useEffect(() => () => player.current?.close(), []);
  useEffect(() => { player.current?.setTimeline(tl); }, [tl]);
  const seek = useCallback((x: number) => player.current?.seek(Math.max(0, x)), []);
  const total = duration(tl);
  const W = tl.width ?? 1080, H = tl.height ?? 1920, FPS = tl.fps ?? 30;
  const now = () => player.current?.t ?? 0;
  const videoRefs = useRef(new Map<string, (el: HTMLVideoElement | null) => void>());
  const refFor = (key: string) => {
    let f = videoRefs.current.get(key);
    if (!f) { f = (el) => player.current?.registerVideo(key, el); videoRefs.current.set(key, f); }
    return f;
  };

  // ---------------- selection ----------------
  const [sel, setSel] = useState<string[]>([]);
  const primary = sel.length ? sel[sel.length - 1] : null;
  const selF = primary ? findClip(tl, primary) : null;
  const pick = (id: string | null, add = false) => setSel((s) => (id === null ? [] : add ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  /** change one clip by id (async tools use this, so a selection change while they run can't hit the wrong clip). */
  const editClip = (id: string | null, f: (c: Clip) => Clip, key?: string) => {
    const cur = id ? findClip(tlRef.current, id) : null;
    if (!cur || cur.track.locked) return;
    let next = normalize(mapClip(tlRef.current, cur.clip.id, f));
    const after = findClip(next, cur.clip.id);
    if (after && !after.track.main && !fits(after.track, after.clip.start, after.clip.dur, after.clip.id)) next = place(next, after.clip, after.track.id, after.clip.start);
    commit(next, key ? `${cur.clip.id}:${key}` : undefined);
  };
  const editSel = (f: (c: Clip) => Clip, key?: string) => editClip(primary, f, key);
  const editTl = (f: (x: Timeline) => Timeline) => commit(normalize(f(tlRef.current)));

  // ---------------- adding things ----------------
  const [leftStep, setLeftStep] = useState<string | null>(null);
  const resolve = async (it: DragItem): Promise<Clip | null> => {
    switch (it.kind) {
      case "text": return { id: uid(), media: "text", name: it.name ?? "Text", start: 0, dur: 3, text: { ...it.text }, tf: {} };
      case "sticker": return { id: uid(), media: "sticker", name: "Sticker", sticker: it.char, start: 0, dur: 3, text: { text: "", size: 220 }, tf: {} };
      case "effect": return { id: uid(), media: "effect", name: it.label, start: 0, dur: 3, effect: { name: it.name, intensity: 1, speed: 1 } };
      case "filter": return { id: uid(), media: "filter", name: it.name, start: 0, dur: 3, filter: { name: it.name, amount: 1 } };
      case "adjust": return { id: uid(), media: "adjust", name: "Adjustment", start: 0, dur: 3, adj: {} };
      case "transition": return null;
      default: {
        let src: string, name = it.name;
        let media = it.kind === "file" ? it.media : "audio";
        // library sounds and Claude's studio/public files are copied into this video first (the answer says what it is)
        if (it.kind === "library") { const r = await libUse.mutateAsync(it.file); src = r.src; name = r.name; media = r.media ?? media; } else src = it.src;
        const p = await probeDuration(urlOf(src), media);
        return { id: uid(), media, src, name, start: 0, dur: r3(p.dur), in: 0, srcDur: media === "image" ? undefined : r3(p.dur), mw: p.w, mh: p.h };
      }
    }
  };
  /** where a new clip goes when no track is given: layer fx on their own top track, pictures on main when it's empty. */
  const placeNew = (cur: Timeline, c: Clip, at: number, track: string | null) => {
    if (track) return place(cur, c, track, at);
    if (LAYER_FX.includes(c.media)) {
      const fx = cur.tracks.find((x) => !x.main && x.kind === "video" && x.clips.length && x.clips.every((y) => LAYER_FX.includes(y.media)) && fits(x, at, c.dur));
      if (fx) return place(cur, c, fx.id, at);
      const [n, id] = addTrack(cur, "video", cur.tracks[0]?.id, "above");
      return place(n, c, id, at);
    }
    const main = mainTrack(cur);
    if ((c.media === "video" || c.media === "image") && !main.clips.length) return place(cur, c, main.id, at);
    return place(cur, c, null, at);
  };
  const applyTransition = (type: string) => {
    const cur = tlRef.current, at = now();
    const tr = selF && selF.track.kind === "video" ? (findClip(cur, selF.clip.id)?.track ?? mainTrack(cur)) : mainTrack(cur);
    let best: Clip | null = null, bd = Infinity;
    for (const c of tr.clips) if (nextAdjacent(tr, c) && Math.abs(end(c) - at) < bd) { bd = Math.abs(end(c) - at); best = c; }
    if (!best) { setNote("No cut on this track to put a transition on. Split a clip first."); return; }
    const b = best;
    commit(mapClip(cur, b.id, (c) => ({ ...c, trans: { type, dur: r3(Math.min(0.6, c.dur / 2, nextAdjacent(tr, c)!.dur / 2)) } })));
    pick(b.id);
  };
  const addAtPlayhead = async (it: DragItem) => {
    if (it.kind === "transition") { applyTransition(it.type); return; }
    const c = await resolve(it).catch(() => null);
    if (!c) { setNote("Could not add that."); return; }
    commit(placeNew(tlRef.current, c, now(), null));
    pick(c.id);
  };
  const importFiles = async (files: File[], at?: { t: number; track: string | null }) => {
    for (const f of files) {
      try {
        const it = await doImport.mutateAsync(f);
        if (at) {
          const c = await resolve({ kind: "file", src: it.src, media: it.media, name: it.name });
          if (c) { commit(placeNew(tlRef.current, c, at.t, at.track)); pick(c.id); at = { ...at, t: at.t + c.dur }; }
        }
      } catch (e) { setNote(e instanceof Error ? e.message : "Import failed."); }
    }
  };
  const addCaptions = (style: TextStyle) => {
    const spans = (data.map?.tracks?.voice ?? []).filter((s) => s.text);
    if (!spans.length) { setNote("No voice timing for this video yet."); return; }
    let cur = tlRef.current;
    const [n, id] = addTrack(cur, "video", cur.tracks[0]?.id, "above");
    cur = mapTrack(n, id, (tr) => ({ ...tr, name: "Captions", clips: spans.map((s) => ({ id: uid(), media: "text" as const, name: "Caption", start: r3(s.a), dur: r3(Math.max(0.2, s.b - s.a)), text: { ...style, text: s.text ?? "" }, tf: { y: Math.round(H * 0.28) } })) }));
    commit(normalize(cur));
    setNote(`Added ${spans.length} captions.`);
  };

  // ---------------- clip actions (toolbar + keys + context menu) ----------------
  const target = (): Clip | null => {
    const at = now();
    if (selF && at > selF.clip.start && at < end(selF.clip)) return selF.clip;
    return clipAt(mainTrack(tlRef.current), at) ?? null;
  };
  const locked = (id: string) => !!findClip(tlRef.current, id)?.track.locked;
  const actSplit = () => { const c = target(); if (!c || locked(c.id)) return; const [n, right] = splitAt(tlRef.current, c.id, now()); if (right) { commit(n); pick(right); } };
  const actSplitAll = () => {
    let cur = tlRef.current; const at = now();
    for (const tr of cur.tracks) { if (tr.locked) continue; const c = clipAt(tr, at); if (c) [cur] = splitAt(cur, c.id, at); }
    if (cur !== tlRef.current) commit(cur);
  };
  const actTrim = (side: "left" | "right") => { const c = target(); if (!c || locked(c.id)) return; commit(trimToPlayhead(tlRef.current, c.id, now(), side)); };
  const actDelete = () => { const ids = sel.filter((id) => !locked(id)); if (!ids.length) return; commit(removeClips(tlRef.current, ids)); setSel([]); };
  const actDuplicate = () => { if (!selF) return; const c = { ...selF.clip, id: uid() }; commit(place(tlRef.current, c, selF.track.id, end(selF.clip))); pick(c.id); };
  const clipboard = useRef<{ clip: Clip; track: string }[]>([]);
  const actCopy = () => { clipboard.current = sel.map((id) => findClip(tlRef.current, id)).filter(Boolean).map((f) => ({ clip: f!.clip, track: f!.track.id })); };
  const actPaste = () => {
    const cb = clipboard.current; if (!cb.length) return;
    const t0 = Math.min(...cb.map((x) => x.clip.start)), at = now();
    let cur = tlRef.current; const ids: string[] = [];
    for (const x of cb) { const c = { ...x.clip, id: uid() }; ids.push(c.id); cur = place(cur, c, x.track, at + (x.clip.start - t0)); }
    commit(cur); setSel(ids);
  };
  const actFreeze = async () => {
    const c = selF?.clip.media === "video" ? selF.clip : target();
    const at = now();
    if (!c || c.media !== "video" || !c.src || at < c.start || at >= end(c)) { setNote("Put the playhead over a video clip to freeze a frame."); return; }
    const f = findClip(tlRef.current, c.id)!;
    try {
      const r = await freeze.mutateAsync({ src: c.src, at: filePos(c, at) });
      let [n] = splitAt(tlRef.current, c.id, at);
      const img: Clip = { id: uid(), media: "image", src: r.src, name: "Freeze frame", start: at, dur: 3, tf: c.tf, mw: c.mw, mh: c.mh, crop: c.crop };
      n = f.track.main ? place(n, img, f.track.id, at) : place(n, img, null, at);
      commit(n); pick(img.id);
    } catch { setNote("Could not take that frame."); }
  };
  const actTf = (p: "flip" | "rot") => {
    if (!selF || selF.clip.media === "audio" || LAYER_FX.includes(selF.clip.media)) return;
    editSel((c) => ({ ...c, tf: { ...(c.tf ?? {}), ...(p === "flip" ? { flip: !c.tf?.flip } : { rotate: ((((c.tf?.rotate ?? 0) + 90) + 180) % 360) - 180 }) } }));
  };
  const toggleTrack = (id: string, k: "mute" | "hidden" | "locked") => commit(mapTrack(tlRef.current, id, (tr) => ({ ...tr, [k]: !tr[k] })));
  const toggleMarker = () => {
    const at = r3(now()), ms = tlRef.current.markers ?? [];
    const i = ms.findIndex((m) => Math.abs(m - at) < 0.05);
    commit({ ...tlRef.current, markers: i >= 0 ? ms.filter((_, j) => j !== i) : [...ms, at].sort((a, b) => a - b) });
  };

  // backend clip tools
  const [busy, setBusy] = useState<string | null>(null);
  const ops: ClipOps = {
    busy,
    reverse: async (c) => {
      if (!c.src) return;
      if (c.fx?.includes("reverse") && c.origSrc) { editClip(c.id, (x) => ({ ...x, src: x.origSrc, in: x.origIn ?? 0, origSrc: undefined, origIn: undefined, fx: x.fx?.filter((f) => f !== "reverse") })); return; }
      setBusy("Reversing…");
      try {
        const len = c.dur * (c.speed ?? 1);
        const r = await clipOp.mutateAsync({ op: "reverse", src: c.src, inp: c.in ?? 0, length: len });
        if (!r.src) throw new Error("Reverse failed.");
        editClip(c.id, (x) => ({ ...x, origSrc: x.src, origIn: x.in, src: r.src, in: 0, srcDur: r.dur ?? len, fx: [...(x.fx ?? []), "reverse"] }));
      } catch (e) { setNote(e instanceof Error ? e.message : "Reverse failed."); } finally { setBusy(null); }
    },
    extractAudio: async (c) => {
      if (!c.src) return;
      setBusy("Extracting audio…");
      try {
        const len = c.dur * (c.speed ?? 1);
        const r = await clipOp.mutateAsync({ op: "extract", src: c.src, inp: c.in ?? 0, length: len });
        if (!r.src) throw new Error("Could not extract the audio.");
        if (!findClip(tlRef.current, c.id)) return;
        const a: Clip = { id: uid(), media: "audio", src: r.src, name: `Audio of ${c.name ?? "video"}`, start: c.start, dur: c.dur, in: 0, speed: c.speed, srcDur: r.dur ?? len, gain: c.gain };
        let n = mapClip(tlRef.current, c.id, (x) => ({ ...x, mute: true }));
        const [n2, tid] = addTrack(n, "audio", mainTrack(n).id, "below");
        n = place(n2, a, tid, c.start);
        commit(n); pick(a.id);
      } catch (e) { setNote(e instanceof Error ? e.message : "Could not extract the audio."); } finally { setBusy(null); }
    },
    normalize: async (c) => {
      if (!c.src) return;
      setBusy("Measuring loudness…");
      try {
        const r = await clipOp.mutateAsync({ op: "normalize", src: c.src, inp: c.in ?? 0, length: c.dur * (c.speed ?? 1) });
        const g = Math.pow(10, (r.gain_db ?? 0) / 20);
        editClip(c.id, (x) => ({ ...x, gain: r3(clamp(g, 0, 4)), points: undefined, kf: x.kf ? { ...x.kf, volume: undefined } : undefined }));
        setNote(`Loudness set to -14 LUFS (${(r.gain_db ?? 0) > 0 ? "+" : ""}${r.gain_db} dB).`);
      } catch (e) { setNote(e instanceof Error ? e.message : "Could not measure."); } finally { setBusy(null); }
    },
    audioFx: async (c, fx) => {
      const orig = c.origSrc ?? c.src;
      if (!orig) return;
      const keep = (c.fx ?? []).filter((f) => f === "reverse");
      if (!fx.length) { editClip(c.id, (x) => ({ ...x, src: orig, origSrc: undefined, fx: keep.length ? keep : undefined })); return; }
      setBusy("Processing sound…");
      try {
        const r = await clipOp.mutateAsync({ op: "audiofx", src: orig, fx });
        if (!r.src) throw new Error("Sound processing failed.");
        editClip(c.id, (x) => ({ ...x, origSrc: orig, src: r.src, fx: [...keep, ...fx] }));
      } catch (e) { setNote(e instanceof Error ? e.message : "Sound processing failed."); } finally { setBusy(null); }
    },
  };

  // record voiceover
  const [rec, setRec] = useState<{ mr: MediaRecorder; t0: number } | null>(null);
  const recLive = useRef<{ mr: MediaRecorder; stream: MediaStream } | null>(null);
  // leaving the page while recording: release the microphone (and don't try to save half a take)
  useEffect(() => () => {
    const r = recLive.current; if (!r) return;
    r.mr.onstop = null;
    try { if (r.mr.state !== "inactive") r.mr.stop(); } catch { /* */ }
    r.stream.getTracks().forEach((x) => x.stop());
  }, []);
  const toggleRecord = async () => {
    if (rec) { rec.mr.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recLive.current = { mr, stream };
      const chunks: Blob[] = [];
      const t0 = now();
      mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        recLive.current = null;
        stream.getTracks().forEach((x) => x.stop());
        player.current?.pause();
        setRec(null);
        setBusy("Saving the recording…");
        try {
          const it = await recordVoice.mutateAsync(new File([new Blob(chunks, { type: mr.mimeType })], "voiceover.webm", { type: mr.mimeType }));
          const c: Clip = { id: uid(), media: "audio", src: it.src, name: "Voiceover", start: t0, dur: r3(it.dur ?? 1), in: 0, srcDur: r3(it.dur ?? 1) };
          const [n, tid] = addTrack(tlRef.current, "audio", mainTrack(tlRef.current).id, "below");
          commit(place(n, c, tid, t0)); pick(c.id);
        } catch (e) { setNote(e instanceof Error ? e.message : "Could not save the recording."); } finally { setBusy(null); }
      };
      mr.start();
      setRec({ mr, t0 });
      player.current?.play();
    } catch {
      recLive.current?.stream.getTracks().forEach((x) => x.stop()); recLive.current = null;
      setNote("The microphone is not available (allow it in the browser).");
    }
  };

  // ---------------- timeline geometry ----------------
  const scroller = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLDivElement>(null);
  const rows = useRef(new Map<string, HTMLDivElement>());
  const [laneVis, setLaneVis] = useState(900);
  const [view, setView] = useState<[number, number]>([0, 900]);
  const [zoom, setZoom] = useState(1);
  const [snap, setSnap] = useState(true);
  const [mode, setMode] = useState<"select" | "split">("select");
  const viewLen = Math.max(20, total * 1.12 + 4);
  const pps = (laneVis / viewLen) * zoom;
  const lanesW = Math.max(laneVis, viewLen * pps);
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const upd = () => { setLaneVis(Math.max(200, sc.clientWidth - HEAD_W - 16)); setView([sc.scrollLeft, sc.scrollLeft + sc.clientWidth - HEAD_W]); };
    upd();
    const ro = new ResizeObserver(upd); ro.observe(sc);
    sc.addEventListener("scroll", upd, { passive: true });
    return () => { ro.disconnect(); sc.removeEventListener("scroll", upd); };
  }, []);
  const timeAt = (clientX: number) => { const r = origin.current?.getBoundingClientRect(); return r ? Math.max(0, (clientX - r.left) / pps) : 0; };
  const zoomTo = (z: number) => {
    const sc = scroller.current; const nz = clamp(z, 1, 80);
    const anchorT = now();
    const before = anchorT * pps - (sc?.scrollLeft ?? 0);
    setZoom(nz);
    requestAnimationFrame(() => { if (sc) sc.scrollLeft = anchorT * (laneVis / viewLen) * nz - before; });
  };
  // listeners attach once and call the newest code through a ref (re-attaching on every render dropped events)
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  wheelRef.current = (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomTo(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); };
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const onWheel = (e: WheelEvent) => wheelRef.current(e);
    sc.addEventListener("wheel", onWheel, { passive: false });
    return () => sc.removeEventListener("wheel", onWheel);
  }, []);
  // while playing, keep the playhead in view (page by page, like CapCut)
  const ppsRef = useRef(pps); ppsRef.current = pps;
  useEffect(() => {
    if (!playing) return;
    return clock.subscribe(() => {
      const sc = scroller.current; if (!sc) return;
      const x = clock.t * ppsRef.current;
      if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - HEAD_W - 60) sc.scrollLeft = x - 40;
    });
  }, [playing, clock]);

  const snapPoints = (ignore: string[]) => {
    const pts = [0, now(), ...(tlRef.current.markers ?? [])];
    for (const tr of tlRef.current.tracks) for (const c of tr.clips) if (!ignore.includes(c.id)) pts.push(c.start, end(c));
    return pts;
  };
  const snapT = (x: number, pts: number[]) => {
    if (!snap) return x;
    const th = 8 / pps;
    let best = x, bd = th;
    for (const p of pts) { const d = Math.abs(p - x); if (d < bd) { bd = d; best = p; } }
    return best;
  };

  // ---------------- dragging (listeners attach at pointer-down) ----------------
  const [ghost, setGhostState] = useState<Ghost>(null);
  const ghostRef = useRef<Ghost>(null);
  const setGhost = (g: Ghost) => { ghostRef.current = g; setGhostState(g); };
  const [band, setBand] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const rowAt = (clientY: number): string | "new-top" | "new-bottom" => {
    let firstTop = Infinity;
    for (const tr of tlRef.current.tracks) {
      const el = rows.current.get(tr.id); if (!el) continue;
      const r = el.getBoundingClientRect();
      firstTop = Math.min(firstTop, r.top);
      if (clientY >= r.top - 2 && clientY < r.bottom + 2) return tr.id;
    }
    return clientY < firstTop ? "new-top" : "new-bottom";
  };
  const resolveTarget = (row: string, media: Clip["media"]): string | "new-top" | "new-bottom" => {
    if (row === "new-top" || row === "new-bottom") return kindOf(media) === "audio" ? "new-bottom" : "new-top";
    const tr = tlRef.current.tracks.find((x) => x.id === row);
    if (tr && accepts(tr, media) && !tr.locked) return row;
    return kindOf(media) === "audio" ? "new-bottom" : "new-top";
  };
  const commitPlace = (base: Timeline, c: Clip, tgt: string, start: number) => {
    if (tgt === "new-top" || tgt === "new-bottom") {
      const k = kindOf(c.media);
      const [n, id] = addTrack(base, k, tgt === "new-top" ? base.tracks[0]?.id : undefined, k === "video" ? "above" : "below");
      return place(n, c, id, start);
    }
    return place(base, c, tgt, start);
  };
  const onDragMove = (d: Drag, e: PointerEvent) => {
    if (d.mode === "seek") { seek(timeAt(e.clientX)); return; }
    if (d.mode === "box") {
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
      d.moved = true;
      setBand({ x0: d.x0, y0: d.y0, x1: e.clientX, y1: e.clientY });
      const ta = timeAt(Math.min(d.x0, e.clientX)), tb = timeAt(Math.max(d.x0, e.clientX));
      const ya = Math.min(d.y0, e.clientY), yb = Math.max(d.y0, e.clientY);
      const ids: string[] = [];
      for (const tr of tlRef.current.tracks) {
        const el = rows.current.get(tr.id); if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < ya || r.top > yb) continue;
        for (const c of tr.clips) if (end(c) > ta && c.start < tb) ids.push(c.id);
      }
      setSel(ids);
      return;
    }
    const f = findClip(tlRef.current, d.id);
    if (!f) return;
    if (d.mode === "move") {
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 4) return;
      d.moved = true;
      const c = f.clip;
      const pts = snapPoints([c.id]);
      let s = Math.max(0, timeAt(e.clientX) - d.offset);
      const s1 = snapT(s, pts), e1 = snapT(s + c.dur, pts);
      if (s1 !== s) s = s1; else if (e1 !== s + c.dur) s = e1 - c.dur;
      setGhost({ id: c.id, start: Math.max(0, s), dur: c.dur, target: resolveTarget(rowAt(e.clientY), c.media) });
      return;
    }
    const b = d.base, sp = b.speed ?? 1;
    const x = snapT(timeAt(e.clientX), snapPoints([b.id]));
    const timed = b.media === "video" || b.media === "audio";
    if (d.side === "l") {
      const ns = clamp(x, d.limLo, end(b) - 0.1);
      const dt = ns - b.start;
      setTl(normalize(mapClip(tlRef.current, b.id, (c) => ({ ...c, start: r3(ns), dur: r3(end(b) - ns), in: timed ? r3((b.in ?? 0) + dt * sp) : c.in,
        kf: b.kf ? Object.fromEntries(Object.entries(b.kf).map(([k, v]) => [k, (v ?? []).map((p) => ({ t: r3(p.t - dt), v: p.v }))])) : b.kf }))));
    } else {
      const ne = clamp(x, b.start + 0.1, d.limHi);
      setTl(normalize(mapClip(tlRef.current, b.id, (c) => ({ ...c, dur: r3(ne - b.start) }))));
    }
  };
  const onDragEnd = (d: Drag) => {
    if (d.mode === "box") { setBand(null); return; }
    const g = ghostRef.current;
    if (d.mode === "move" && d.moved && g) {
      const f = findClip(tlRef.current, d.id);
      if (f && !f.track.locked) {
        const dt = g.start - f.clip.start;
        let cur = commitPlace(tlRef.current, f.clip, g.target, g.start);
        for (const id of sel) {
          if (id === d.id) continue;
          const o = findClip(cur, id);
          if (o && !o.track.locked) cur = place(cur, o.clip, o.track.id, Math.max(0, o.clip.start + dt));
        }
        commit(cur);
      }
    }
    setGhost(null);
  };
  const handlers = useRef({ move: onDragMove, end: onDragEnd });
  handlers.current = { move: onDragMove, end: onDragEnd };
  const beginDrag = (d: Drag) => {
    const move = (e: PointerEvent) => handlers.current.move(d, e);
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); handlers.current.end(d); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const startTrim = (tr: Track, c: Clip, side: "l" | "r", e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault();
    pick(c.id);
    if (tr.locked) return;
    const sp = c.speed ?? 1;
    const others = tr.main ? [] : tr.clips.filter((x) => x.id !== c.id);
    const prevEnd = Math.max(0, ...others.filter((x) => end(x) <= c.start + 1e-6).map(end));
    const nextStart = Math.min(Infinity, ...others.filter((x) => x.start >= end(c) - 1e-6).map((x) => x.start));
    const timed = c.media === "video" || c.media === "audio";
    const limLo = Math.max(prevEnd, timed && !c.loop ? c.start - (c.in ?? 0) / sp : 0, 0);
    const srcLeft = timed && !c.loop && c.srcDur ? (c.srcDur - (c.in ?? 0)) / sp : Infinity;
    const limHi = Math.min(nextStart, c.start + srcLeft, 36000);
    remember(); lastKey.current = null;
    beginDrag({ mode: "trim", id: c.id, side, base: c, limLo, limHi });
  };
  const startMove = (tr: Track, c: Clip, e: React.PointerEvent) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    e.preventDefault();
    if (mode === "split" && !tr.locked) {
      const [n, right] = splitAt(tlRef.current, c.id, snapT(timeAt(e.clientX), snapPoints([c.id])));
      if (right) { commit(n); pick(right); }
      return;
    }
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (add) { pick(c.id, true); return; }
    if (!sel.includes(c.id)) pick(c.id); else setSel((s) => [...s.filter((x) => x !== c.id), c.id]);
    if (tr.locked) return;
    beginDrag({ mode: "move", id: c.id, offset: timeAt(e.clientX) - c.start, x0: e.clientX, y0: e.clientY, moved: false });
  };
  const startLane = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const add = e.shiftKey || e.metaKey || e.ctrlKey;
    if (!add) setSel([]);
    seek(timeAt(e.clientX));
    beginDrag({ mode: "box", x0: e.clientX, y0: e.clientY, moved: false, add });
  };
  const startSeek = (e: React.PointerEvent) => { if (e.button !== 0) return; e.preventDefault(); seek(timeAt(e.clientX)); beginDrag({ mode: "seek" }); };

  // drops from the left panel / Finder
  const [dropHint, setDropHint] = useState<{ row: string; t: number } | null>(null);
  const onDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes(DRAG_MIME) && !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault(); e.dataTransfer.dropEffect = "copy";
    setDropHint({ row: rowAt(e.clientY), t: timeAt(e.clientX) });
  };
  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const row = rowAt(e.clientY), at = timeAt(e.clientX);
    setDropHint(null);
    const raw = e.dataTransfer.getData(DRAG_MIME);
    if (raw) {
      let it: DragItem;
      try { it = JSON.parse(raw) as DragItem; } catch { return; }
      if (it.kind === "transition") { seek(at); applyTransition(it.type); return; }
      const c = await resolve(it).catch(() => null);
      if (!c) { setNote("Could not add that."); return; }
      commit(commitPlace(tlRef.current, c, resolveTarget(row, c.media), snapT(at, snapPoints([]))));
      pick(c.id);
      return;
    }
    const files = Array.from(e.dataTransfer.files);
    if (files.length) await importFiles(files, { t: at, track: row === "new-top" || row === "new-bottom" ? null : row });
  };

  // ---------------- context menu ----------------
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  useEffect(() => { if (!menu) return; const close = () => setMenu(null); window.addEventListener("pointerdown", close); return () => window.removeEventListener("pointerdown", close); }, [menu]);

  /** right-click a clip: it becomes the clip every menu action works on. */
  const openMenu = (c: Clip, e: React.MouseEvent) => {
    e.preventDefault();
    setSel((s) => (s.includes(c.id) ? [...s.filter((x) => x !== c.id), c.id] : [c.id]));
    setMenu({ x: e.clientX, y: e.clientY, id: c.id });
  };

  // ---------------- keyboard ----------------
  const [exportOpen, setExportOpen] = useState(false);
  const [ratioOpen, setRatioOpen] = useState(false);
  const [keysOpen, setKeysOpen] = useState(false);
  const [errOpen, setErrOpen] = useState(false);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  keyRef.current = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.("input, textarea, select, [contenteditable]")) return;
      // a dialog is open: Esc closes it, nothing else reaches the timeline behind it
      if (exportOpen) { if (e.key === "Escape") setExportOpen(false); return; }
      if (keysOpen) { if (e.key === "Escape" || e.key === "?") setKeysOpen(false); return; }
      if (e.key === "?") { e.preventDefault(); setKeysOpen(true); return; }
      if (e.key === "Escape" && errOpen) { setErrOpen(false); return; }
      if (e.key === "Escape" && (menu || ratioOpen)) { setMenu(null); setRatioOpen(false); return; }
      const mod = e.metaKey || e.ctrlKey, k = (e.key ?? "").toLowerCase();
      if (e.code === "Space") { if (e.repeat) { e.preventDefault(); return; } e.preventDefault(); player.current?.toggle(); }
      else if (mod && k === "z" && e.shiftKey) { e.preventDefault(); doRedo(); }
      else if (mod && (k === "z" || k === "y")) { e.preventDefault(); if (k === "z") doUndo(); else doRedo(); }
      else if (mod && k === "b" && e.shiftKey) { e.preventDefault(); actSplitAll(); }
      else if (mod && k === "b") { e.preventDefault(); actSplit(); }
      else if (mod && k === "c") { actCopy(); }
      else if (mod && k === "v") { e.preventDefault(); actPaste(); }
      else if (mod && k === "d") { e.preventDefault(); actDuplicate(); }
      else if (mod && k === "a") { e.preventDefault(); setSel(tlRef.current.tracks.flatMap((x) => x.clips.map((c) => c.id))); }
      else if (mod && (k === "=" || k === "+")) { e.preventDefault(); zoomTo(zoom * 1.4); }
      else if (mod && k === "-") { e.preventDefault(); zoomTo(zoom / 1.4); }
      else if (mod) return;
      else if (k === "q") actTrim("left");
      else if (k === "w") actTrim("right");
      else if (k === "delete" || k === "backspace") { e.preventDefault(); actDelete(); }
      else if (k === "p") editTl((x) => ({ ...x, magnet: x.magnet === false }));
      else if (k === "n") setSnap((s) => !s);
      else if (k === "a") setMode("select");
      else if (k === "b") setMode("split");
      else if (k === "m") toggleMarker();
      else if (k === "z" && e.shiftKey) zoomTo(1);
      else if (k === "arrowleft") { e.preventDefault(); seek(now() - (e.shiftKey ? 1 : 1 / FPS)); }
      else if (k === "arrowright") { e.preventDefault(); seek(now() + (e.shiftKey ? 1 : 1 / FPS)); }
      else if (k === "arrowup" || k === "arrowdown") {
        e.preventDefault();
        const cuts = [...new Set(tlRef.current.tracks.flatMap((x) => x.clips.flatMap((c) => [c.start, end(c)])))].sort((a, b) => a - b);
        const at = now();
        const nx = k === "arrowdown" ? cuts.find((c) => c > at + 1e-3) : [...cuts].reverse().find((c) => c < at - 1e-3);
        if (nx != null) seek(nx);
      }
      else if (k === "home") seek(0);
      else if (k === "end") seek(total);
      else if (k === "escape") { setSel([]); setMenu(null); }
  };

  // ---------------- preview ----------------
  const stageBox = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 600, h: 400 });
  useEffect(() => {
    const el = stageBox.current; if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el);
    setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  // full screen = the whole player area (not the picture itself), so the picture keeps its shape (e.g. 9:16)
  const [isFull, setIsFull] = useState(false);
  useEffect(() => {
    const on = () => setIsFull(!!stageBox.current && document.fullscreenElement === stageBox.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void stageBox.current?.requestFullscreen?.();
  };
  const fitW = Math.max(50, Math.min(box.w - 32, ((box.h - (isFull ? 88 : 32)) * W) / H));
  const k = fitW / W;
  const onPickStage = (id: string | null, e: React.PointerEvent) => {
    if (!id) { setSel([]); return; }
    const f = findClip(tlRef.current, id);
    if (!f) return;
    pick(id);
    if (f.track.locked) return;
    e.preventDefault();
    const c = f.clip, tau = now() - c.start;
    const kx = !!c.kf?.x?.length, ky = !!c.kf?.y?.length;
    const bx = kx ? kfAt(c.kf!.x!, tau) : c.tf?.x ?? 0, by = ky ? kfAt(c.kf!.y!, tau) : c.tf?.y ?? 0;
    remember(); lastKey.current = null;
    const sx = e.clientX, sy = e.clientY;
    const mv = (ev: PointerEvent) => {
      let nx = Math.round(bx + (ev.clientX - sx) / k), ny = Math.round(by + (ev.clientY - sy) / k);
      if (Math.abs(nx) < 14) nx = 0;
      if (Math.abs(ny) < 14) ny = 0;
      setTl(mapClip(tlRef.current, id, (x) => withKf(withKf({ ...x, tf: { ...(x.tf ?? {}), ...(kx ? {} : { x: nx }), ...(ky ? {} : { y: ny }) } }, "x", tau, nx, kx), "y", tau, ny, ky)));
    };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };
  const onHandle = (kind: "scale" | "rotate", e: React.PointerEvent) => {
    if (!selF || selF.track.locked) return;
    e.preventDefault();
    const id = selF.clip.id, c = selF.clip, tau = now() - c.start;
    const el = stage.current?.querySelector<HTMLElement>(`[data-clip="${id}"]`);
    const r = el?.getBoundingClientRect();
    if (!r) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const d0 = Math.hypot(e.clientX - cx, e.clientY - cy), a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
    const ks = !!c.kf?.scale?.length, kr = !!c.kf?.rotate?.length;
    const s0 = ks ? kfAt(c.kf!.scale!, tau) : c.tf?.scale ?? 1, r0 = kr ? kfAt(c.kf!.rotate!, tau) : c.tf?.rotate ?? 0;
    remember(); lastKey.current = null;
    const mv = (ev: PointerEvent) => {
      if (kind === "scale") {
        const s = r3(Math.max(0.02, s0 * Math.hypot(ev.clientX - cx, ev.clientY - cy) / Math.max(4, d0)));
        setTl(mapClip(tlRef.current, id, (x) => withKf(ks ? x : { ...x, tf: { ...(x.tf ?? {}), scale: s } }, "scale", tau, s, ks)));
      } else {
        let rot = r0 + ((Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180) / Math.PI;
        for (const m of [-180, -90, 0, 90, 180]) if (Math.abs(rot - m) < 3) rot = m;
        rot = Math.round(rot * 10) / 10;
        setTl(mapClip(tlRef.current, id, (x) => withKf(kr ? x : { ...x, tf: { ...(x.tf ?? {}), rotate: rot } }, "rotate", tau, rot, kr)));
      }
    };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  // ---------------- layout: timeline height ----------------
  const [tlH, setTlHRaw] = useState(330);
  useEffect(() => { try { const v = Number(localStorage.getItem("studio:tlH")); if (v > 0) setTlHRaw(v); } catch { /* */ } }, []);
  const setTlH = (h: number) => { setTlHRaw(h); try { localStorage.setItem("studio:tlH", String(Math.round(h))); } catch { /* */ } };

  // ---------------- misc ----------------
  const steps = data.progress?.steps ?? [];
  const curStep = steps.find((x) => x.id === leftStep) ?? steps.find((x) => x.state === "needs_you") ?? steps.find((x) => x.state === "working") ?? [...steps].reverse().find((x) => x.state === "done");
  const final = data.final;
  const exporting = final?.state === "queued" || final?.state === "rendering";   // Export or Claude's final render: one at a time
  const finalWhat = final?.kind === "final" ? "Final render" : "Export";
  const checkProblems = final?.check?.ok === false ? (final.check.problems ?? []) : [];
  const finalNote = [final?.note, final?.cut, final?.tracks_error,
    checkProblems.length ? `The finished file was checked and has ${checkProblems.length === 1 ? "a problem" : `${checkProblems.length} problems`}:\n` + checkProblems.map((p) => `• ${p}`).join("\n") : null,
  ].filter(Boolean).join("\n") || null;
  const doneLabel = finalWhat === "Export" ? "Exported" : "Final render done";
  const status = note ?? busy ?? (saveState === "saving" ? "Saving…" : saveState === "error" ? "Not saved" : offline ? "Reconnecting to the app…" : savedAt ? "Saved" : "");
  const statusBad = !note && !busy && (saveState === "error" || offline);
  useEffect(() => { if (!note) return; const id = setTimeout(() => setNote(null), 5000); return () => clearTimeout(id); }, [note]);
  const empty = !tl.tracks.some((x) => x.clips.length);
  // Claude's video is on the timeline but has no picture yet: say why instead of a black player
  const pictureNote = (() => {
    if (data.preview || data.full_render || !tl.tracks.some((t) => t.clips.some((c) => c.src === RENDER))) return null;
    const sc = data.scenes ?? [];
    const ready = sc.filter((s) => s.clip).length;
    const failed = sc.find((s) => s.render?.state === "failed");
    if (sc.some((s) => s.render?.state === "queued" || s.render?.state === "rendering")) return `Rendering the scenes… ${ready} of ${sc.length} ready`;
    if (failed) return `Scene ${failed.id} could not be rendered. Open Renders (top right) to see why.`;
    return "The scenes are built but not rendered yet. Claude renders them right after saving.";
  })();
  const rulerStep = [0.5, 1, 2, 5, 10, 15, 30, 60].find((s) => s * pps >= 90) ?? 120;
  /** Export: save the newest edit first, then queue the render; say so if either step fails. */
  const doExport = async (o: ExportOptions) => {
    setExportOpen(false);
    setNote("Saving before export…");
    if (!(await flushAll())) { setNote("Export not started: your latest changes could not be saved. Check that the app is running."); return; }
    startFinal.mutate(o, {
      onSuccess: () => setNote("Export started -- you can keep editing."),
      onError: (e) => setNote(`Export could not start: ${e instanceof Error ? e.message : "unknown error"}`),
    });
  };
  const trackLabel = (tr: Track) => {
    if (tr.main) return "Main";
    if (tr.name) return tr.name;
    const same = tl.tracks.filter((x) => x.kind === tr.kind && !x.main);
    const n = same.findIndex((x) => x.id === tr.id) + 1;
    if (tr.kind === "audio") return `Audio ${n}`;
    const kinds = new Set(tr.clips.map((c) => c.media));
    if (kinds.size === 1 && kinds.has("text")) return `Text ${n}`;
    if ([...kinds].every((m) => LAYER_FX.includes(m))) return `Effects ${n}`;
    if (kinds.size === 1 && kinds.has("sticker")) return `Sticker ${n}`;
    return `Video ${n}`;
  };
  const trackIcon = (tr: Track) => {
    if (tr.kind === "audio") return Mic;
    if (tr.main) return Video;
    const kinds = new Set(tr.clips.map((c) => c.media));
    if (kinds.size === 1 && kinds.has("text")) return Type;
    if (kinds.size === 1 && kinds.has("sticker")) return Sticker;
    if ([...kinds].every((m) => LAYER_FX.includes(m))) return Sparkles;
    return ImageIcon;
  };
  const menuClip = menu ? findClip(tl, menu.id) : null;
  const fontCss = useMemo(() => fontFaceCss(studioFileUrl), []);
  // stable handlers for the (memoized) clip boxes: they always run the newest code
  const live = useRef({ startMove, startTrim, openMenu });
  live.current = { startMove, startTrim, openMenu };
  const onClipDown = useCallback((id: string, e: React.PointerEvent) => {
    const f = findClip(tlRef.current, id); if (f) live.current.startMove(f.track, f.clip, e);
  }, []);
  const onClipTrim = useCallback((id: string, side: "l" | "r", e: React.PointerEvent) => {
    const f = findClip(tlRef.current, id); if (f) live.current.startTrim(f.track, f.clip, side, e);
  }, []);
  const onClipMenu = useCallback((id: string, e: React.MouseEvent) => {
    const f = findClip(tlRef.current, id); if (f) live.current.openMenu(f.clip, e); else e.preventDefault();
  }, []);

  return (
    <div className="capcut flex h-screen flex-col overflow-hidden bg-bg text-text">
      <style>{fontCss}</style>
      {/* top bar */}
      <div className="relative flex h-10 shrink-0 items-center justify-between border-b border-border bg-bg-elevated px-2">
        <div className="flex min-w-0 items-center gap-1">
          <button onClick={() => router.push(backUrl())} className="flex h-7 w-7 items-center justify-center rounded-[5px] text-text-muted hover:bg-white/10 hover:text-text" title="Back to videos"><ArrowLeft className="h-4 w-4" /></button>
          <span className="ml-1 text-[13.5px] font-semibold tracking-tight text-text">Studio</span>
        </div>
        <p className="pointer-events-none absolute left-1/2 max-w-[40vw] -translate-x-1/2 truncate text-[13.5px] text-text-muted">{data.title}</p>
        <div className="flex items-center gap-2">
          {status && <span title={status} className={cn("max-w-[30vw] truncate text-[12px]", statusBad ? "text-danger" : note ? "text-accent" : "text-text-faint")}>{status}</span>}
          <ProjectStatus stage={data.project?.stage ?? null} looks={data.project?.looks} note={data.project?.stage_note} approvals={data.project?.approvals ?? null} history={data.render_history ?? []} />
          {data.audio_refreshing && <span className="flex items-center gap-1 text-[12px] text-text-muted" title="The voice, music or sound files changed. The app is copying the new ones into the Studio.">
            <Loader2 className="h-3 w-3 animate-spin" /> Updating audio…</span>}
          {final?.state === "done" && !exporting && (finalNote
            ? <button onClick={() => setErrOpen((o) => !o)} className="text-[12px] text-warning underline-offset-2 hover:underline" title="Show the notes">
                {doneLabel}{checkProblems.length ? ` — ${checkProblems.length} problem${checkProblems.length === 1 ? "" : "s"}` : ", with notes"}</button>
            : <span className="text-[12px] text-success" title={final.check?.ok ? `The finished file was checked: length, sound, size, frame rate, no black start or end. ${final.file ?? ""}` : final.file ?? ""}>
                {doneLabel}{final.check?.ok ? " — checked ✓" : " ✓"}</span>)}
          {final?.state === "failed" && !exporting && (
            <button onClick={() => setErrOpen((o) => !o)} className="max-w-[20vw] truncate text-[12px] text-danger underline-offset-2 hover:underline"
              title="Show why">{finalWhat} failed — why?</button>
          )}
          {exporting && (
            <span className="flex items-center gap-2 text-[12px] text-accent">
              {final?.step ?? (final?.state === "queued" ? `${finalWhat} waiting…` : finalWhat === "Export" ? "Exporting…" : "Final render…")}
              {final?.progress != null && (
                <span className="h-1 w-20 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full bg-accent transition-[width] duration-700" style={{ width: `${Math.round(final.progress * 100)}%` }} />
                </span>
              )}
            </span>
          )}
          <button onClick={() => setKeysOpen(true)} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts"
            className="flex h-7 w-7 items-center justify-center rounded-[5px] text-text-muted hover:bg-white/10 hover:text-text"><Keyboard className="h-4 w-4" /></button>
          <button onClick={() => setExportOpen(true)} disabled={exporting || empty}
            className="flex items-center gap-1.5 rounded-[5px] bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-black hover:brightness-110 disabled:opacity-40">
            <Download className="h-3.5 w-3.5" /> Export
          </button>
        </div>
      </div>
      {errOpen && !exporting && (final?.state === "failed" || (final?.state === "done" && finalNote)) && (
        <div className={cn("flex shrink-0 items-start gap-3 border-b px-4 py-2.5",
          final.state === "failed" ? "border-danger/40 bg-danger-soft text-danger" : "border-border bg-bg-subtle text-warning")}>
          <pre className="max-h-40 flex-1 overflow-auto whitespace-pre-wrap font-sans text-[12.5px]">
            {final.state === "failed"
              ? final.error || `The ${finalWhat.toLowerCase()} failed without a reason. Ask Claude to look at edit/full_render.json.`
              : finalNote}
          </pre>
          <button onClick={() => setErrOpen(false)} className="rounded p-1 hover:bg-white/10" aria-label="Hide"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}
      {keysOpen && <ShortcutsDialog onClose={() => setKeysOpen(false)} />}

      {/* panels */}
      <div className="flex min-h-0 flex-1 gap-px bg-black">
        <LeftPanel imports={data.imports ?? []} claudeFiles={data.claude_files} urlOf={urlOf} importing={doImport.isPending} onImportFiles={(fs) => void importFiles(fs)}
          onAdd={(it) => void addAtPlayhead(it)} onCaptions={addCaptions} hasScript={!!data.map?.tracks?.voice?.length}
          steps={steps} stepPick={curStep?.id ?? null} onPickStep={setLeftStep} startTab={empty && steps.length ? "progress" : "media"} />

        <div className="flex min-w-0 flex-1 flex-col bg-bg-elevated">
          <div className="flex h-8 shrink-0 items-center justify-between border-b border-border px-3">
            <span className="text-[13px] text-text-muted">Player</span>
            {data.base?.file && !data.base.note && (
              <span className="truncate pl-3 text-[12px] text-text-faint" title={`This video has no scenes, so the Studio plays its finished file: ${data.base.file}`}>
                Playing the finished file {data.base.file.split("/").pop()}
              </span>
            )}
          </div>
          <div ref={stageBox} className="relative flex min-h-0 flex-1 items-center justify-center bg-[#101010]">
            {empty && steps.length > 0 && curStep ? (
              <div className="h-full w-full overflow-y-auto p-4"><StepDetail step={curStep} big /></div>
            ) : empty && steps.length > 0 ? (
              <div className="flex max-w-[340px] flex-col items-center gap-2 p-6 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-accent" />
                <p className="text-[15px] font-medium text-text">Claude is setting up this video</p>
                <p className="text-[13px] text-text-muted">Each step (facts, script, voice, scenes…) shows here the moment it is ready. The video itself appears on the timeline as soon as the first scenes are saved.</p>
              </div>
            ) : (
              <div ref={stage} className="relative overflow-hidden bg-black shadow-[0_0_0_1px_rgba(255,255,255,0.06)]" style={{ width: fitW, height: (fitW * H) / W }}>
                <LiveStage clock={clock} tl={tl} k={k} urlOf={urlOf} refFor={refFor} selected={sel} onPick={onPickStage} onHandle={onHandle} />
                {empty && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-[13px] text-white/50">
                    {data.base?.note && <span className="max-w-[300px] text-white/70">{data.base.note}</span>}
                    <Plus className="h-6 w-6" />Import media on the left, then drag it onto the timeline.
                  </div>
                )}
                {!empty && pictureNote && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-[13px] text-white/70">
                    {pictureNote.startsWith("Rendering") && <Loader2 className="h-5 w-5 animate-spin" />}{pictureNote}
                  </div>
                )}
              </div>
            )}
            {isFull && (
              <>
                <button onClick={toggleFull} title="Exit full screen (Esc)"
                  className="absolute right-4 top-4 z-50 flex items-center gap-1.5 rounded-[6px] bg-white/10 px-3 py-1.5 text-[13px] text-white hover:bg-white/20">
                  <Minimize className="h-4 w-4" /> Exit full screen
                </button>
                <div className="absolute bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-[8px] bg-black/60 px-4 py-2">
                  <button onClick={() => player.current?.toggle()} className="flex h-8 w-8 items-center justify-center text-white hover:text-accent" title="Play / pause (Space)">
                    {playing ? <Pause className="h-[18px] w-[18px]" fill="currentColor" /> : <Play className="h-[18px] w-[18px]" fill="currentColor" />}
                  </button>
                  <span className="font-mono text-[12.5px] tabular-nums text-white/80"><ClockText clock={clock} fps={FPS} /> / {fmtTC(total, FPS)}</span>
                </div>
              </>
            )}
          </div>
          <div className="relative flex h-10 shrink-0 items-center justify-between border-t border-border px-3">
            <span className="font-mono text-[12.5px] tabular-nums"><span className="text-accent"><ClockText clock={clock} fps={FPS} /></span><span className="text-text-faint"> / {fmtTC(total, FPS)}</span></span>
            <button onClick={() => player.current?.toggle()} className="absolute left-1/2 flex h-8 w-8 -translate-x-1/2 items-center justify-center text-text hover:text-accent" title="Play / pause (Space)">
              {playing ? <Pause className="h-[18px] w-[18px]" fill="currentColor" /> : <Play className="h-[18px] w-[18px]" fill="currentColor" />}
            </button>
            <div className="relative flex items-center gap-2">
              <button onClick={() => setRatioOpen((o) => !o)} className="flex items-center gap-1 rounded-[4px] bg-white/[0.06] px-2 py-1 text-[12px] text-text-muted hover:text-text">
                Ratio <ChevronDown className="h-3 w-3" />
              </button>
              {ratioOpen && (
                <div className="absolute bottom-9 right-6 z-50 w-36 rounded-[6px] border border-border bg-[#2a2a2a] p-1 shadow-xl">
                  {([["9:16", 1080, 1920], ["16:9", 1920, 1080], ["1:1", 1080, 1080], ["4:5", 1080, 1350], ["3:4", 1080, 1440], ["4:3", 1440, 1080], ["21:9", 2520, 1080]] as const).map(([l, w, h]) => (
                    <button key={l} onClick={() => { editTl((x) => ({ ...x, width: w, height: h })); setRatioOpen(false); }}
                      className={cn("block w-full rounded-[4px] px-2 py-1.5 text-left text-[12.5px] hover:bg-white/10", W === w && H === h ? "text-accent" : "text-text")}>{l}</button>
                  ))}
                </div>
              )}
              <button onClick={toggleFull} className="text-text-muted hover:text-text" title={isFull ? "Exit full screen (Esc)" : "Full screen"}>{isFull ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}</button>
            </div>
          </div>
        </div>

        <LiveInspector clock={clock} playing={playing} clip={selF?.clip ?? null} track={selF?.track ?? null} tl={tl} edit={editSel} setTl={editTl} title={data.title}
          ops={ops} nextAdj={!!(selF && nextAdjacent(selF.track, selF.clip))} exportState={final ?? null} />
      </div>

      {/* timeline */}
      <div className="relative flex shrink-0 select-none flex-col border-t border-black bg-bg-elevated" style={{ height: tlH }}>
        <div title="Drag to resize" className="absolute -top-1 left-0 right-0 z-40 h-2 cursor-row-resize hover:bg-accent/40"
          onPointerDown={(e) => {
            e.preventDefault();
            const y0 = e.clientY, h0 = tlH;
            const mv = (ev: PointerEvent) => setTlH(clamp(h0 - (ev.clientY - y0), 180, window.innerHeight - 260));
            const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); };
            window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
          }} />
        <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-2">
          <div className="flex items-center gap-0.5">
            <Tool icon={mode === "split" ? Scissors : MousePointer2} title={mode === "split" ? "Split mode (B): click a clip to cut it -- A = select" : "Select mode (A) -- B = split mode"} onClick={() => setMode((m) => (m === "split" ? "select" : "split"))} active={mode === "split"} />
            <Sep />
            <Tool icon={Undo2} title="Undo (Cmd+Z)" onClick={doUndo} disabled={!undoStack.current.length} />
            <Tool icon={Redo2} title="Redo (Cmd+Shift+Z)" onClick={doRedo} disabled={!redoStack.current.length} />
            <Sep />
            <Tool icon={Scissors} title="Split (Cmd+B) -- all tracks: Cmd+Shift+B" onClick={actSplit} />
            <Tool icon={ArrowLeftToLine} title="Delete left (Q)" onClick={() => actTrim("left")} />
            <Tool icon={ArrowRightToLine} title="Delete right (W)" onClick={() => actTrim("right")} />
            <Tool icon={Trash2} title="Delete (Delete)" onClick={actDelete} disabled={!sel.length} />
            <Sep />
            <Tool icon={Snowflake} title="Freeze frame" onClick={() => void actFreeze()} />
            <Tool icon={Rewind} title="Reverse" onClick={() => { if (selF?.clip.media === "video") void ops.reverse(selF.clip); }} disabled={selF?.clip.media !== "video"} />
            <Tool icon={FlipHorizontal2} title="Mirror" onClick={() => actTf("flip")} disabled={!selF || selF.clip.media === "audio"} />
            <Tool icon={RotateCw} title="Rotate 90°" onClick={() => actTf("rot")} disabled={!selF || selF.clip.media === "audio"} />
            <Tool icon={Copy} title="Duplicate (Cmd+D)" onClick={actDuplicate} disabled={!selF} />
            <Tool icon={Flag} title="Marker (M)" onClick={toggleMarker} />
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => void toggleRecord()} title={rec ? "Stop recording" : "Record voiceover (plays the video while you speak)"}
              className={cn("flex h-7 items-center gap-1 rounded-[5px] px-1.5 text-[12px]", rec ? "bg-danger/20 text-danger" : "text-text-muted hover:bg-white/10 hover:text-text")}>
              <Mic className={cn("h-4 w-4", rec && "animate-pulse")} />{rec ? "Stop" : ""}
            </button>
            <Sep />
            <Tool icon={Magnet} title="Main track magnet (P)" onClick={() => editTl((x) => ({ ...x, magnet: x.magnet === false }))} active={tl.magnet !== false} />
            <Tool icon={SnapIcon} title="Auto snapping (N)" onClick={() => setSnap((s) => !s)} active={snap} />
            <Sep />
            <button onClick={() => zoomTo(zoom / 1.4)} className="px-1 text-text-muted hover:text-text" title="Zoom out (Cmd -)">−</button>
            <input type="range" min={0} max={1} step={0.001} value={Math.log(zoom) / Math.log(80)} onChange={(e) => zoomTo(Math.pow(80, Number(e.target.value)))} className="cc-range w-24" />
            <button onClick={() => zoomTo(zoom * 1.4)} className="px-1 text-text-muted hover:text-text" title="Zoom in (Cmd +)">+</button>
            <button onClick={() => zoomTo(1)} className="rounded-[4px] px-1.5 py-0.5 text-[12px] text-text-muted hover:bg-white/10 hover:text-text" title="Fit (Shift+Z)">Fit</button>
          </div>
        </div>

        <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto" onDragOver={onDragOver} onDragLeave={() => setDropHint(null)} onDrop={(e) => void onDrop(e)}>
          <div className="relative" style={{ width: HEAD_W + lanesW + 16, minHeight: "100%" }}>
            <div className="sticky top-0 z-20 flex" style={{ height: RULER_H }}>
              <div className="sticky left-0 z-30 shrink-0 border-b border-r border-border bg-bg-elevated" style={{ width: HEAD_W }} />
              <div ref={origin} className="relative cursor-pointer border-b border-border bg-bg-elevated" style={{ width: lanesW }} onPointerDown={startSeek}>
                {Array.from({ length: Math.floor(viewLen / rulerStep) + 1 }, (_, i) => i * rulerStep).map((s) => (
                  <div key={s} className="absolute bottom-0 h-full" style={{ left: s * pps }}>
                    <div className="absolute bottom-0 h-2 border-l border-text-faint/60" />
                    <span className="absolute left-1 top-1 font-mono text-[11px] text-text-faint">{fmtTC(s, FPS).slice(3, 8)}</span>
                    {[1, 2, 3, 4].map((q) => <div key={q} className="absolute bottom-0 h-1 border-l border-text-faint/30" style={{ left: (q * rulerStep * pps) / 5 }} />)}
                  </div>
                ))}
                {(tl.markers ?? []).map((m) => (
                  <div key={m} className="pointer-events-none absolute top-0 h-full" style={{ left: m * pps }}>
                    <Flag className="absolute -left-[2px] top-1 h-3 w-3 text-accent" fill="currentColor" />
                  </div>
                ))}
              </div>
            </div>

            {(ghost?.target === "new-top" || dropHint?.row === "new-top") && <div className="h-0.5 bg-accent" style={{ marginLeft: HEAD_W }} />}

            <div className="flex flex-col gap-1.5 py-2">
              {tl.tracks.map((tr) => {
                const Icon = trackIcon(tr);
                return (
                  <div key={tr.id} className="flex" style={{ height: rowH(tr) }}>
                    <div className="sticky left-0 z-10 flex shrink-0 items-center gap-1.5 border-r border-border bg-bg-elevated px-2" style={{ width: HEAD_W }}>
                      <Icon className="h-3.5 w-3.5 shrink-0 text-text-faint" />
                      <span className="min-w-0 flex-1 truncate text-[12px] text-text-muted">{trackLabel(tr)}</span>
                      <HeadBtn on={!!tr.locked} title={tr.locked ? "Unlock" : "Lock"} onClick={() => toggleTrack(tr.id, "locked")} icon={tr.locked ? Lock : Unlock} />
                      {tr.kind === "video" && <HeadBtn on={!!tr.hidden} title={tr.hidden ? "Show" : "Hide"} onClick={() => toggleTrack(tr.id, "hidden")} icon={tr.hidden ? EyeOff : Eye} />}
                      {(tr.kind === "audio" || tr.clips.some((c) => c.media === "video")) && <HeadBtn on={!!tr.mute} title={tr.mute ? "Unmute" : "Mute"} onClick={() => toggleTrack(tr.id, "mute")} icon={tr.mute ? VolumeX : Volume2} />}
                    </div>
                    <div ref={(el) => { if (el) rows.current.set(tr.id, el); else rows.current.delete(tr.id); }}
                      className={cn("relative", tr.main ? "bg-white/[0.035]" : "bg-white/[0.015]", dropHint?.row === tr.id && "ring-1 ring-inset ring-accent", tr.locked && "opacity-60", mode === "split" && "cursor-crosshair")}
                      style={{ width: lanesW }} onPointerDown={startLane}>
                      {tr.main && !tr.clips.length && (
                        <div className="pointer-events-none absolute inset-y-1 left-1 flex items-center gap-2 rounded-[4px] border border-dashed border-white/20 px-3 text-[12px] text-text-faint">
                          <Plus className="h-3.5 w-3.5" /> Drag material here and start to create
                        </div>
                      )}
                      {tr.clips.map((c) => (
                        <ClipBox key={c.id} c={c} h={rowH(tr) - 4} locked={!!tr.locked} pps={pps} view={view} selected={sel.includes(c.id)} dimmed={ghost?.id === c.id}
                          urlOf={urlOf} scenes={data.scenes} frames={data.frames} fps={FPS} split={mode === "split"}
                          onDown={onClipDown} onTrim={onClipTrim} onMenu={onClipMenu} />
                      ))}
                      {tr.clips.filter((c) => c.trans && nextAdjacent(tr, c)).map((c) => (
                        <button key={`tr-${c.id}`} title={`Transition: ${c.trans!.type} (${c.trans!.dur}s) -- click to edit`} onPointerDown={(e) => { e.stopPropagation(); pick(c.id); }}
                          className="absolute top-1/2 z-20 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[4px] border border-white/70 bg-black/80 text-white"
                          style={{ left: end(c) * pps }}><Wand2 className="h-3 w-3" /></button>
                      ))}
                      {ghost && ghost.target === tr.id && (
                        <div className="pointer-events-none absolute top-0.5 z-20 rounded-[5px] border-2 border-dashed border-white/80 bg-white/10" style={{ left: ghost.start * pps, width: ghost.dur * pps, height: rowH(tr) - 4 }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {(ghost?.target === "new-bottom" || dropHint?.row === "new-bottom") && <div className="h-0.5 bg-accent" style={{ marginLeft: HEAD_W }} />}

            <Playhead clock={clock} pps={pps} view={view} />
          </div>
          {band && <div className="pointer-events-none fixed z-50 border border-accent bg-accent/10" style={{ left: Math.min(band.x0, band.x1), top: Math.min(band.y0, band.y1), width: Math.abs(band.x1 - band.x0), height: Math.abs(band.y1 - band.y0) }} />}
        </div>
      </div>

      {menu && menuClip && (
        <div className="fixed z-[60] w-48 rounded-[6px] border border-border bg-[#2a2a2a] py-1 text-[13px] shadow-2xl" style={{ left: menu.x, top: Math.max(8, Math.min(menu.y, (typeof window !== "undefined" ? window.innerHeight : 900) - 360)) }} onPointerDown={(e) => e.stopPropagation()}>
          {([
            ["Copy", "⌘C", actCopy, true], ["Paste", "⌘V", actPaste, clipboard.current.length > 0], ["Duplicate", "⌘D", actDuplicate, true],
            ["Split", "⌘B", actSplit, true], ["Delete left", "Q", () => actTrim("left"), true], ["Delete right", "W", () => actTrim("right"), true],
            ["Delete", "⌫", actDelete, true],
            ["-", "", () => {}, true],
            ["Freeze frame", "", () => void actFreeze(), menuClip.clip.media === "video"],
            ["Reverse", "", () => void ops.reverse(menuClip.clip), menuClip.clip.media === "video"],
            ["Extract audio", "", () => void ops.extractAudio(menuClip.clip), menuClip.clip.media === "video"],
            [menuClip.clip.mute ? "Unmute clip" : "Mute clip", "", () => editClip(menuClip.clip.id, (c) => ({ ...c, mute: !c.mute })), menuClip.clip.media === "video" || menuClip.clip.media === "audio"],
            ["Remove transition", "", () => editClip(menuClip.clip.id, (c) => ({ ...c, trans: undefined })), !!menuClip.clip.trans],
          ] as [string, string, () => void, boolean][]).filter((x) => x[3]).map(([l, kb, f], i) => (
            l === "-" ? <div key={`sep${i}`} className="my-1 h-px bg-border" /> : (
              <button key={l} onClick={() => { setMenu(null); f(); }} className="flex w-full items-center justify-between px-3 py-1.5 text-left text-text hover:bg-accent/20">
                {l}<span className="text-[12px] text-text-faint">{kb}</span>
              </button>
            )
          ))}
        </div>
      )}

      {exportOpen && <ExportDialog title={data.title} W={W} H={H} fps={FPS} onClose={() => setExportOpen(false)}
        onExport={(o) => void doExport(o)} />}
    </div>
  );
}

/** keyframe value at clip-local time tau (linear). */
function kfAt(pts: { t: number; v: number }[], tau: number) {
  const p = [...pts].sort((a, b) => a.t - b.t);
  if (tau <= p[0].t) return p[0].v;
  for (let i = 1; i < p.length; i++) if (tau <= p[i].t) { const a = p[i - 1], b = p[i]; return a.v + (b.v - a.v) * ((tau - a.t) / Math.max(1e-6, b.t - a.t)); }
  return p[p.length - 1].v;
}
/** when a property has keyframes, a change writes a keyframe at the playhead instead of the plain value. */
function withKf(c: Clip, p: "x" | "y" | "scale" | "rotate", tau: number, v: number, on: boolean): Clip {
  if (!on) return c;
  const list = [...(c.kf?.[p] ?? [])];
  const i = list.findIndex((k) => Math.abs(k.t - tau) < 0.02);
  if (i >= 0) list[i] = { t: list[i].t, v }; else list.push({ t: r3(tau), v });
  return { ...c, kf: { ...(c.kf ?? {}), [p]: list.sort((a, b) => a.t - b.t) } };
}

function ExportDialog({ title, W, H, fps, onClose, onExport }: { title: string; W: number; H: number; fps: number; onClose: () => void; onExport: (o: ExportOptions) => void }) {
  const short = Math.min(W, H);
  const [res, setRes] = useState(short >= 1080 ? 1080 : 720);
  const [rate, setRate] = useState(fps);
  const [q, setQ] = useState<"recommended" | "high">("recommended");
  const heightFor = (r: number) => Math.round(((H / short) * r) / 2) * 2;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60" onPointerDown={onClose}>
      <div className="w-[420px] rounded-[10px] border border-border bg-[#232323] p-5 shadow-2xl" onPointerDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><p className="text-[14px] font-semibold text-text">Export</p><button onClick={onClose} className="text-text-faint hover:text-text"><X className="h-4 w-4" /></button></div>
        <div className="flex flex-col gap-3 text-[13px]">
          <div className="grid grid-cols-[100px_1fr] items-center gap-2"><span className="text-text-muted">Name</span><span className="truncate text-text">{title}</span></div>
          <div className="grid grid-cols-[100px_1fr] items-center gap-2"><span className="text-text-muted">Resolution</span>
            <select value={res} onChange={(e) => setRes(Number(e.target.value))} className="rounded-[4px] bg-white/[0.07] px-2 py-1.5 text-text outline-none">
              {[480, 720, 1080, 1440, 2160].map((r) => <option key={r} value={r} className="bg-[#222]">{r === 1440 ? "2K" : r === 2160 ? "4K" : `${r}p`}</option>)}
            </select></div>
          <div className="grid grid-cols-[100px_1fr] items-center gap-2"><span className="text-text-muted">Frame rate</span>
            <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded-[4px] bg-white/[0.07] px-2 py-1.5 text-text outline-none">
              {[24, 25, 30, 50, 60].map((r) => <option key={r} value={r} className="bg-[#222]">{r} fps</option>)}
            </select></div>
          <div className="grid grid-cols-[100px_1fr] items-center gap-2"><span className="text-text-muted">Quality</span>
            <select value={q} onChange={(e) => setQ(e.target.value as "recommended" | "high")} className="rounded-[4px] bg-white/[0.07] px-2 py-1.5 text-text outline-none">
              <option value="recommended" className="bg-[#222]">Recommended</option><option value="high" className="bg-[#222]">Higher</option>
            </select></div>
          <div className="grid grid-cols-[100px_1fr] items-center gap-2"><span className="text-text-muted">Format</span><span className="text-text">MP4 · H.264 · AAC</span></div>
          <p className="text-[12px] leading-snug text-text-faint">The finished file is saved in this video&apos;s folder as the next version, with an upload-ready copy (-14 LUFS).</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-[5px] bg-white/[0.07] px-4 py-1.5 text-[13px] text-text hover:bg-white/10">Cancel</button>
          <button onClick={() => onExport({ height: heightFor(res), fps: rate, quality: q })} className="rounded-[5px] bg-accent px-4 py-1.5 text-[13px] font-semibold text-black hover:brightness-110">Export</button>
        </div>
      </div>
    </div>
  );
}

function SnapIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" {...props}>
      <path d="M4 4v16M20 4v16M8 12h8" /><path d="M11 9l-3 3 3 3M13 9l3 3-3 3" />
    </svg>
  );
}
function Sep() { return <div className="mx-1 h-4 w-px bg-border" />; }
function Tool({ icon: Icon, title, onClick, disabled, active }: { icon: React.ElementType; title: string; onClick: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} title={title}
      className={cn("flex h-7 w-7 items-center justify-center rounded-[5px] hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent", active ? "text-accent" : "text-text-muted hover:text-text")}>
      <Icon className="h-4 w-4" />
    </button>
  );
}
function HeadBtn({ icon: Icon, title, onClick, on }: { icon: React.ElementType; title: string; onClick: () => void; on: boolean }) {
  return <button onClick={onClick} title={title} className={cn("rounded p-0.5 hover:bg-white/10", on ? "text-accent" : "text-text-faint hover:text-text")}><Icon className="h-3.5 w-3.5" /></button>;
}

/* ---- pieces that follow the playhead: only these re-render every frame while playing ---- */
function LiveStage({ clock, ...p }: Omit<React.ComponentProps<typeof Stage>, "t"> & { clock: Clock }) {
  const t = useClock(clock);
  return <Stage t={t} {...p} />;
}
function LiveInspector({ clock, playing, ...p }: Omit<React.ComponentProps<typeof Inspector>, "t"> & { clock: Clock; playing: boolean }) {
  // the inspector only needs the time for keyframe values: ~8 updates a second while playing is plenty
  const t = useClockThrottled(clock, playing ? 120 : 0);
  return <Inspector t={t} {...p} />;
}
function ClockText({ clock, fps }: { clock: Clock; fps: number }) {
  return <>{fmtTC(useClock(clock), fps)}</>;
}
function Playhead({ clock, pps, view }: { clock: Clock; pps: number; view: [number, number] }) {
  const x = useClock(clock) * pps;
  return (
    <div className={cn("pointer-events-none absolute bottom-0 top-0 z-30 w-px bg-white", (x < view[0] - 1 || x > view[1]) && "hidden")} style={{ left: HEAD_W + x }}>
      <div className="absolute -left-[6px] top-0 h-3.5 w-[13px] bg-white [clip-path:polygon(0_0,100%_0,100%_60%,50%_100%,0_60%)]" />
    </div>
  );
}

/** one clip on the timeline (CapCut look): film strip / picture / wave / label, trim handles, keyframes.
 * Memoized: handlers are stable and take the clip id, so only clips that actually changed re-render. */
const ClipBox = memo(function ClipBox({ c, h, locked, pps, view, selected, dimmed, urlOf, scenes, frames, fps, split, onDown, onTrim, onMenu }: {
  c: Clip; h: number; locked: boolean; pps: number; view: [number, number]; selected: boolean; dimmed: boolean;
  urlOf: (src: string) => string; scenes: EditState["scenes"]; frames: EditState["frames"]; fps: number; split: boolean;
  onDown: (id: string, e: React.PointerEvent) => void; onTrim: (id: string, side: "l" | "r", e: React.PointerEvent) => void; onMenu: (id: string, e: React.MouseEvent) => void;
}) {
  const x = c.start * pps, w = Math.max(4, c.dur * pps);
  const label = c.media === "text" ? (c.text?.text || "Text") : c.media === "sticker" ? `${c.sticker ?? ""} Sticker` : (c.name ?? c.src ?? "");
  const vx0 = Math.max(0, view[0] - x - 50), vx1 = Math.min(w, view[1] - x + 50);
  const kfTimes = selected ? [...new Set(Object.values(c.kf ?? {}).flatMap((p) => (p ?? []).map((k) => k.t)))] : [];
  return (
    <div onPointerDown={(e) => onDown(c.id, e)} onContextMenu={(e) => onMenu(c.id, e)}
      className={cn("absolute top-0.5 overflow-hidden rounded-[5px]", CLIP_COLOR[c.media], selected ? "z-10 ring-2 ring-white" : "ring-1 ring-black/50", dimmed && "opacity-40", c.mute && "opacity-60")}
      style={{ left: x, width: w, height: h, cursor: locked ? "not-allowed" : split ? "crosshair" : "grab" }}>
      {c.media === "video" && <Strip c={c} h={h} w={w} vx={[vx0, vx1]} pps={pps} urlOf={urlOf} frames={frames} />}
      {c.media === "image" && c.src && <div className="absolute inset-0 bg-repeat-x opacity-90" style={{ backgroundImage: `url(${urlOf(c.src)})`, backgroundSize: "auto 100%" }} />}
      {c.media === "audio" && c.src && <Wave c={c} url={urlOf(c.src)} h={h} vx={[vx0, vx1]} pps={pps} />}
      {c.src === RENDER && scenes.map((s) => {
        const sp = c.speed ?? 1, inn = c.in ?? 0;
        if (s.start_s < inn || s.start_s >= inn + c.dur * sp) return null;
        return <span key={s.id} className="pointer-events-none absolute bottom-0 border-l border-white/40 pl-0.5 font-mono text-[9.5px] text-white/70" style={{ left: ((s.start_s - inn) / sp) * pps }}>{sid(s.id)}</span>;
      })}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1 bg-gradient-to-b from-black/60 to-transparent px-1.5 pb-1 pt-0.5">
        {c.media === "text" && <Type className="h-3 w-3 shrink-0 text-white/80" />}
        {LAYER_FX.includes(c.media) && <Sparkles className="h-3 w-3 shrink-0 text-white/80" />}
        <span className="truncate text-[11px] text-white">{label}</span>
        <span className="shrink-0 font-mono text-[11px] text-white/60">{(c.speed ?? 1) !== 1 ? `${(c.speed ?? 1).toFixed(1)}x ` : ""}{fmtTC(c.dur, fps).slice(3)}</span>
        {c.fx?.includes("reverse") && <Rewind className="h-3 w-3 shrink-0 text-white/80" />}
        {c.mute && <VolumeX className="h-3 w-3 shrink-0 text-white/80" />}
      </div>
      {(c.fadeIn ?? 0) > 0 && <div className="pointer-events-none absolute left-0 top-0 h-full bg-gradient-to-r from-black/60 to-transparent" style={{ width: (c.fadeIn ?? 0) * pps }} />}
      {(c.fadeOut ?? 0) > 0 && <div className="pointer-events-none absolute right-0 top-0 h-full bg-gradient-to-l from-black/60 to-transparent" style={{ width: (c.fadeOut ?? 0) * pps }} />}
      {kfTimes.map((kt) => <Diamond key={kt} className="pointer-events-none absolute bottom-0.5 h-2.5 w-2.5 -translate-x-1/2 text-white" fill="currentColor" style={{ left: kt * pps }} />)}
      {!split && (
        <>
          <div onPointerDown={(e) => onTrim(c.id, "l", e)} className={cn("absolute inset-y-0 left-0 w-2 cursor-ew-resize", selected && "bg-white")}>{selected && <span className="absolute left-[3px] top-1/2 h-3 w-px -translate-y-1/2 bg-black/50" />}</div>
          <div onPointerDown={(e) => onTrim(c.id, "r", e)} className={cn("absolute inset-y-0 right-0 w-2 cursor-ew-resize", selected && "bg-white")}>{selected && <span className="absolute right-[3px] top-1/2 h-3 w-px -translate-y-1/2 bg-black/50" />}</div>
        </>
      )}
    </div>
  );
});

function Strip({ c, h, w, vx, pps, urlOf, frames }: { c: Clip; h: number; w: number; vx: [number, number]; pps: number; urlOf: (s: string) => string; frames: EditState["frames"] }) {
  const fr = c.src === RENDER ? frames : null;
  const thumbs = useThumbs(c.src && c.src !== RENDER ? urlOf(c.src) : null);
  const aspect = fr ? fr.w / fr.h : c.mw && c.mh ? c.mw / c.mh : 16 / 9;
  const tw = Math.max(16, Math.round(h * aspect));
  const tiles = [];
  for (let i = Math.floor(vx[0] / tw); i * tw < Math.min(w, vx[1]); i++) {
    const tl = c.start + ((i + 0.5) * tw) / pps;
    const s = srcTime(c, tl);
    if (fr) {
      const idx = Math.min(fr.count - 1, Math.max(0, Math.floor(s * fr.fps)));
      const col = idx % fr.cols, row = Math.floor(idx / fr.cols);
      tiles.push(<div key={i} className="absolute top-0" style={{ left: i * tw, width: tw, height: h, backgroundImage: `url(${folderFileUrl(fr.url)}?v=${fr.v})`, backgroundSize: `${fr.cols * tw}px ${fr.rows * h}px`, backgroundPosition: `-${col * tw}px -${row * h}px` }} />);
    } else if (thumbs?.urls.length) {
      const idx = Math.min(thumbs.urls.length - 1, Math.max(0, Math.floor(s / thumbs.step)));
      tiles.push(<img key={i} src={thumbs.urls[idx]} alt="" className="absolute top-0 object-cover" style={{ left: i * tw, width: tw, height: h }} draggable={false} />);
    }
  }
  return <div className="pointer-events-none absolute inset-0 opacity-95">{tiles}</div>;
}

function Wave({ c, url, h, vx, pps }: { c: Clip; url: string; h: number; vx: [number, number]; pps: number }) {
  const peaks = usePeaks(url);
  if (!peaks) return null;
  const fd = peaks.length / PEAKS_PER_S;
  const step = 2;
  const cols: string[] = [];
  const mid = h / 2 + 5;
  for (let px = Math.floor(vx[0] / step) * step; px < vx[1]; px += step) {
    const s = filePos(c, c.start + px / pps, fd);
    const i = Math.floor(s * PEAKS_PER_S);
    const v = i >= 0 && i < peaks.length ? peaks[i] : 0;
    const a = Math.max(0.5, v * (h / 2 - 9));
    cols.push(`M${px},${mid - a}V${mid + a}`);
  }
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      <path d={cols.join("")} stroke="#4fe3d6" strokeOpacity={0.85} strokeWidth={1.3} />
    </svg>
  );
}

function Page() {
  const p = useSearchParams().get("path");
  return p ? <Studio path={p} /> : <p className="p-6 text-sm text-text-muted">No video chosen.</p>;
}

export default function StudioPage() {
  return <Suspense fallback={<p className="p-6 text-sm text-text-muted">Loading…</p>}><Page /></Suspense>;
}
