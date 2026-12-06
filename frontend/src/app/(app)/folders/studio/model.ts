/**
 * Studio timeline model (edit/timeline.json, version 2) -- CapCut style.
 * tracks[] top to bottom as drawn: overlay tracks (video/image/text/sticker/effect/filter/adjust) above,
 * ONE main video track, audio tracks below. Every track is independent.
 * Times: clip.start / clip.dur are timeline seconds; clip.in is seconds into the source file;
 * keyframe times (clip.kf.*[].t) are seconds from the clip's own start.
 *
 * SHARED FILE: the exporter copies model.ts, look.ts and fonts.ts into studio/src/studio_timeline/shared/ before every
 * export, so the browser preview and the final render use exactly the same rules. Keep them free of browser/Next imports.
 */
export type EnvPoint = { t: number; v: number };
export type Media = "video" | "image" | "audio" | "text" | "sticker" | "effect" | "filter" | "adjust";
export type Transform = { x?: number; y?: number; scale?: number; rotate?: number; opacity?: number; flip?: boolean; flipV?: boolean };
export type KfProp = "x" | "y" | "scale" | "rotate" | "opacity" | "volume";
export type Keyframes = Partial<Record<KfProp, EnvPoint[]>>;
export type Anim = { type: string; dur: number };
export type Anims = { in?: Anim; out?: Anim; loop?: Anim };
export type Adjust = {
  brightness?: number; contrast?: number; saturation?: number; exposure?: number; temperature?: number;
  hue?: number; fade?: number; vignette?: number; blur?: number; sharpen?: number;
};
export type Crop = { l: number; t: number; r: number; b: number };          // fractions cut from each side
export type Mask = { shape: "circle" | "rect" | "split" | "stripe"; x?: number; y?: number; w?: number; h?: number; feather?: number; invert?: boolean; round?: number; angle?: number };
export type TextStyle = {
  text: string; size?: number; color?: string; bg?: string; bold?: boolean; italic?: boolean; underline?: boolean;
  font?: string; weight?: number; align?: "left" | "center" | "right"; spacing?: number; lineHeight?: number; upper?: boolean;
  stroke?: { color: string; width: number }; shadow?: { color: string; blur: number; x: number; y: number };
  radius?: number; width?: number;   // background corner radius; wrap width (canvas px, 0 = no wrap)
};
export type Clip = {
  id: string; media: Media; src?: string; name?: string;
  start: number; dur: number; in?: number; speed?: number; srcDur?: number;
  mw?: number; mh?: number;                       // source pixel size (pictures / videos)
  gain?: number; fadeIn?: number; fadeOut?: number; mute?: boolean; loop?: boolean; points?: EnvPoint[];
  tf?: Transform; text?: TextStyle; sticker?: string;
  kf?: Keyframes; anim?: Anims; trans?: Anim;       // trans = transition into the next clip on the same track
  adj?: Adjust; filter?: { name: string; amount: number }; effect?: { name: string; intensity: number; speed?: number };
  crop?: Crop; mask?: Mask; blend?: string;
  origSrc?: string; origIn?: number; fx?: string[]; // processed copies (reverse / enhance / denoise / voice) keep the original
};
export type TrackKind = "video" | "audio";
export type Track = { id: string; kind: TrackKind; name?: string; main?: boolean; mute?: boolean; hidden?: boolean; locked?: boolean; clips: Clip[] };
export type Canvas = { type: "black" | "color" | "blur"; color?: string; blur?: number };
export type Timeline = {
  v: 2; rev?: number; width?: number; height?: number; fps?: number; magnet?: boolean;
  bg?: Canvas; markers?: number[]; tracks: Track[];
};

