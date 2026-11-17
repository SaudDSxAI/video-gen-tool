import { Easing } from "remotion";
import timing from "../../public/weedbot/timing.json";
import words from "../../public/weedbot/words.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
/* One meaning per colour, used the same way all through the video */
export const BG = "#0f1418";        // graphite background
export const BG2 = "#172027";       // panels
export const GRID = "#1e2a31";      // blueprint grid
export const TEXT = "#eef3f5";
export const DIM = "#7d8f99";
export const GREEN = "#4ade80";     // crop: the thing we protect
export const MAGENTA = "#ff3d9a";   // weed: the target
export const CYAN = "#4fd8ff";      // spray / droplets / data
export const CYAN2 = "#bff4ff";
export const AMBER = "#ffb020";     // the robot itself
export const SUN = "#ffd84d";       // solar energy
export const RED = "#ff5a4e";       // warning / stop

export type Word = { word: string; start: number; end: number };
export const WORDS: Word[] = words as Word[];
const T = timing as unknown as { durs: Record<string, number>; starts: Record<string, number>; voice_end: number };
export const N_SEC = Object.keys(T.starts).length;
export const SEC_START = (i: number) => T.starts[String(i)];
export const SEC_END = (i: number) => T.starts[String(i)] + T.durs[String(i)];
export const VOICE_END = T.voice_end;
export const TOTAL = Math.ceil((VOICE_END + 3.5) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** exact time a word is spoken inside section i (Whisper). `nth` picks the nth match. Falls back to the section start. */
export function wordAt(sec: number, word: string, nth = 0): number {
  const a = SEC_START(sec) - 0.2, b = SEC_END(sec) + 0.2;
  const want = clean(word);
  const hits = WORDS.filter((w) => w.start >= a && w.start <= b && clean(w.word).startsWith(want));
  return (hits[nth] || hits[0])?.start ?? SEC_START(sec);
}
/** same, but returns -1 if missing (used by the checker) */
export function hasWord(sec: number, word: string, nth = 0): boolean {
  const a = SEC_START(sec) - 0.2, b = SEC_END(sec) + 0.2;
  const want = clean(word);
  return WORDS.filter((w) => w.start >= a && w.start <= b && clean(w.word).startsWith(want)).length > nth;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eio = Easing.inOut(Easing.cubic);
export const eo = Easing.out(Easing.cubic);
export const ein = Easing.in(Easing.cubic);
export const eoq = Easing.out(Easing.quad);
export const prog = (t: number, a: number, b: number, e: (x: number) => number = eio) => e(clamp((t - a) / (b - a)));
export const pop = (t: number, at: number) => {
  if (t < at) return 0;
  const x = (t - at) * FPS;
  return 1 - Math.exp(-x / 3.2) * Math.cos(x / 2.1);
};
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** smooth 0..1..0 pulse between a and b */
export const pulse = (t: number, a: number, b: number) => { const m = (a + b) / 2; return t < m ? prog(t, a, m, eo) : 1 - prog(t, m, b, eio); };
