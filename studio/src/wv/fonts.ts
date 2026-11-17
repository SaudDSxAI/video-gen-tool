import { continueRender, delayRender, staticFile } from "remotion";
export const FONT = "WvOutfit, sans-serif";
let started = false;
export function loadWvFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("wv fonts");
  Promise.all([
    new FontFace("WvOutfit", `url(${staticFile("wv/fonts/outfit-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("WvOutfit", `url(${staticFile("wv/fonts/outfit-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
