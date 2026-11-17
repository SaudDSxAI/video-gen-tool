import { continueRender, delayRender, staticFile } from "remotion";

export const MONT = "FdMont";   // headlines, stamps, captions (900 / 700)
export const PLEX = "FdPlex";   // field-manual labels (700 / 400)
let started = false;
export function loadFdFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("fiberdrone fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`fiberdrone/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [f(MONT, "montserrat-latin-900-normal.woff2", "900"), f(MONT, "montserrat-latin-700-normal.woff2", "700"),
    f(PLEX, "ibm-plex-mono-latin-700-normal.woff2", "700"), f(PLEX, "ibm-plex-mono-latin-400-normal.woff2", "400")];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
