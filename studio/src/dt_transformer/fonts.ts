import { continueRender, delayRender, staticFile } from "remotion";

export const CAV = "TfCaveat";   // hand-written chalk lettering (700)
let started = false;
export function loadTfFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("dt_transformer fonts");
  const f = new FontFace(CAV, `url(${staticFile("dt_transformer/fonts/caveat-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" });
  f.load()
    .then((l) => { (document.fonts as unknown as { add(f: FontFace): void }).add(l); continueRender(h); })
    .catch(() => continueRender(h));
}
