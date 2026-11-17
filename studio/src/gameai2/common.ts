import { Easing } from "remotion";
import timing from "../../public/gameai2/timing.json";
import words from "../../public/gameai2/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.6) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* colours, one meaning each */
export const BG = "#06080D";
export const PANEL = "rgba(8,12,20,0.82)";
export const CYAN = "#35E6FF";   // the AI / the machine
export const AMBER = "#FF8F1F";  // people, doubt, warning
export const WHITE = "#F2F5F7";
export const SOFT = "#9AA6B2";
export const RED = "#FF3B4E";

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** time (s) a word starts: line id + word (nth match) */
export function w(line: string, text: string, nth = 0): number {
  const want = norm(text);
  const hits = WORDS.filter((x) => x.line === line && norm(x.word) === want);
  const h = hits[nth] ?? WORDS.filter((x) => x.line === line && norm(x.word).startsWith(want))[nth];
  if (!h) throw new Error(`word not found: ${line} "${text}" #${nth}`);
  return h.start;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = 0.45) => eo(prog(t, at, at + d));
export const decay = (t: number, at: number, d = 0.8) => (t < at ? 0 : 1 - eo(prog(t, at, at + d)));
export const count = (t: number, at: number, to: number, d = 1.0) => Math.round(to * eo(prog(t, at, at + d)));
/** deterministic pseudo random 0..1 */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
