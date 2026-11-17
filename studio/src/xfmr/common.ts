import { Easing } from "remotion";
import timing from "../../public/xfmr/timing.json";
import words from "../../public/xfmr/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 0.12) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice: every picture starts LEAD seconds BEFORE its word; entrances last ENT */
export const LEAD = 0.15;
export const ENT = 0.3;

/* Easy Go, "How a transformer works" reel: style A "Iron & Copper" (chosen by Saud, 16 Oct 2026) */
export const BG = "#1E2227";
export const BG2 = "#2A3038";
export const INK = "#EDEFF2";
export const DIM = "#A9B7C6";
export const COPPER = "#E8944A";   // primary coil / input side
export const GLOW = "#FFD166";     // secondary coil / output side, key words
export const NORTH = "#F25C54";    // warnings, zero, heat
export const SOUTH = "#6EC6FF";    // field, cool
export const FIELD = "#6EC6FF";

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** raw spoken start of a word (no lead) */
export function ws(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}
/** time (s) a PICTURE for this word starts = word start minus LEAD */
export const w = (line: string, text: string, nth = 0): number => Math.max(0, ws(line, text, nth) - LEAD);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));
