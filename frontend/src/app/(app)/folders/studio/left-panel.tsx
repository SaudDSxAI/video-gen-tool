"use client";
/** CapCut-style left panel: Media / Audio / Text / Stickers / Effects / Transitions / Captions / Filters / Adjustment
 * (+ Progress = Claude's steps). Drag an item onto the timeline (lands where dropped) or press + (lands at the playhead). */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Captions, Film, Layers, ListChecks, Music, Pause, Play, Plus, Search, SlidersHorizontal, Smile, Sparkles, Type, Upload, Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { fileUrl } from "@/lib/api";
import { useSoundLibrary, type ClaudeFile, type ImportItem, type LibrarySound, type ProgressStep } from "@/hooks/use-edit";
import type { Media, TextStyle } from "./model";
import { EFFECTS, FILTERS, TRANSITIONS, cssColor, textCss } from "./look";
import { fmtShort, probeDuration, useThumbs } from "./media";
import { StepsRail } from "./progress";

export const DRAG_MIME = "application/x-studio-item";
export type DragItem =
  | { kind: "file"; src: string; media: Media; name: string }
  | { kind: "library"; file: string; name: string }
  | { kind: "text"; text: TextStyle; name?: string }
  | { kind: "sticker"; char: string }
  | { kind: "effect"; name: string; label: string }
  | { kind: "filter"; name: string }
  | { kind: "adjust" }
  | { kind: "transition"; type: string; label: string };

export const TEXT_TEMPLATES: { label: string; text: TextStyle }[] = [
  { label: "Default text", text: { text: "Default text", size: 72, color: "#ffffff" } },
  { label: "Title", text: { text: "TITLE", size: 120, color: "#ffffff", font: "Montserrat", weight: 900 } },
  { label: "Caption", text: { text: "Caption text", size: 70, color: "#ffffff", font: "Poppins", weight: 800, stroke: { color: "#000000", width: 5 } } },
  { label: "Subtitle", text: { text: "Subtitle", size: 58, color: "#ffffff", bg: "#000000@0.6", radius: 10 } },
  { label: "Highlight", text: { text: "Highlight", size: 80, color: "#111111", bg: "#ffd60a", font: "Poppins", weight: 800, radius: 12 } },
  { label: "Outline", text: { text: "OUTLINE", size: 110, color: "#00000000", font: "Montserrat", weight: 900, stroke: { color: "#ffffff", width: 3 } } },
  { label: "Neon", text: { text: "NEON", size: 110, color: "#ffffff", font: "Outfit", weight: 800, shadow: { color: "#00e5ff", blur: 30, x: 0, y: 0 } } },
  { label: "Shadow", text: { text: "Shadow", size: 96, color: "#ffffff", font: "Poppins", weight: 800, shadow: { color: "#000000@0.8", blur: 6, x: 6, y: 8 } } },
  { label: "Lower third", text: { text: "Name Surname\nTitle", size: 54, color: "#ffffff", bg: "#e8402a", align: "left", radius: 4, font: "IBM Plex Sans", weight: 700 } },
  { label: "Handwritten", text: { text: "handwritten", size: 110, color: "#ffffff", font: "Caveat", weight: 700 } },
  { label: "Code", text: { text: "const x = 42;", size: 60, color: "#7ee787", bg: "#0d1117@0.9", font: "JetBrains Mono", weight: 500, radius: 10 } },
  { label: "Condensed", text: { text: "BREAKING", size: 130, color: "#ffffff", font: "Barlow Condensed", weight: 700, bg: "#d00000", radius: 0 } },
];

