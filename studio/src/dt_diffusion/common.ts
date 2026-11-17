import { Easing } from "remotion";
import timing from "../../public/dt_diffusion/timing.json";
import words from "../../public/dt_diffusion/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.4) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;
export const ENT = 0.3;

/* Saud Ahmad, "How AI draws a picture" reel: style A "Ink & Coral" (chosen by Saud, 19 Oct 2026) */
export const BG = "#FBF5EC", INK = "#1D2340", CORAL = "#FF5A47", INDIGO = "#4F55D8", CARD = "#FFFFFF", SOFT = "#F0E6D8", DIM = "#6B6F8A";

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
export const w = (line: string, text: string, nth = 0): number => Math.max(0, ws(line, text, nth) - LEAD);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));
/** smooth piecewise level: pts = [[time, value], ...] */
export const LV = (t: number, pts: [number, number][]) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], eio((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
  return pts[pts.length - 1][1];
};

export const T = {
  s1: [0, w("p01", "Let's")],
  s2: [w("p01", "Let's"), w("p02", "Now,")],
  s3: [w("p02", "Now,"), w("p03", "But")],
  s4: [w("p03", "But"), w("p04", "There's")],
  s5: [w("p04", "There's"), w("p05", "And")],
  s6: [w("p05", "And"), w("p06", "Put")],
  s7: [w("p06", "Put"), END],
} as const;

/* script v2 (shortened to fit the 3:00 Shorts limit): p01 and p05 were re-voiced, the other paragraphs only moved.
   P("p03", t_old) gives the new time of something that was timed on the old (v1) voice inside an unchanged paragraph. */
const OLD_STARTS: Record<string, number> = { p02: 57.27, p03: 81.076, p04: 115.004, p06: 173.046 };
const NEW_STARTS = (timing as { starts: Record<string, number> }).starts;
export const P = (line: string, tOld: number) => tOld + (NEW_STARTS[line] - OLD_STARTS[line]);
