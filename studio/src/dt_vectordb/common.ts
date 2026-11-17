import { Easing } from "remotion";
import timing from "../../public/dt_vectordb/timing.json";
import words from "../../public/dt_vectordb/words.json";

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.2) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice (Saud, 13 Oct 2026: pictures came after the voice). Every picture starts this many seconds BEFORE its word. */
export const LEAD = 0.15;
/** entrance length of every picture: short, so it is fully there when the word lands */
export const ENT = 0.3;

/* Saud Ahmad channel, palette for this video: Sky & Tangerine (chosen by Saud, 14 Oct 2026) */
export const C = {
  bg: "#E8F4FD", soft: "#CFE6FA", white: "#FFFFFF", navy: "#12305A", blue: "#2F6FEB", blueL: "#BFD5FB", orange: "#FF8A3D", orangeL: "#FFD9BF",
  aqua: "#3CC6C0", aquaL: "#C4EFEC", grey: "#7C8BA1", line: "#C9D7E8",
};

type Starts = Record<string, number>;
type Durs = Record<string, number>;
export const LS = (id: string) => (timing as { starts: Starts }).starts[id];
export const LE = (id: string) => LS(id) + (timing as { durs: Durs }).durs[id];

export type Word = { word: string; start: number; end: number; line: string };
export const WORDS: Word[] = words as Word[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9%.']/g, "").replace(/\.$/, "");
/** time (s) a PICTURE for this word should start = word start minus LEAD */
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
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

