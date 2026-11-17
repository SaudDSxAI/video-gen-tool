import { Easing } from "remotion";
import timing from "../../public/neuron/timing.json";
import words from "../../public/neuron/words.json";

export const FPS = 30;
// Teal & tangerine (app palette "teal_tangerine") + ink and paper
export const TEAL = "#0b6e6e";
export const TANGERINE = "#ff8c42";
export const MINT = "#a8e6cf";
export const OFFWHITE = "#f7f7f2";
export const PAPER = "#F6F0E8";
export const INK = "#14151a";
export const SOFT_INK = "rgba(20,21,26,0.55)";

export type Word = { word: string; start: number; end: number };
export const WORDS: Word[] = words as Word[];
const T = timing as unknown as { durations: Record<string, number>; starts: Record<string, number>; voice_end: number };
export const LINE_START = (i: number) => T.starts[String(i)];            // i = 1..9
export const LINE_END = (i: number) => T.starts[String(i)] + T.durations[String(i)];
export const VOICE_END = T.voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/** scene i spans from its line start (minus a little lead) to the next line start */
export const SCENE_START = (i: number) => (i === 1 ? 0 : LINE_START(i) - 0.25);
export const SCENE_END = (i: number) => (i < 9 ? SCENE_START(i + 1) : TOTAL / FPS);

const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** exact time (seconds) a word is spoken inside line i (first match), from Whisper; falls back to the line start */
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
export const ebk = Easing.out(Easing.back(1.6));
export const prog = (t: number, a: number, b: number, e: (x: number) => number = eio) => e(clamp((t - a) / (b - a)));
/** springy pop 0..~1.05..1 starting at time `at` */
export const pop = (t: number, at: number) => {
  if (t < at) return 0;
  const x = (t - at) * FPS;
  return 1 - Math.exp(-x / 3.2) * Math.cos(x / 2.1);
};
