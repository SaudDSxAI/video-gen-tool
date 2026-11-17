import { continueRender, delayRender, staticFile } from "remotion";
export const HEAD = "CcLexend, sans-serif";
export const BODY = "CcInter, sans-serif";
export const HAND = "CcHand, sans-serif";
export const MARK = "CcMarker, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("cc fonts");
  Promise.all([
    new FontFace("CcLexend", `url(${staticFile("claudecode/fonts/lexend-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("CcInter", `url(${staticFile("claudecode/fonts/inter-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("CcHand", `url(${staticFile("claudecode/fonts/patrick-hand-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
    new FontFace("CcMarker", `url(${staticFile("claudecode/fonts/caveat-brush-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