const STICKERS: [string, string[]][] = [
  ["Popular", ["🔥", "❤️", "😂", "😍", "👍", "👏", "🎉", "✨", "💯", "⭐", "😎", "🤯", "😱", "🙌", "💡", "🚀", "✅", "❌", "⚡", "🎯"]],
  ["Faces", ["😀", "😃", "😄", "😁", "😆", "🤣", "🙂", "😉", "😊", "😇", "🥰", "🤩", "🤔", "🤨", "😐", "😏", "😴", "🥳", "😤", "😭", "😡", "🥶", "🤡", "👀"]],
  ["Hands", ["👆", "👇", "👈", "👉", "☝️", "✌️", "🤞", "🤙", "👌", "🤌", "✋", "👋", "🙏", "💪", "🫶", "👊"]],
  ["Arrows", ["⬆️", "⬇️", "⬅️", "➡️", "↗️", "↘️", "↙️", "↖️", "🔄", "🔁", "⤴️", "⤵️", "🔺", "🔻", "▶️", "⏩"]],
  ["Tech", ["💻", "🖥️", "📱", "⌨️", "🖱️", "🤖", "🧠", "🔌", "🔋", "💾", "📡", "🛰️", "⚙️", "🔧", "🧪", "📊", "📈", "🔍", "🔒", "🧩"]],
  ["Symbols", ["❗", "❓", "‼️", "⚠️", "🚫", "♻️", "💲", "💰", "🏆", "🥇", "📌", "📍", "🔔", "💬", "💭", "🗯️", "⏰", "⌛", "🎵", "🎶"]],
];

type Tab = "media" | "audio" | "text" | "stickers" | "effects" | "transitions" | "captions" | "filters" | "adjust" | "progress";

function DragTile({ item, onAdd, className, children, title }: { item: DragItem; onAdd: () => void; className?: string; children: React.ReactNode; title?: string }) {
  return (
    <div draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_MIME, JSON.stringify(item)); e.dataTransfer.effectAllowed = "copy"; }}
      onDoubleClick={onAdd} title={title ?? "Drag onto the timeline, or + to add at the playhead"}
      className={cn("group relative cursor-grab", className)}>
      {children}
      <button onClick={(e) => { e.stopPropagation(); onAdd(); }} title="Add at the playhead"
        className="absolute bottom-1 right-1 hidden h-5 w-5 items-center justify-center rounded-full bg-accent text-black group-hover:flex"><Plus className="h-3 w-3" /></button>
    </div>
  );
}

/** one sound in the Audio tab: preview button + name; drag it or press + to add it. (Top-level component: defined
 * inside LeftPanel it was a new component type on every render, so all rows were thrown away and rebuilt.) */
