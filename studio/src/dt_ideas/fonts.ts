import { continueRender, delayRender, staticFile } from "remotion";

export const FB = "IdeasBricoB";   // Bricolage Grotesque ExtraBold (big words)
export const FM = "IdeasBricoM";   // Bricolage Grotesque Bold (labels)
export const FR = "IdeasBricoR";   // Bricolage Grotesque Medium (small text)
let started = false;
export function loadIdeasFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("dt_ideas fonts");
  const f1 = new FontFace(FB, `url(${staticFile("dt_ideas/fonts/bricolage-grotesque-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" });
  const f2 = new FontFace(FM, `url(${staticFile("dt_ideas/fonts/bricolage-grotesque-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" });
  const f3 = new FontFace(FR, `url(${staticFile("dt_ideas/fonts/bricolage-grotesque-latin-500-normal.woff2")}) format("woff2")`, { weight: "500" });
  Promise.all([f1.load(), f2.load(), f3.load()])
    .then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); })
    .catch(() => continueRender(h));
}
