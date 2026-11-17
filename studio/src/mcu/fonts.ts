import { continueRender, delayRender, staticFile } from "remotion";

export const SERIF = "McuPlayfair";
export const MONO = "McuPlexMono";
let started = false;
export function loadMcuFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("mcu fonts");
  const faces = [
    new FontFace(SERIF, `url(${staticFile("mcu/fonts/playfair-display-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }),
    new FontFace(SERIF, `url(${staticFile("mcu/fonts/playfair-display-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }),
    new FontFace(SERIF, `url(${staticFile("mcu/fonts/playfair-display-latin-400-italic.woff2")}) format("woff2")`, { weight: "400", style: "italic" }),
    new FontFace(MONO, `url(${staticFile("mcu/fonts/ibm-plex-mono-latin-500-normal.woff2")}) format("woff2")`, { weight: "500" }),
    new FontFace(MONO, `url(${staticFile("mcu/fonts/ibm-plex-mono-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); })
    .catch(() => continueRender(h));
}
