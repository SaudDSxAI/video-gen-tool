import { Easing } from "remotion";
import timing from "../../public/dt_ai-engineer/timing.json";
import words from "../../public/dt_ai-engineer/words.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;
export const VOICE_END = (timing as { voice_end: number }).voice_end;
export const TOTAL = Math.ceil((VOICE_END + 2.2) * FPS);
export const sf = (s: number) => Math.round(s * FPS);

/* Saud Ahmad channel palette for this video: Slate & Teal (colour set is chosen per video) */
export const C = {
  bg: "#F2F2F0", white: "#FFFFFF", ink: "#0D0D0D", grey: "#6B6B6B", lgrey: "#9A9A9A", border: "#E6E6E3",
  slate: "#5B6E74", dark: "#33454B", deep: "#243338", teal: "#1F8A8A", tealL: "#2FB5B0", tealD: "#17696D",
  orange: "#E9825B", sand: "#D9B35A", green: "#3F9D6F", amber: "#B5831F", soft: "#EEF1F1",
};
export type Mode = "light" | "dark" | "teal";
export const TH = {
  light: { text: C.ink, sub: C.grey, node: C.white, nodeB: C.border, accent: C.teal },
  dark: { text: "#FFFFFF", sub: "rgba(255,255,255,0.68)", node: "rgba(255,255,255,0.09)", nodeB: "rgba(255,255,255,0.22)", accent: C.tealL },
  teal: { text: "#FFFFFF", sub: "rgba(255,255,255,0.8)", node: "rgba(255,255,255,0.14)", nodeB: "rgba(255,255,255,0.35)", accent: C.sand },
};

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
export const eb = (p: number) => Easing.out(Easing.back(1.5))(clamp(p));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / Math.max(1e-6, b - a));
export const appear = (t: number, at: number, d = 0.4) => eo(prog(t, at, at + d));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* scene boundaries (seconds) */
export const B = {
  s0: 0,
  s1: LS("a1") - 0.3,
  s2: LS("r1") - 0.3,
  s3: LS("g1") - 0.3,
  s4: LS("t1") - 0.3,
  s5: LS("d1") - 0.3,
  s6: LS("l1") - 0.3,
  s7: LS("c1") - 0.3,
};
