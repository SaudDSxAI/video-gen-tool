import { Easing } from "remotion";
import timing from "../../public/drone/timing.json";
import words from "../../public/drone/words.json";

export const FPS = 30;
// "Golden-hour farm" palette
export const NIGHT = "#0d2418";      // deep forest base
export const NIGHT2 = "#14362a";     // panel
export const NIGHT3 = "#1d4a38";
export const CYAN = "#19c2d6";       // drone / tech
export const ORANGE = "#ff7a2f";     // surprise accent
export const WHITE = "#f6f8ee";
export const INK = "#07140d";
export const RED = "#ff5a4e";
export const GREEN = "#3ddc84";      // crops / good
export const SUN = "#ffd23f";        // highlight
export const SOIL = "#8a5a35";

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
