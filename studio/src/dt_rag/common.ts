import { Easing } from "remotion";
import timing from "../../public/dt_rag/timing.json";
import words from "../../public/dt_rag/words.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 1.8) * FPS);
export const sf = (s: number) => Math.round(s * FPS);
/** pictures lead the voice (Saud, 13 Oct 2026: pictures came after the voice). Every picture starts this many seconds BEFORE its word. */
export const LEAD = 0.15;
/** entrance length of every picture: short, so it is fully there when the word lands */
export const ENT = 0.3;

/* Saud Ahmad channel, palette for this video: Sage & Terracotta (chosen by Saud, 13 Oct 2026) */
export const C = {
  bg: "#EEF2EA", soft: "#DCE5D6", white: "#FFFFFF", forest: "#2E5E4E", forestD: "#1F4236", terra: "#D9643F", terraL: "#F2B49C",
  mustard: "#E8B04B", mustardL: "#F6DFA8", ink: "#1F2A24", grey: "#6E7A70", line: "#B9C7B4",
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

