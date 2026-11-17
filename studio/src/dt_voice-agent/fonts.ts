import { continueRender, delayRender, staticFile } from "remotion";
export const FONT = "DtPoppins";
let started = false;
export function loadFonts(): void {
  if (started) return; started = true;
  const h = delayRender("fonts");
  const f = (file: string, weight: string) => new FontFace(FONT, `url(${staticFile(`dt_voice-agent/fonts/${file}`)}) format("truetype")`, { weight });
  Promise.all([f("Poppins-Medium.ttf", "500"), f("Poppins-Bold.ttf", "700")].map((x) => x.load()))
    .then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); })
    .catch(() => continueRender(h));
}
