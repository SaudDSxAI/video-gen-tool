import { continueRender, delayRender, staticFile } from "remotion";
export const HEAD = "PcLexend, sans-serif";
export const BODY = "PcInter, sans-serif";
export const HAND = "PcHand, sans-serif";
export const MARK = "PcMarker, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("pc fonts");
  Promise.all([
    new FontFace("PcLexend", `url(${staticFile("promptctx/fonts/lexend-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("PcInter", `url(${staticFile("promptctx/fonts/inter-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("PcHand", `url(${staticFile("promptctx/fonts/patrick-hand-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
    new FontFace("PcMarker", `url(${staticFile("promptctx/fonts/caveat-brush-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
