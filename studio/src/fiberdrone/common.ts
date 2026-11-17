import { Easing } from "remotion";
import timing from "../../public/fiberdrone/timing.json";
import words from "../../public/fiberdrone/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice: every picture starts LEAD seconds BEFORE its word; entrances last ENT */
export const LEAD = 0.15;
export const ENT = 0.3;

/* Easy Go, fiber-optic drone short: style B "Field Manual" (chosen by Saud, 14 Oct 2026) */
export const PAPER = "#E9E2CF";
export const PAPER2 = "#D8CFB4";
export const OLIVE = "#4B5320";
export const INK = "#1B1B17";
export const ORANGE = "#F26B1D";
export const RED = "#C0392B";
export const WHITE = "#FFFFFF";

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** time (s) a PICTURE for this word starts = word start minus LEAD */
export function w(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return Math.max(0, h.start - LEAD);
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = ENT) => eo(prog(t, at, at + d));
export const pop = (t: number, at: number, d = ENT) => eb(prog(t, at, at + d));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

