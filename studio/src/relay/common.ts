import { Easing } from "remotion";
import timing from "../../public/relay/timing.json";
import words from "../../public/relay/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const END = TOTAL / FPS;
export const sf = (s: number) => Math.round(s * FPS);
export const LEAD = 0.15;
export const ENT = 0.3;

/* Easy Go "What is a relay?" reel: style B (mint paper, ink, power = orange, signal = teal), chosen by Saud 19 Oct 2026 */
export const BG = "#EAF3EF", INK = "#12363A", POWER = "#FF7A1A", SIG = "#1CA39B", CARD = "#FFFFFF", SOFT = "#D5E6E0", DIM = "#5F7C7A", GOOD = "#2FA36B", BAD = "#E5392B";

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
/** end time of a word */
export function we(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.end;
}
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));
export const LV = (t: number, pts: [number, number][]) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], eio((t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
  return pts[pts.length - 1][1];
};

/* scene ranges: each scene starts when its paragraph starts */
export const T = {
  s1: [0, w("p01s00", "So")],
  s2: [w("p01s00", "So"), w("p02s00", "Now,")],
  s3: [w("p02s00", "Now,"), w("p03s00", "Inside")],
  s4: [w("p03s00", "Inside"), w("p04s00", "Turn")],
  s5: [w("p04s00", "Turn"), w("p05s00", "The")],
  s6: [w("p05s00", "The"), w("p06s00", "A")],
  s7: [w("p06s00", "A"), END],
} as const;
