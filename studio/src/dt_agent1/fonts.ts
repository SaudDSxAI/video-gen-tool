import { continueRender, delayRender, staticFile } from "remotion";

export const BRUSH = "DtBrush";
export const HAND = "DtHand";
export const MONO = "DtMono";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("dt_agent1 fonts");
  const f = (name: string, file: string, weight: string) =>
    new FontFace(name, `url(${staticFile(`dt_agent1/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [
    f(BRUSH, "caveat-brush-latin-400-normal.woff2", "400"),
    f(HAND, "caveat-latin-700-normal.woff2", "700"),
    f(MONO, "jetbrains-mono-latin-500-normal.woff2", "500"),
    f(MONO, "jetbrains-mono-latin-700-normal.woff2", "700"),
  ];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
