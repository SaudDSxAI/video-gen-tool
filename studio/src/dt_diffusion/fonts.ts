import { continueRender, delayRender, staticFile } from "remotion";
export const FONT = "DiffSora, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("diffusion fonts");
  Promise.all([
    new FontFace("DiffSora", `url(${staticFile("dt_diffusion/fonts/sora-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("DiffSora", `url(${staticFile("dt_diffusion/fonts/sora-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
