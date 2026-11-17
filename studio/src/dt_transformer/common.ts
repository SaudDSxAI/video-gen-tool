import { Easing } from "remotion";
import timing from "../../public/dt_transformer/timing.json";
import words from "../../public/dt_transformer/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice: every picture starts LEAD seconds BEFORE its word; entrances last ENT */
export const LEAD = 0.15;
export const ENT = 0.3;

/* Saud Ahmad, "What is a Transformer?" short: style C "Chalkboard" (chosen by Saud, 15 Oct 2026) */
export const BOARD = "#12332F";
export const BOARD2 = "#1F4A44";
export const WOOD = "#8A6A43";
export const CHALK = "#F3F1E7";
export const YEL = "#FFE27A";
export const PINK = "#FF9EBB";
export const BLUE = "#8FD3FF";
export const MINT = "#9BE8C0";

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


