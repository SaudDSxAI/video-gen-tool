import { Easing } from "remotion";
import timing from "../../public/rv/timing.json";
import words from "../../public/rv/words.json";

export const FPS = 30, W = 1080, H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** start time of the nth spoken match of `text` in `line` (seconds) */
export function ws(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}
/** a picture for this word starts LEAD earlier */
export const w = (line: string, text: string, nth = 0) => Math.max(0, ws(line, text, nth) - LEAD);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));

/** scene start times (each begins LEAD before its first word) */
export const B = {
  s1: 0,
  s2: w("p01", "But"),
  s3: w("p01", "Let's"),
  s4: w("p02", "It", 0),
  s5: w("p02", "First"),
  s6: w("p02", "On"),
  s7: w("p02", "It", 3),
  s8: w("p02", "That"),
  s9: w("p02", "Slowly"),
  s10: w("p03", "But"),
  s11: w("p03", "So", 0),
  s12: w("p03", "Small"),
  s13: w("p03", "So", 1),
  s14: w("p04", "Now"),
  s15: w("p04", "Along"),
  s16: w("p04", "Bumpers"),
  s17: w("p04", "Sensors", 1),
  s18: w("p04", "And"),
  s19: w("p05", "The", 0),
  s20: w("p05", "When"),
  s21: w("p05", "The", 3),
  s22: w("p05", "After"),
  s23: w("p06", "So", 0),
  end: END,
} as const;
export type SceneKey = Exclude<keyof typeof B, "end">;
export const ORDER = Object.keys(B).filter((k) => k !== "end") as SceneKey[];
export function sceneAt(t: number): SceneKey {
  let cur: SceneKey = "s1";
  for (const k of ORDER) if (t >= B[k]) cur = k;
  return cur;
}

/** piecewise eased interpolation of a numeric vector */
export function kf(t: number, keys: [number, number[]][]): number[] {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i], [b, vb] = keys[i + 1];
    if (t <= b) { const p = eio((t - a) / Math.max(1e-6, b - a)); return va.map((x, j) => x + (vb[j] - x) * p); }
  }
  return keys[keys.length - 1][1];
}