function SoundRow({ k, name, url, drag, sub, playing, listen, onAdd }: {
  k: string; name: string; url: string; drag: DragItem; sub?: string;
  playing: string | null; listen: (key: string, url: string) => void; onAdd: (item: DragItem) => void;
}) {
  return (
    <DragTile item={drag} onAdd={() => onAdd(drag)} className="flex items-center gap-2 rounded-[6px] px-1.5 py-1.5 hover:bg-white/5" title={name}>
      <button onClick={() => listen(k, url)} title={playing === k ? "Pause preview" : "Play preview"} aria-label={playing === k ? "Pause preview" : "Play preview"}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-white/5 text-text-muted hover:text-text">
        {playing === k ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <div className="min-w-0 flex-1 pr-6">
        <p className="truncate text-[13px] text-text">{name}</p>
        {sub && <p className="truncate text-[11px] text-text-faint">{sub}</p>}
      </div>
    </DragTile>
  );
}

function MediaTile({ it, url, onAdd, drag }: { it: { name: string; media: Media; dur?: number | null; src?: string }; url: string; onAdd: () => void; drag?: DragItem }) {
  const thumbs = useThumbs(it.media === "video" ? url : null);
  const [dur, setDur] = useState<number | null>(it.dur ?? null);
  useEffect(() => { if (it.media !== "image") probeDuration(url, it.media).then((d) => setDur(d.dur)); }, [url, it.media]);
  return (
    <DragTile item={drag ?? { kind: "file", src: it.src ?? "", media: it.media, name: it.name }} onAdd={onAdd} title={it.name}>
      <div className="relative aspect-square overflow-hidden rounded-[4px] bg-black/40">
        {it.media === "image" && <img src={url} alt="" className="h-full w-full object-cover" draggable={false} />}
        {it.media === "video" && thumbs?.urls[0] && <img src={thumbs.urls[Math.min(1, thumbs.urls.length - 1)]} alt="" className="h-full w-full object-cover" draggable={false} />}
        {it.media === "audio" && <div className="flex h-full items-center justify-center text-text-faint"><Music className="h-6 w-6" /></div>}
        {dur != null && <span className="absolute right-1 top-1 rounded bg-black/70 px-1 font-mono text-[11px] text-white">{fmtShort(dur)}</span>}
      </div>
      <p className="mt-1 truncate text-[12px] text-text-muted">{it.name}</p>
    </DragTile>
  );
}

/** a "From Claude" file: drag item + preview URL (studio/public files are copied into the video when used) */
function claudeItem(f: ClaudeFile, urlOf: (src: string) => string): { drag: DragItem; url: string } {
  if (f.src) return { drag: { kind: "file", src: f.src, media: f.media, name: f.name }, url: urlOf(f.src) };
  const file = f.file ?? "";
  return { drag: { kind: "library", file, name: f.name }, url: fileUrl(`/studio-files/${file.split("/").map(encodeURIComponent).join("/")}`) };
}

export function LeftPanel(p: {
  imports: ImportItem[];
  claudeFiles?: ClaudeFile[];
  urlOf: (src: string) => string;
  onImportFiles: (files: File[]) => void;
  importing: boolean;
  onAdd: (item: DragItem) => void;
  onCaptions: (style: TextStyle) => void;
  hasScript: boolean;
  steps: ProgressStep[];
  stepPick: string | null;
  onPickStep: (id: string) => void;
  /** tab shown first: Progress while Claude is still building the video (nothing on the timeline yet) */
  startTab?: "media" | "progress";
}) {
  const [tab, setTab] = useState<Tab>(p.startTab ?? "media");
  const [sub, setSub] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [over, setOver] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lib = useSoundLibrary();

  const subOf = (t: Tab, d: string) => sub[t] ?? d;
  const setSubOf = (t: Tab, v: string) => setSub((s) => ({ ...s, [t]: v }));
  const media = p.imports.filter((i) => i.media !== "audio");
  const sounds = p.imports.filter((i) => i.media === "audio");
  const fromClaude = p.claudeFiles ?? [];
  const claudeMedia = fromClaude.filter((f) => f.media !== "audio");
  const claudeSounds = fromClaude.filter((f) => f.media === "audio");
  // first view of Media / Audio: Claude's files when there are some (and nothing imported yet)
  const defMedia = claudeMedia.length && !media.length ? "claude" : "local";
  const defAudio = claudeSounds.length ? "claude" : "music";
  const audioSub = subOf("audio", defAudio);
  const mediaSub = subOf("media", defMedia);
  const libList = useMemo(() => {
    const all = lib.data ?? [];
    const s = q.trim().toLowerCase();
    return all.filter((x) => (audioSub === "music" ? x.kind === "music" : x.kind !== "music") && (!s || x.name.toLowerCase().includes(s) || x.file.toLowerCase().includes(s))).slice(0, 400);
  }, [lib.data, q, audioSub]);

  const listen = (key: string, url: string) => {
    if (!audio.current) { audio.current = new Audio(); audio.current.onended = () => setPlaying(null); }
    if (playing === key) { audio.current.pause(); setPlaying(null); return; }
    audio.current.src = url; audio.current.currentTime = 0;
    audio.current.play().catch(() => setPlaying(null));
    setPlaying(key);
  };
  useEffect(() => () => audio.current?.pause(), []);

  const pick = () => fileInput.current?.click();
  const drop = (e: React.DragEvent) => { e.preventDefault(); setOver(false); const fs = Array.from(e.dataTransfer.files); if (fs.length) p.onImportFiles(fs); };

  const tabs: [Tab, React.ElementType, string][] = [
    ["media", Film, "Media"], ["audio", Music, "Audio"], ["text", Type, "Text"], ["stickers", Smile, "Stickers"], ["effects", Sparkles, "Effects"],
    ["transitions", Layers, "Transitions"], ["captions", Captions, "Captions"], ["filters", Wand2, "Filters"], ["adjust", SlidersHorizontal, "Adjustment"],
    ["progress", ListChecks, "Progress"],
  ];
  const subnav: Partial<Record<Tab, [string, string][]>> = {
    media: [["local", "Local"], ["claude", "From Claude"]],
    audio: [["claude", "From Claude"], ["music", "Music"], ["effects", "Sound effects"], ["imported", "Imported"]],
    text: [["templates", "Text templates"]],
    stickers: STICKERS.map(([n]) => [n, n] as [string, string]),
    effects: [["video", "Video effects"]],
    transitions: [["all", "Transitions"]],
    captions: [["auto", "Auto captions"]],
    filters: [["all", "Filters"]],
    adjust: [["custom", "Custom"]],
  };
  const nav = subnav[tab];
  const cur = nav ? subOf(tab, tab === "media" ? defMedia : tab === "audio" ? defAudio : nav[0][0]) : "";

  const rowProps = { playing, listen, onAdd: p.onAdd };

  return (
    <aside className="flex w-[400px] shrink-0 flex-col overflow-hidden border-r border-border bg-bg-elevated">
      <input ref={fileInput} type="file" multiple accept="video/*,audio/*,image/*" className="hidden"
        onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ""; if (fs.length) p.onImportFiles(fs); }} />
      <div className="flex shrink-0 border-b border-border">
        {tabs.map(([k, Icon, label]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 py-2 text-center text-[11px] leading-tight", tab === k ? "text-accent" : "text-text-muted hover:text-text")}>
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="block w-full break-words hyphens-auto">{label}</span>
          </button>
        ))}
      </div>
      <div className="flex min-h-0 flex-1">
        {nav && (
          <div className="w-[92px] shrink-0 overflow-y-auto border-r border-border py-2">
            {nav.map(([k, l]) => (
              <button key={k} onClick={() => setSubOf(tab, k)} className={cn("block w-full truncate px-3 py-1.5 text-left text-[12.5px]", cur === k ? "bg-white/[0.06] text-text" : "text-text-muted hover:text-text")}>{l}</button>
            ))}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-3" onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
          onDragLeave={() => setOver(false)} onDrop={drop}>

          {tab === "media" && mediaSub === "claude" && (
            claudeMedia.length ? (
              <div className="grid grid-cols-3 gap-2">
                {claudeMedia.map((f) => {
                  const c = claudeItem(f, p.urlOf);
                  return <MediaTile key={f.src ?? f.file} it={f} url={c.url} drag={c.drag} onAdd={() => p.onAdd(c.drag)} />;
                })}
              </div>
            ) : <p className="px-1 text-[12.5px] text-text-faint">Pictures and clips Claude makes for this video show here as soon as they exist. Drag one onto the timeline to use it.</p>
          )}

          {tab === "media" && mediaSub !== "claude" && (
            <div className={cn("flex min-h-full flex-col gap-3 rounded-[6px]", over && "outline-dashed outline-2 outline-accent")}>
              <button onClick={pick} disabled={p.importing} className="flex items-center justify-center gap-2 rounded-[6px] bg-white/[0.07] py-2.5 text-[13px] font-medium text-text hover:bg-white/10 disabled:opacity-50">
                <Upload className="h-4 w-4" /> {p.importing ? "Importing…" : "Import"}
              </button>
              {media.length ? (
                <div className="grid grid-cols-3 gap-2">
                  {media.map((it) => <MediaTile key={it.src} it={it} url={p.urlOf(it.src)} onAdd={() => p.onAdd({ kind: "file", src: it.src, media: it.media, name: it.name })} />)}
                </div>
              ) : (
                <div onClick={pick} className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-2 rounded-[6px] border border-dashed border-border px-4 py-10 text-center text-[13px] text-text-faint hover:border-accent">
                  <Upload className="h-6 w-6" />Drag and drop videos, photos, and audio files here
                </div>
              )}
            </div>
          )}

          {tab === "audio" && (
            <div className="flex flex-col gap-1.5">
              {audioSub === "claude" ? (
                <>
                  {claudeSounds.map((f) => {
                    const c = claudeItem(f, p.urlOf);
                    return <SoundRow key={f.src ?? f.file} {...rowProps} k={f.src ?? f.file ?? f.name} name={f.name} sub={f.group} url={c.url} drag={c.drag} />;
                  })}
                  {!claudeSounds.length && <p className="px-1 text-[12.5px] text-text-faint">The voice, music and sound effects Claude makes for this video show here as soon as they exist.</p>}
                </>
              ) : audioSub === "imported" ? (
                <>
                  <button onClick={pick} disabled={p.importing} className="mb-1 flex items-center justify-center gap-1.5 rounded-[6px] bg-white/[0.07] py-2 text-[13px] text-text hover:bg-white/10"><Upload className="h-3.5 w-3.5" /> {p.importing ? "Importing…" : "Import"}</button>
                  {sounds.map((s) => <SoundRow key={s.src} {...rowProps} k={s.src} name={s.name} url={p.urlOf(s.src)} drag={{ kind: "file", src: s.src, media: "audio", name: s.name }} />)}
                  {!sounds.length && <p className="px-1 text-[12.5px] text-text-faint">No sounds imported yet.</p>}
                </>
              ) : (
                <>
                  <label className="mb-1 flex items-center gap-1.5 rounded-[6px] bg-white/[0.06] px-2 py-1.5">
                    <Search className="h-3.5 w-3.5 text-text-faint" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full bg-transparent text-[13px] text-text outline-none" />
                  </label>
                  {lib.isLoading && <p className="text-[12.5px] text-text-faint">Loading…</p>}
                  {libList.map((s: LibrarySound) => (
                    <SoundRow key={s.file} {...rowProps} k={s.file} name={s.name} sub={s.file.split("/")[0]} url={fileUrl(`/studio-files/${s.file.split("/").map(encodeURIComponent).join("/")}`)} drag={{ kind: "library", file: s.file, name: s.name }} />
                  ))}
                </>
              )}
            </div>
          )}

          {tab === "text" && (
            <div className="grid grid-cols-2 gap-2">
              {TEXT_TEMPLATES.map((pr) => (
                <DragTile key={pr.label} item={{ kind: "text", text: pr.text, name: pr.label }} onAdd={() => p.onAdd({ kind: "text", text: pr.text, name: pr.label })} title={pr.label}>
                  <div className="flex aspect-video items-center justify-center overflow-hidden rounded-[4px] bg-[#2a2a2a] p-1 hover:ring-1 hover:ring-accent">
                    <span style={{ ...textCss({ id: "x", media: "text", start: 0, dur: 1, text: pr.text }, 0.2), whiteSpace: "nowrap" }}>{pr.text.text.split("\n")[0]}</span>
                  </div>
                </DragTile>
              ))}
            </div>
          )}

          {tab === "stickers" && (
            <div className="grid grid-cols-5 gap-1.5">
              {(STICKERS.find(([n]) => n === cur)?.[1] ?? []).map((ch) => (
                <DragTile key={ch} item={{ kind: "sticker", char: ch }} onAdd={() => p.onAdd({ kind: "sticker", char: ch })} title="Sticker">
                  <div className="flex aspect-square items-center justify-center rounded-[4px] bg-white/[0.04] text-[28px] hover:bg-white/10">{ch}</div>
                </DragTile>
              ))}
            </div>
          )}

          {tab === "effects" && (
            <div className="grid grid-cols-3 gap-2">
              {EFFECTS.map(([k, l]) => (
                <DragTile key={k} item={{ kind: "effect", name: k, label: l }} onAdd={() => p.onAdd({ kind: "effect", name: k, label: l })} title={l}>
                  <div className="flex aspect-square items-center justify-center rounded-[4px] bg-gradient-to-br from-[#3b2a63] to-[#1c2340] text-[12px] text-white/90 hover:ring-1 hover:ring-accent"><Sparkles className="h-5 w-5 opacity-70" /></div>
                  <p className="mt-1 truncate text-center text-[12px] text-text-muted">{l}</p>
                </DragTile>
              ))}
            </div>
          )}

          {tab === "transitions" && (
            <div className="flex flex-col gap-2">
              <p className="text-[12px] leading-snug text-text-faint">Click + to put a transition on the cut nearest the playhead (selected clip&apos;s track, else the main track).</p>
              <div className="grid grid-cols-3 gap-2">
                {TRANSITIONS.map(([k, l]) => (
                  <DragTile key={k} item={{ kind: "transition", type: k, label: l }} onAdd={() => p.onAdd({ kind: "transition", type: k, label: l })} title={l}>
                    <div className="flex aspect-square items-center justify-center rounded-[4px] bg-gradient-to-r from-[#24324a] to-[#4a2a2a] hover:ring-1 hover:ring-accent"><Layers className="h-5 w-5 text-white/70" /></div>
                    <p className="mt-1 truncate text-center text-[12px] text-text-muted">{l}</p>
                  </DragTile>
                ))}
              </div>
            </div>
          )}

          {tab === "captions" && (
            <div className="flex flex-col gap-3">
              <p className="text-[13px] text-text">Auto captions</p>
              <p className="text-[12px] leading-snug text-text-faint">
                {p.hasScript ? "Makes a caption clip for every spoken line, timed to the voice (from this video's script timing). Pick a style:" : "This video has no voice timing yet. Captions need the voice-over line timings made with the script."}
              </p>
              {p.hasScript && (
                <div className="grid grid-cols-2 gap-2">
                  {TEXT_TEMPLATES.filter((x) => ["Caption", "Subtitle", "Highlight", "Default text"].includes(x.label)).map((pr) => (
                    <button key={pr.label} onClick={() => p.onCaptions({ ...pr.text, size: Math.min(pr.text.size ?? 64, 64), width: 900 })}
                      className="flex aspect-video items-center justify-center rounded-[4px] bg-[#2a2a2a] hover:ring-1 hover:ring-accent">
                      <span style={{ ...textCss({ id: "x", media: "text", start: 0, dur: 1, text: pr.text }, 0.2), whiteSpace: "nowrap" }}>{pr.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "filters" && (
            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((f) => (
                <DragTile key={f.name} item={{ kind: "filter", name: f.name }} onAdd={() => p.onAdd({ kind: "filter", name: f.name })} title={f.name}>
                  <div className="aspect-square rounded-[4px] bg-[linear-gradient(135deg,#f2a65a,#5aa4f2_60%,#2e7d4f)] hover:ring-1 hover:ring-accent" style={{ filter: filterPreview(f.name) }} />
                  <p className="mt-1 truncate text-center text-[12px] text-text-muted">{f.name}</p>
                </DragTile>
              ))}
            </div>
          )}

          {tab === "adjust" && (
            <div className="flex flex-col gap-2">
              <DragTile item={{ kind: "adjust" }} onAdd={() => p.onAdd({ kind: "adjust" })} title="Adjustment layer">
                <div className="flex items-center gap-2 rounded-[6px] bg-white/[0.06] p-3 hover:bg-white/10">
                  <SlidersHorizontal className="h-5 w-5 text-accent" />
                  <div><p className="text-[13px] text-text">Adjustment layer</p><p className="text-[12px] text-text-faint">Colour changes for everything below it</p></div>
                </div>
              </DragTile>
              <p className="text-[12px] leading-snug text-text-faint">To adjust only one clip, select it and open Adjust on the right.</p>
            </div>
          )}

          {tab === "progress" && (p.steps.length ? <StepsRail steps={p.steps} pick={p.stepPick} onPick={p.onPickStep} /> : <p className="px-2 text-[13px] text-text-faint">No steps recorded.</p>)}
        </div>
      </div>
    </aside>
  );
}

function filterPreview(name: string) {
  const f = FILTERS.find((x) => x.name === name);
  if (!f) return undefined;
  const a = f.adj, parts: string[] = [];
  if (a.brightness || a.exposure) parts.push(`brightness(${1 + (a.brightness ?? 0) * 0.6 + (a.exposure ?? 0) * 0.5})`);
  if (a.contrast) parts.push(`contrast(${1 + a.contrast * 0.8})`);
  if (a.saturation) parts.push(`saturate(${1 + a.saturation})`);
  if (a.temperature && a.temperature > 0) parts.push(`sepia(${a.temperature * 0.35})`);
  if (f.css) parts.push(f.css);
  return parts.join(" ") || undefined;
}
export { cssColor };
