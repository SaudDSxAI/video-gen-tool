import timing from "../../public/claudecode/timing.json";
import words from "../../public/claudecode/words.json";

export const FPS = 30;
export const LEAD = 0.15;
export const T_ = timing as { starts: Record<string, number>; durs: Record<string, number>; voice_end: number };
export const VOICE_END = T_.voice_end;
export const TOTAL = Math.ceil((VOICE_END + 2.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%'.]/g, "");
function find(line: string, text: string, nth: number): Word {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h;
}
export const ws = (line: string, text: string, nth = 0) => find(line, text, nth).start;
/** picture time = word start - LEAD */
export const w = (line: string, text: string, nth = 0) => Math.max(0, ws(line, text, nth) - LEAD);
export const L0 = (id: string) => Math.max(0, T_.starts[id] - LEAD);
export const L1 = (id: string) => T_.starts[id] + T_.durs[id];
export const SC = {
  intro: [0, L0("p01s00")],
  s1: [L0("p01s00"), L0("p02s00")],
  s2: [L0("p02s00"), L0("p03s00")],
  s3: [L0("p03s00"), L0("p04s00")],
  s4: [L0("p04s00"), L0("p05s00")],
  s5: [L0("p05s00"), L0("p06s00")],
  s6: [L0("p06s00"), VOICE_END + 0.12],
  end: [VOICE_END + 0.12, END],
} as const;
