import { Easing } from "remotion";
import timing from "../../public/mcu/timing.json";
import words from "../../public/mcu/words.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.3) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

type Starts = Record<string, number>;
type Durs = Record<string, number>;
/** start / end (seconds) of a spoken line, by id e.g. "s2c" */
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9.']/g, "").replace(/\.$/, "");
/** time (s) a word starts. `line` = the line id, `text` = the word (first match, or nth) */
export function w(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const eo = Easing.out(Easing.cubic);
export const eio = Easing.inOut(Easing.cubic);
export const eoq = Easing.out(Easing.quad);
export const prog = (t: number, a: number, b: number, e: (x: number) => number = eo) => e(clamp((t - a) / (b - a)));
/** gentle appear: 0 -> 1 with no overshoot (luxury look) */
export const appear = (t: number, at: number, d = 0.5) => prog(t, at, at + d, eo);
/** 1 for a while after `at`, then fades to 0 */
export const decay = (t: number, at: number, d = 0.6) => (t < at ? 0 : clamp(1 - (t - at) / d));
/** counts 0 -> v over about 1 s, ending exactly on v */
export const count = (t: number, at: number, v: number, d = 1.0) => Math.round(v * prog(t, at, at + d, eo));
