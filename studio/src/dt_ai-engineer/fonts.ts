import { continueRender, delayRender, staticFile } from "remotion";

export const SERIF = "DtDMSerif";   // titles
export const SANS = "DtInter";      // everything else
let started = false;
export function loadDtFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("dt fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`dt_ai-engineer/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [
    f(SERIF, "dm-serif-display-latin-400-normal.woff2", "400"),
    f(SANS, "inter-latin-400-normal.woff2", "400"), f(SANS, "inter-latin-500-normal.woff2", "500"),
    f(SANS, "inter-latin-600-normal.woff2", "600"), f(SANS, "inter-latin-700-normal.woff2", "700"),
  ];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
