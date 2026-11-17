import { Easing, continueRender, delayRender, staticFile } from "remotion";
import plan from "../../public/dt_cgnt/plan.json";

export const W = 1080, H = 1920, FPS = 30;
export const LEAD = 0.3;               // seconds before the voice starts
export const VOICE = plan.VOICE;       // 177.92 s
export const TAIL = 0.9;
// Voice v3 = the original clips with atempo 1.08 each (0.5 s gaps unchanged). Scenes keep the OLD voice timeline;
// toOld / toNew convert between the new (real audio) time and the old timeline.
export const VOICE_NEW = 165.0;
const SPD = 1.08, GAP = 0.5;
const OLD_D = [22.0, 23.12, 37.6, 29.04, 30.4, 19.36, 13.36];
const SEG: { o0: number; o1: number; n0: number; n1: number }[] = [];
(() => {
  let o = 0, n = 0;
  OLD_D.forEach((d, i) => {
    SEG.push({ o0: o, o1: o + d, n0: n, n1: n + d / SPD });
    o += d; n += d / SPD;
    if (i < OLD_D.length - 1) { SEG.push({ o0: o, o1: o + GAP, n0: n, n1: n + GAP }); o += GAP; n += GAP; }
  });
})();
export const toNew = (to: number): number => {
  if (to <= 0) return to;
  for (const g of SEG) if (to <= g.o1) return g.n0 + ((to - g.o0) * (g.n1 - g.n0)) / (g.o1 - g.o0);
  const l = SEG[SEG.length - 1]; return l.n1 + (to - l.o1);
};
export const toOld = (tn: number): number => {
  if (tn <= 0) return tn;
  for (const g of SEG) if (tn <= g.n1) return g.o0 + ((tn - g.n0) * (g.o1 - g.o0)) / (g.n1 - g.n0);
  const l = SEG[SEG.length - 1]; return l.o1 + (tn - l.n1);
};
export const TOTAL_S = LEAD + VOICE_NEW + TAIL;
export const TOTAL = Math.round(TOTAL_S * FPS);

// content stays inside x 90..970 (centre 530) and y 150..1300 (captions below, Shorts UI under 1480)
export const CX = 530;

export const C = {
  bg: "#0C161F", grid: "#15303b", ink: "#F0EFED", mute: "#8FA3AB", mint: "#6DD6CB", mintd: "#2a6f69",
  warm: "#F2B84B", card: "#12232d", line: "#2b4a57", chip: "#0f1f29",
};
export const FONT = "CgPoppins";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

// word start / end by index in the transcript (voice time, seconds)
const WORDS = plan.words as { w: string; s: number; e: number }[];
export const ws = (i: number) => WORDS[i].s;
export const we = (i: number) => WORDS[i].e;
export const CAPS = plan.caps as { a: number; b: number; text: string; endS: boolean }[];

let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("fonts");
  const f = (file: string, weight: string) =>
    new FontFace(FONT, `url(${staticFile(`dt_cgnt/fonts/${file}`)}) format("woff2")`, { weight });
  Promise.all([f("poppins-latin-500-normal.woff2", "500"), f("poppins-latin-600-normal.woff2", "600"), f("poppins-latin-700-normal.woff2", "700")].map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
