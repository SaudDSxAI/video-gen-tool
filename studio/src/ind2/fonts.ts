import { continueRender, delayRender, staticFile } from "remotion";
export const HEAD = "WcUnbounded, sans-serif";
export const BODY = "WcGrotesk, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("wc fonts");
  Promise.all([
    new FontFace("WcUnbounded", `url(${staticFile("ind/fonts/unbounded-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("WcUnbounded", `url(${staticFile("ind/fonts/unbounded-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("WcGrotesk", `url(${staticFile("ind/fonts/space-grotesk-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("WcGrotesk", `url(${staticFile("ind/fonts/space-grotesk-latin-500-normal.woff2")}) format("woff2")`, { weight: "500" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