export const RENDER = "@render";
export const VISUAL: Media[] = ["video", "image", "text", "sticker", "effect", "filter", "adjust"];
export const LAYER_FX: Media[] = ["effect", "filter", "adjust"];
export const uid = (p = "c") => p + Math.random().toString(36).slice(2, 8);
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const end = (c: Clip) => c.start + c.dur;
export const kindOf = (m: Media): TrackKind => (m === "audio" ? "audio" : "video");
export const emptyTimeline = (): Timeline => ({ v: 2, rev: 0, width: 1080, height: 1920, fps: 30, magnet: true, tracks: [{ id: "main", kind: "video", main: true, clips: [] }] });

export function duration(tl: Timeline) {
  let d = 0;
  for (const tr of tl.tracks) for (const c of tr.clips) d = Math.max(d, end(c));
  return d;
}

/** seconds into the source (not wrapped for looping) at timeline time t. */
export const srcTime = (c: Clip, t: number) => (c.in ?? 0) + (t - c.start) * (c.speed ?? 1);
/** the file position to play at timeline time t (wraps when the clip loops). */
export function filePos(c: Clip, t: number, fileDur?: number) {
  const s = srcTime(c, t);
  const fd = fileDur || c.srcDur || 0;
  return c.loop && fd > 0 ? ((s % fd) + fd) % fd : s;
}

/** linear interpolation through points (sorted by t). */
export function lerpPoints(pts0: EnvPoint[], t: number) {
  const pts = [...pts0].sort((a, b) => a.t - b.t);
  if (!pts.length) return 0;
  if (t <= pts[0].t) return pts[0].v;
  for (let i = 1; i < pts.length; i++) if (t <= pts[i].t) {
    const a = pts[i - 1], b = pts[i];
    return a.v + (b.v - a.v) * ((t - a.t) / Math.max(1e-6, b.t - a.t));
  }
  return pts[pts.length - 1].v;
}
/** a keyframed property at timeline time t (falls back to `base`). */
export function kfValue(c: Clip, p: KfProp, t: number, base: number) {
  const k = c.kf?.[p];
  return k && k.length ? lerpPoints(k, t - c.start) : base;
}

/** volume factor (0..~4) of a clip at timeline time t: volume keyframes > points (source time) > gain; times fades. */
export const DECLICK = 0.02;
export function volumeAt(c: Clip, t: number) {
  if (c.mute || t < c.start || t >= end(c)) return 0;
  let base = c.points?.length ? lerpPoints(c.points, srcTime(c, t)) : (c.gain ?? 1);
  base = kfValue(c, "volume", t, base);
  let f = 1;
  // every clip edge gets at least a 20 ms ramp: a cut in the middle of a sound must never click (7 Dec 2026)
  const fi = Math.max(c.fadeIn ?? 0, DECLICK), fo = Math.max(c.fadeOut ?? 0, DECLICK);
  f = Math.min(f, clamp((t - c.start) / fi, 0, 1), clamp((end(c) - t) / fo, 0, 1));
  return Math.max(0, base * f);
}
export const dbOf = (g: number) => (g <= 0.001 ? -60 : 20 * Math.log10(g));
export const gainOf = (db: number) => (db <= -60 ? 0 : Math.pow(10, db / 20));

export const clipAt = (tr: Track, t: number) => tr.clips.find((c) => t >= c.start && t < end(c));
export const mainTrack = (tl: Timeline) => tl.tracks.find((t) => t.main)!;
export function findClip(tl: Timeline, id: string): { track: Track; clip: Clip } | null {
  for (const track of tl.tracks) { const clip = track.clips.find((c) => c.id === id); if (clip) return { track, clip }; }
  return null;
}
export function fits(tr: Track, start: number, dur: number, ignore?: string | string[]) {
  const ig = Array.isArray(ignore) ? ignore : ignore ? [ignore] : [];
  return tr.clips.every((c) => ig.includes(c.id) || end(c) <= start + 1e-6 || c.start >= start + dur - 1e-6);
}
/** can this kind of clip live on this track? (main track: only video and pictures) */
export function accepts(tr: Track, m: Media) {
  if (tr.kind !== kindOf(m)) return false;
  if (tr.main && m !== "video" && m !== "image") return false;
  return true;
}

