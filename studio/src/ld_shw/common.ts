import { Easing, continueRender, delayRender, staticFile } from "remotion";
import plan from "../../public/shw/plan.json";

export const W = 1920, H = 1080, FPS = 30;
export const LEAD = 0.3;                 // seconds of silence before the voice
export const TAIL = 3.5;                 // end card after the last word
export const VOICE: number = plan.VOICE; // 227.8 s (voice time = real audio time)
export const VOICE2: number = (plan as any).VOICE2; // v05 voice length
export const TOTAL = Math.round((LEAD + VOICE2 + TAIL) * FPS);
export type Span = { a: number; b: number; vis: string; kind: string; vs: number; ao?: number; oa?: number; ob?: number };
export const SPANS = (plan as any).spans as Span[];

export const C = {
  bg: "#1C1D1A", ink: "#EEE7D3", mute: "#9A9584", mint: "#C9C1A8", mintd: "#6C6A5C",
  warm: "#F2C230", card: "#24261F", line: "#3A3C33", red: "#E0573A", green: "#25C83C",
};
export const FONT = "ShwPlex";   // body
export const HF = "ShwBarlow";   // headings
export const MF = "ShwJB";       // labels (mono)

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

type Word = { w: string; s: number; e: number; end: boolean; clip: string };
export const WORDS = plan.words as Word[];
export const CAPS = plan.caps as { a: number; b: number; text: string }[];
export const WORDS2 = (plan as any).words2 as { w: string; s: number; e: number; end: boolean }[];
export const CAPS2 = (plan as any).caps2 as { a: number; b: number; text: string }[];
/** old voice time -> new video time (only through spans that show the old scenes) */
export const N = (o: number): number => {
  const old = SPANS.filter((s) => s.vis === "old");
  for (const s of old) if (o >= s.oa! - 1e-6 && o <= s.ob! + 1e-6) return s.a + ((o - s.oa!) * (s.b - s.a)) / (s.ob! - s.oa!);
  let best = old[0];
  for (const s of old) if (Math.abs(s.oa! - o) < Math.abs(best.oa! - o)) best = s;
  return best.a + (o - best.oa!);
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** start time of the nth spoken occurrence of a word at or after `after` seconds */
export const tw = (word: string, after = 0, nth = 0): number => {
  let k = 0;
  for (const x of WORDS) {
    if (x.s >= after - 0.01 && norm(x.w) === norm(word)) { if (k === nth) return x.s; k++; }
  }
  throw new Error(`word not found: ${word} after ${after}`);
};
/** start time (new video time) of the nth occurrence of a word in the v05 voice */
export const tw2 = (word: string, after = 0, nth = 0): number => {
  let k = 0;
  for (const x of WORDS2) {
    if (x.s >= after - 0.01 && norm(x.w) === norm(word)) { if (k === nth) return x.s; k++; }
  }
  throw new Error(`v05 word not found: ${word} after ${after}`);
};

let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("fonts");
  const f = (fam: string, file: string, weight: string) =>
    new FontFace(fam, `url(${staticFile(`shw/fonts/${file}`)}) format("woff2")`, { weight });
  const list = [
    ...["500", "600", "700"].map((w) => f(HF, `barlow-condensed-latin-${w}-normal.woff2`, w)),
    ...["400", "500", "600", "700"].map((w) => f(FONT, `ibm-plex-sans-latin-${w}-normal.woff2`, w)),
    ...["400", "500", "700"].map((w) => f(MF, `jetbrains-mono-latin-${w}-normal.woff2`, w)),
  ];
  Promise.all(list.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
