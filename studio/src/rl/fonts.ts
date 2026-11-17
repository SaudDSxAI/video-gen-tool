import { continueRender, delayRender, staticFile } from "remotion";
export const HEAD = "RlLexend, sans-serif";
export const BODY = "RlInter, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("rl fonts");
  Promise.all([
    new FontFace("RlLexend", `url(${staticFile("rl/fonts/lexend-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("RlLexend", `url(${staticFile("rl/fonts/lexend-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }).load(),
    new FontFace("RlInter", `url(${staticFile("rl/fonts/inter-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("RlInter", `url(${staticFile("rl/fonts/inter-latin-500-normal.woff2")}) format("woff2")`, { weight: "500" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