/** main track with magnet: clips packed from 0 in their current order. */
function pack(tr: Track) {
  let cur = 0;
  tr.clips = [...tr.clips].sort((a, b) => a.start - b.start).map((c) => { const n = { ...c, start: r3(cur) }; cur += c.dur; return n; });
}

/** Clean-up after every edit: exactly one main track; overlays above it, audio below; empty extra tracks removed. */
export function normalize(tl0: Timeline): Timeline {
  const tl: Timeline = { ...tl0, tracks: tl0.tracks.map((t) => ({ ...t, clips: [...t.clips].filter((c) => c.dur > 0.01).sort((a, b) => a.start - b.start) })) };
  let main = tl.tracks.find((t) => t.main);
  if (!main) { main = { id: "main", kind: "video", main: true, clips: [] }; tl.tracks.push(main); }
  if (tl.magnet !== false) pack(main);
  const over = tl.tracks.filter((t) => !t.main && t.kind === "video" && t.clips.length);
  const aud = tl.tracks.filter((t) => t.kind === "audio" && t.clips.length);
  tl.tracks = [...over, main, ...aud];
  return tl;
}

export function mapClip(tl: Timeline, id: string, f: (c: Clip) => Clip): Timeline {
  return { ...tl, tracks: tl.tracks.map((tr) => ({ ...tr, clips: tr.clips.map((c) => (c.id === id ? f(c) : c)) })) };
}
export function mapTrack(tl: Timeline, id: string, f: (t: Track) => Track): Timeline {
  return { ...tl, tracks: tl.tracks.map((tr) => (tr.id === id ? f(tr) : tr)) };
}
export function removeClips(tl: Timeline, ids: string[]): Timeline {
  return normalize({ ...tl, tracks: tl.tracks.map((tr) => ({ ...tr, clips: tr.clips.filter((c) => !ids.includes(c.id)) })) });
}

/** move keyframes of a clip by dt seconds and drop the ones outside [0, dur]. */
function shiftKf(kf: Keyframes | undefined, dt: number, dur: number): Keyframes | undefined {
  if (!kf) return kf;
  const out: Keyframes = {};
  for (const [k, pts] of Object.entries(kf) as [KfProp, EnvPoint[]][]) {
    const p = pts.map((x) => ({ t: r3(x.t + dt), v: x.v })).filter((x) => x.t >= -1e-6 && x.t <= dur + 1e-6);
    if (p.length) out[k] = p;
  }
  return out;
}

/** cut one clip in two at timeline time t. Returns the new timeline and the id of the right piece. */
export function splitAt(tl: Timeline, id: string, t: number): [Timeline, string | null] {
  const f = findClip(tl, id);
  if (!f) return [tl, null];
  const c = f.clip;
  if (t <= c.start + 0.03 || t >= end(c) - 0.03) return [tl, null];
  const leftDur = r3(t - c.start);
  const timed = c.media === "video" || c.media === "audio";
  const right: Clip = {
    ...c, id: uid(), start: r3(t), dur: r3(c.dur - leftDur), in: timed ? r3(srcTime(c, t)) : c.in, fadeIn: 0,
    kf: shiftKf(c.kf, -leftDur, c.dur - leftDur), anim: c.anim ? { out: c.anim.out, loop: c.anim.loop } : undefined,
  };
  const left: Clip = { ...c, dur: leftDur, fadeOut: 0, trans: undefined, kf: shiftKf(c.kf, 0, leftDur), anim: c.anim ? { in: c.anim.in, loop: c.anim.loop } : undefined };
  return [normalize(mapTrack(tl, f.track.id, (tr) => ({ ...tr, clips: tr.clips.flatMap((x) => (x.id === id ? [left, right] : [x])) }))), right.id];
}

