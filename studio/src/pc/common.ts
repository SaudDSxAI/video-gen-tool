import timing from "../../public/promptctx/timing.json";
import words from "../../public/promptctx/words.json";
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
const P = (n: number) => 'p' + String(n).padStart(2, '0') + 's00';
export const SC = {
  intro: [0, L0(P(1))],
  refund: [L0(P(1)), L0(P(2))],
  order: [L0(P(2)), L0(P(3))],
  fix: [L0(P(3)), L0(P(4))],
  pile: [L0(P(4)), L0(P(5))],
  p1: [L0(P(5)), L0(P(6))],
  p2: [L0(P(6)), L0(P(7))],
  turn: [L0(P(7)), L0(P(8))],
  cd: [L0(P(8)), L0(P(14))],
  vs: [L0(P(14)), L0(P(16))],
  end: [L0(P(16)), END],
} as const;
