import { Easing, continueRender, delayRender, staticFile } from "remotion";
import plan from "../../public/shw/reel_plan.json";

export const W = 1080, H = 1920, FPS = 30;
export const LEAD = 0.3;
export const TAIL = 2.4;
export const VOICE: number = plan.VOICE;
export const TOTAL = Math.round((LEAD + VOICE + TAIL) * FPS);

export const C = {
  bg: "#1C1D1A", ink: "#EEE7D3", mute: "#9A9584", warm: "#F2C230", card: "#24261F", line: "#3A3C33", red: "#E0573A", green: "#25C83C",
};
export const FONT = "ShwPlex";
export const HF = "ShwBarlow";
export const MF = "ShwJB";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

type Word = { w: string; s: number; e: number; end: boolean };
export const WORDS = plan.words as Word[];
export const CAPS = plan.caps as { a: number; b: number; text: string }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** start time of the nth spoken occurrence of a word at or after `after` seconds */
export const tw = (word: string, after = 0, nth = 0): number => {
  let k = 0;
  for (const x of WORDS) {
    if (x.s >= after - 0.01 && norm(x.w) === norm(word)) { if (k === nth) return x.s; k++; }
  }
  throw new Error(`word not found: ${word} after ${after}`);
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
