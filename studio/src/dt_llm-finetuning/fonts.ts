import { continueRender, delayRender, staticFile } from "remotion";

export const SERIF = "LfDMSerif";   // titles
export const SANS = "LfInter";      // everything else
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("lf fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`dt_llm-finetuning/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [
    f(SERIF, "dm-serif-display-latin-400-normal.woff2", "400"),
    f(SANS, "inter-latin-500-normal.woff2", "500"),
    f(SANS, "inter-latin-600-normal.woff2", "600"), f(SANS, "inter-latin-700-normal.woff2", "700"),
  ];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
