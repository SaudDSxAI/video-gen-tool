"use client";
/** Small browser-side helpers for media: length of a file, its sound wave, a few film frames. Cached per URL. */
import { useEffect, useState } from "react";

export const PEAKS_PER_S = 50;

/**
 * Small LRU cache of promises. URLs carry a version (?v=...) that changes with every render / stem fix, so an
 * unbounded cache kept every old copy (whole decoded sound waves, film frames) for as long as the tab was open.
 * A result that failed (`bad`) is dropped once settled, so a file that wasn't ready yet is tried again next time.
 */
class Lru<T> {
  private m = new Map<string, Promise<T>>();
  constructor(private max: number, private bad: (v: T) => boolean = () => false) {}
  get(key: string, make: () => Promise<T>): Promise<T> {
    const hit = this.m.get(key);
    if (hit) { this.m.delete(key); this.m.set(key, hit); return hit; }
    const p = make();
    this.m.set(key, p);
    p.then((v) => { if (this.bad(v) && this.m.get(key) === p) this.m.delete(key); }, () => { if (this.m.get(key) === p) this.m.delete(key); });
    while (this.m.size > this.max) this.m.delete(this.m.keys().next().value as string);
    return p;
  }
}

type Probe = { dur: number; w?: number; h?: number; failed?: boolean };
const durCache = new Lru<Probe>(400, (v) => !!v.failed);
/** length (s) and pixel size of a video / picture / sound file (pictures: 5 s, CapCut's default). */
export function probeDuration(url: string, media: string): Promise<{ dur: number; w?: number; h?: number }> {
  if (media === "text" || media === "sticker" || media === "effect" || media === "filter" || media === "adjust") return Promise.resolve({ dur: 3 });
  return durCache.get(url, () => new Promise<Probe>((res) => {
    if (media === "image") {
      const im = new Image();
      im.onload = () => res({ dur: 5, w: im.naturalWidth, h: im.naturalHeight });
      im.onerror = () => res({ dur: 5, failed: true });
      im.src = url;
      return;
    }
    const el = document.createElement(media === "video" ? "video" : "audio");
    el.preload = "metadata";
    const done = (v: Probe) => { res(v); el.removeAttribute("src"); el.load(); };
    el.onloadedmetadata = () => {
      const v = el as HTMLVideoElement;
      done({ dur: isFinite(el.duration) ? el.duration : 5, w: v.videoWidth || undefined, h: v.videoHeight || undefined });
    };
    el.onerror = () => done({ dur: 5, failed: true });
    el.src = url;
  }));
}

let decoder: BaseAudioContext | null = null;
const peakCache = new Lru<Float32Array | null>(60, (v) => v === null);
/** the sound wave of a file: max level per 1/50 s, 0..1 (normalised to the loudest point). */
export function loadPeaks(url: string): Promise<Float32Array | null> {
  return peakCache.get(url, async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        decoder ??= new OfflineAudioContext(1, 1, 44100);
        const audio = await decoder.decodeAudioData(buf);
        const ch = audio.getChannelData(0);
        const step = Math.max(1, Math.floor(audio.sampleRate / PEAKS_PER_S));
        const out = new Float32Array(Math.ceil(ch.length / step));
        let mx = 0;
        for (let i = 0; i < out.length; i++) {
          let m = 0;
          const e = Math.min(ch.length, (i + 1) * step);
          for (let j = i * step; j < e; j += 4) { const v = Math.abs(ch[j]); if (v > m) m = v; }
          out[i] = m; if (m > mx) mx = m;
        }
        if (mx > 0) for (let i = 0; i < out.length; i++) out[i] /= mx;
        return out;
      } catch { return null; }
  });
}
export function usePeaks(url: string | null) {
  const [p, setP] = useState<{ url: string; v: Float32Array | null } | null>(null);
  useEffect(() => { let on = true; if (url) loadPeaks(url).then((v) => on && setP({ url, v })); return () => { on = false; }; }, [url]);
  return p && p.url === url ? p.v : null;
}

const thumbCache = new Lru<{ step: number; urls: string[] }>(80, (v) => !v.urls.length);
/** small frames of a video file, one every `step` seconds (at most 40), for clips and the Media grid. */
export function loadThumbs(url: string): Promise<{ step: number; urls: string[] }> {
  return thumbCache.get(url, () => new Promise((res) => {
    const v = document.createElement("video");
    v.muted = true; v.preload = "auto"; v.crossOrigin = "anonymous";
    const out: string[] = [];
    let step = 1, i = 0, n = 1, settled = false;
    const c = document.createElement("canvas");
    // finish once, and let go of the hidden <video> (each one holds a decoder and a network connection)
    const finish = (r: { step: number; urls: string[] }) => {
      if (settled) return; settled = true;
      clearTimeout(guard);
      res(r);
      v.onseeked = null; v.onerror = null; v.onloadedmetadata = null;
      v.removeAttribute("src"); v.load();
    };
    // a seek that never answers (broken file) must not leave the clip without frames forever
    const guard = setTimeout(() => finish({ step, urls: out }), 30000);
    const grab = () => {
      try {
        c.width = 64; c.height = Math.round((64 * v.videoHeight) / Math.max(1, v.videoWidth)) || 36;
        c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        out.push(c.toDataURL("image/jpeg", 0.6));
      } catch { out.push(""); }
      i++;
      if (i < n) v.currentTime = Math.min(v.duration - 0.05, i * step + 0.05); else finish({ step, urls: out });
    };
    v.onloadedmetadata = () => {
      const d = isFinite(v.duration) ? v.duration : 1;
      n = Math.max(1, Math.min(40, Math.ceil(d)));
      step = d / n;
      v.onseeked = grab;
      v.currentTime = 0.05;
    };
    v.onerror = () => finish({ step: 1, urls: [] });
    v.src = url;
  }));
}
export function useThumbs(url: string | null) {
  const [t, setT] = useState<{ url: string; v: { step: number; urls: string[] } } | null>(null);
  useEffect(() => { let on = true; if (url) loadThumbs(url).then((v) => on && setT({ url, v })); return () => { on = false; }; }, [url]);
  return t && t.url === url ? t.v : null;
}

export const fmtTime = (s: number) => {
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${(s - m * 60).toFixed(2).padStart(5, "0")}`;
};
/** CapCut timecode: HH:MM:SS:FF */
export const fmtTC = (s: number, fps = 30) => {
  const f = Math.floor(Math.max(0, s) * fps + 1e-6);
  const ff = f % fps, ts = Math.floor(f / fps);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(ts / 3600))}:${p(Math.floor(ts / 60) % 60)}:${p(ts % 60)}:${p(ff)}`;
};
export const fmtShort = (s: number) => { const m = Math.floor(s / 60); return `${m}:${String(Math.floor(s - m * 60)).padStart(2, "0")}`; };
