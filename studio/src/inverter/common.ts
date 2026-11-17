import { Easing } from "remotion";
import timing from "../../public/inverter/timing.json";
import words from "../../public/inverter/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.4) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;
export const ENT = 0.3;

/* Easy Go, "Inverter" reel: palette C "Safety" (chosen by Saud, 18 Oct 2026) */
export const BG = "#EDE8DE", GRID = "#D8D1C2", DC = "#2B6CA3", GOOD = "#2E8B57", ROUGH = "#D6402E", TEXT = "#1D1F1E", DIM = "#6A6C69";
export const SL1 = "#C3BCAB", SL2 = "#A39C8A", M1 = "#9A9382", M2 = "#C9C2B1", SLV = "#6FA6D2", RING = "#6A8FA8", OFF = "#D9D2C3";
export const SPARK = "#E08A1E", CA1 = "#3A8FD6", CA2 = "#E8392B", HEAT = "#F0883A";

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
export function ws(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}
/** a visual for this word starts LEAD before it */
export const w = (line: string, text: string, nth = 0): number => Math.max(0, ws(line, text, nth) - LEAD);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));

/** scene time ranges (each starts LEAD before its first word) */
export const T = {
  s1: [0, w("p01s00", "Electricity")],
  s2: [w("p01s00", "Electricity"), w("p01s03", "Solar")],
  s3: [w("p01s03", "Solar"), w("p02s00", "The")],
  s4: [w("p02s00", "The"), w("p03s00", "Many")],
  s5: [w("p03s00", "Many"), w("p04s00", "A")],
  s6: [w("p04s00", "A"), w("p05s00", "If")],
  s7: [w("p05s00", "If"), w("p06s00", "At")],
  s8: [w("p06s00", "At"), END],
} as const;
