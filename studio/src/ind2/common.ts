import timing from "../../public/ind/timing.json";
import words from "../../public/ind/words.json";
import { clamp } from "./Parts";

export const FPS = 30;
export const LEAD = 0.15;
export const T_ = timing as { starts: Record<string, number>; durs: Record<string, number>; voice_end: number };
export const VOICE_END = T_.voice_end;
export const TOTAL = Math.ceil((VOICE_END + 2.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%']/g, "");
function find(line: string, text: string, nth: number): Word {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h;
}
/** spoken start of a word (seconds) */
export const ws = (line: string, text: string, nth = 0) => find(line, text, nth).start;
/** picture time = word start - LEAD (pictures lead the voice) */
export const w = (line: string, text: string, nth = 0) => Math.max(0, ws(line, text, nth) - LEAD);
export const we = (line: string, text: string, nth = 0) => find(line, text, nth).end;
/** start / end of a whole line */
export const L0 = (id: string) => Math.max(0, T_.starts[id] - LEAD);
export const L1 = (id: string) => T_.starts[id] + T_.durs[id];

/** scene ranges (each begins when its paragraph begins) */
export const SC = {
  a: [0, L0("p02s00")],
  b: [L0("p02s00"), L0("p03s00")],
  z: [L0("p03s00"), L0("p05s00")],
  c: [L0("p05s00"), L0("p05s01")],
  d: [L0("p05s01"), L0("p06s00")],
  e: [L0("p06s00"), L0("p07s00")],
  f: [L0("p07s00"), L0("p08s00")],
  g: [L0("p08s00"), L0("p09s00")],
  h: [L0("p09s00"), END],
} as const;
export { clamp };
