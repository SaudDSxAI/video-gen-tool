import { continueRender, delayRender, staticFile } from "remotion";

export const MONT = "CgMont";   // titles, numbers, captions (800 / 700)
export const MONO = "CgMono";   // small tags
let started = false;
export function loadCgFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("cpugpu fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`cpugpu/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [f(MONT, "montserrat-latin-800-normal.woff2", "800"), f(MONT, "montserrat-latin-700-normal.woff2", "700"), f(MONO, "jetbrains-mono-latin-500-normal.woff2", "500")];
  Promise.all(faces.map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
