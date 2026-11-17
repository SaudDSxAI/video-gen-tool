import { Easing } from "remotion";
import timing from "../../public/dt_agent1/timing.json";
import caps from "../../public/dt_agent1/captions.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 2.2) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* LearnDigit "Marker Sketch" palette */
export const C = {
  navy: "#0C161F", ink: "#F0EFED", mint: "#6DD6CB", amber: "#F2B544", grey: "#D6D6D5",
  dim: "rgba(240,239,237,0.5)", card: "rgba(240,239,237,0.05)",
};

/** line number (1-based) -> start / end second */
export const LS = (n: number) => (timing as { starts: number[] }).starts[n - 1];
export const LE = (n: number) => LS(n) + (timing as { durs: number[] }).durs[n - 1];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = caps as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$']/g, "");
export const lid = (n: number) => "l" + String(n).padStart(2, "0");
/** start second of the nth spoken match of a word inside a line */
export function w(line: number, text: string, nth = 0): number {
  const want = norm(text);
  const ws = WORDS.filter((x) => x.line === lid(line));
  const hits = ws.filter((x) => norm(x.word) === want);
  const h = hits[nth] ?? ws.filter((x) => norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: line ${line} "${text}" #${nth}`);
  return h.start;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));

/* sound cues collected while the scene times are computed */
export type CueKind = "pop" | "ping" | "ok" | "send";
export const CUES: { at: number; k: CueKind }[] = [];
export const P = (line: number, text: string, nth = 0, k: CueKind = "pop") => {
  const at = w(line, text, nth);
  CUES.push({ at, k });
  return at;
};
