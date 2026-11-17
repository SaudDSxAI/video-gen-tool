import { continueRender, delayRender, staticFile } from "remotion";
export const FONT = "RvOutfit, sans-serif";
let started = false;
export function loadRvFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("rv fonts");
  Promise.all([
    new FontFace("RvOutfit", `url(${staticFile("rv/fonts/outfit-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("RvOutfit", `url(${staticFile("rv/fonts/outfit-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
