import { continueRender, delayRender, staticFile } from "remotion";

export const SG = "XfSG";   // Space Grotesk 700 (big words)
export const JM = "XfJM";   // JetBrains Mono 700 (small labels)
let started = false;
export function loadXfFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("xfmr fonts");
  const f1 = new FontFace(SG, `url(${staticFile("xfmr/fonts/space-grotesk-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" });
  const f2 = new FontFace(JM, `url(${staticFile("xfmr/fonts/jetbrains-mono-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" });
  const f3 = new FontFace(JM, `url(${staticFile("xfmr/fonts/jetbrains-mono-greek-700-normal.woff2")}) format("woff2")`, { weight: "700", unicodeRange: "U+0370-03FF" });
  Promise.all([f1.load(), f2.load(), f3.load()])
    .then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); })
    .catch(() => continueRender(h));
}
