import { continueRender, delayRender, staticFile } from "remotion";
export const FONT = "M6Poppins, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("m6 fonts");
  Promise.all([
    new FontFace("M6Poppins", `url(${staticFile("m6/fonts/Poppins-Bold.ttf")}) format("truetype")`, { weight: "700" }).load(),
    new FontFace("M6Poppins", `url(${staticFile("m6/fonts/Poppins-Medium.ttf")}) format("truetype")`, { weight: "500" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
