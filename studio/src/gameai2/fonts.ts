import { continueRender, delayRender, staticFile } from "remotion";

export const COND = "G2BarlowCond";   // big numbers and titles
export const HUD = "G2Oxanium";       // labels
export const TECH = "G2ShareTech";    // small tags, ticker
let started = false;
export function loadGa2Fonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("gameai2 fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`gameai2/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [
    f(COND, "barlow-condensed-latin-800-normal.woff2", "800"), f(COND, "barlow-condensed-latin-700-normal.woff2", "700"),
    f(HUD, "oxanium-latin-700-normal.woff2", "700"), f(HUD, "oxanium-latin-600-normal.woff2", "600"),
    f(TECH, "share-tech-mono-latin-400-normal.woff2", "400"),
  ];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
