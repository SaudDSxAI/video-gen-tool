import { Easing, continueRender, delayRender, staticFile } from "remotion";
export const W = 1080, H = 1920, FPS = 30;
export const TOTAL_S = 15.5;
export const TOTAL = Math.round(TOTAL_S * FPS);
export const BG = "#0E1014";
export const FONT = "ItPlex", HF = "ItBarlow", MF = "ItJB";
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
let started = false;
export function loadFonts(): void {
  if (started) return; started = true;
  const h = delayRender("fonts");
  const f = (fam: string, file: string, weight: string) => new FontFace(fam, `url(${staticFile(`shw/fonts/${file}`)}) format("woff2")`, { weight });
  const list = [
    ...["500", "600", "700"].map((w) => f(HF, `barlow-condensed-latin-${w}-normal.woff2`, w)),
    ...["400", "500", "600", "700"].map((w) => f(FONT, `ibm-plex-sans-latin-${w}-normal.woff2`, w)),
    ...["400", "500", "700"].map((w) => f(MF, `jetbrains-mono-latin-${w}-normal.woff2`, w)),
  ];
  Promise.all(list.map((x) => x.load())).then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); }).catch(() => continueRender(h));
}
