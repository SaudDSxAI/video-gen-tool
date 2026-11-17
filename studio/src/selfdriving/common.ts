import { Easing } from "remotion";
import timing from "../../public/selfdriving/timing.json";
import words from "../../public/selfdriving/words.json";

export const FPS = 30;
// "Deep space" palette from the app + ink
export const NIGHT = "#14123b";      // indigo base
export const NIGHT2 = "#1d1a52";     // lighter panel
export const NIGHT3 = "#2a2670";
export const CYAN = "#2ec4f1";
export const ORANGE = "#ff8c32";
export const WHITE = "#f8f9ff";
export const INK = "#07061a";
export const RED = "#ff4d5e";
export const GREEN = "#5cf2a6";

export type Word = { word: string; start: number; end: number };
export const WORDS: Word[] = words as Word[];
const T = timing as unknown as { durations: Record<string, number>; starts: Record<string, number>; voice_end: number };
export const N_LINES = Object.keys(T.starts).length;
export const LINE_START = (i: number) => T.starts[String(i)];
export const LINE_END = (i: number) => T.starts[String(i)] + T.durations[String(i)];
export const VOICE_END = T.voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.8) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** exact time a word is spoken inside line i (Whisper); falls back to the line start */
export function wordAt(line: number, word: string, nth = 0): number {
  const a = LINE_START(line) - 0.3, b = LINE_END(line) + 0.3;
  const want = clean(word);
  const hits = WORDS.filter((w) => w.start >= a && w.start <= b && clean(w.word).startsWith(want));
  return (hits[nth] || hits[0])?.start ?? LINE_START(line);
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eio = Easing.inOut(Easing.cubic);
export const eo = Easing.out(Easing.cubic);
export const ein = Easing.in(Easing.cubic);
export const lin = (x: number) => x;
export const prog = (t: number, a: number, b: number, e: (x: number) => number = eio) => e(clamp((t - a) / (b - a)));
/** springy pop 0..~1.05..1 starting at `at` */
export const pop = (t: number, at: number) => {
  if (t < at) return 0;
  const x = (t - at) * FPS;
  return 1 - Math.exp(-x / 3.2) * Math.cos(x / 2.1);
};
/** deterministic pseudo random 0..1 */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