/** Q / W: delete the part of a clip left / right of the playhead. */
export function trimToPlayhead(tl: Timeline, id: string, t: number, side: "left" | "right"): Timeline {
  const f = findClip(tl, id);
  if (!f) return tl;
  const c = f.clip;
  if (t <= c.start || t >= end(c)) return tl;
  if (side === "right") return normalize(mapClip(tl, id, (x) => ({ ...x, dur: r3(t - x.start), fadeOut: 0, kf: shiftKf(x.kf, 0, t - x.start) })));
  const timed = c.media === "video" || c.media === "audio";
  return normalize(mapClip(tl, id, (x) => ({ ...x, in: timed ? r3(srcTime(x, t)) : x.in, start: r3(t), dur: r3(end(x) - t), fadeIn: 0, kf: shiftKf(x.kf, -(t - x.start), end(x) - t) })));
}

/** a new track of this kind, right above (video) / below (audio) another track, or at the outer edge. */
export function addTrack(tl: Timeline, kind: TrackKind, near?: string, where: "above" | "below" = kind === "video" ? "above" : "below"): [Timeline, string] {
  const id = uid("t");
  const tr: Track = { id, kind, clips: [] };
  const tracks = [...tl.tracks];
  let i = near ? tracks.findIndex((t) => t.id === near) : -1;
  if (i < 0) i = kind === "video" ? tracks.findIndex((t) => t.main) : tracks.length - 1;
  tracks.splice(where === "above" ? i : i + 1, 0, tr);
  return [{ ...tl, tracks }, id];
}

/**
 * Put a clip on the timeline (new clip or one being moved): on track `trackId` at `start` if it fits there,
 * otherwise on a fresh track next to it. Main track + magnet: inserted between clips at the nearest boundary.
 */
export function place(tl0: Timeline, clip: Clip, trackId: string | null, start: number): Timeline {
  let tl = { ...tl0, tracks: tl0.tracks.map((t) => ({ ...t, clips: t.clips.filter((c) => c.id !== clip.id) })) };
  const c = { ...clip, start: r3(Math.max(0, start)) };
  let tr = trackId ? tl.tracks.find((t) => t.id === trackId) : undefined;
  if (tr && !accepts(tr, c.media)) tr = undefined;
  if (tr?.main && tl.magnet !== false) {
    const sorted = [...tr.clips].sort((a, b) => a.start - b.start);
    let idx = sorted.findIndex((x) => start < x.start + x.dur / 2);
    if (idx < 0) idx = sorted.length;
    const at = idx < sorted.length ? sorted[idx].start - 0.0005 : 1e9;
    return normalize(mapTrack(tl, tr.id, (t) => ({ ...t, clips: [...t.clips, { ...c, start: at }] })));
  }
  if (!tr || tr.locked || !fits(tr, c.start, c.dur)) {
    const k = kindOf(c.media);
    const free = tl.tracks.find((t) => accepts(t, c.media) && !t.locked && !t.main && fits(t, c.start, c.dur) && (!tr || t.id !== tr.id));
    if (free && !tr) tr = free;
    else { const [n, id] = addTrack(tl, k, tr?.id); tl = n; tr = tl.tracks.find((t) => t.id === id)!; }
  }
  const id = tr.id;
  return normalize(mapTrack(tl, id, (t) => ({ ...t, clips: [...t.clips, c] })));
}

/** the adjacent clip right after c on the same track (for transitions), if any. */
export function nextAdjacent(tr: Track, c: Clip) {
  return tr.clips.find((x) => x.id !== c.id && Math.abs(x.start - end(c)) < 0.02);
}
export function prevAdjacent(tr: Track, c: Clip) {
  return tr.clips.find((x) => x.id !== c.id && Math.abs(end(x) - c.start) < 0.02);
}

/** v1 or anything unknown -> v2 (the backend migrates on load; this is only a safety net). */
export function asV2(x: unknown): Timeline {
  const t = x as Timeline | undefined;
  if (t && t.v === 2 && Array.isArray(t.tracks)) return normalize(t);
  return emptyTimeline();
}
