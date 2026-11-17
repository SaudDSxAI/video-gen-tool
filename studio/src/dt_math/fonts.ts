import { continueRender, delayRender, staticFile } from "remotion";

export const PB = "MathPoppinsB";   // Poppins Bold (big words)
export const PM = "MathPoppinsM";   // Poppins Medium (labels)
let started = false;
export function loadMathFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("dt_math fonts");
  const f1 = new FontFace(PB, `url(${staticFile("dt_math/fonts/Poppins-Bold.ttf")}) format("truetype")`, { weight: "700" });
  const f2 = new FontFace(PM, `url(${staticFile("dt_math/fonts/Poppins-Medium.ttf")}) format("truetype")`, { weight: "500" });
  Promise.all([f1.load(), f2.load()])
    .then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); })
    .catch(() => continueRender(h));
}
