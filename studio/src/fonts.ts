import { continueRender, delayRender } from "remotion";
import grotesk700 from "@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2";
import grotesk500 from "@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2";
import mono500 from "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2";
import mont800 from "@fontsource/montserrat/files/montserrat-latin-800-normal.woff2";
import mono700 from "@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2";

export const DISPLAY = "FlagshipDisplay";
export const MONO = "FlagshipMono";
export const MONT = "FlagshipMontserrat";

let started = false;

/** Load the two fonts once; the render waits until they are ready. */
export function loadFonts(): void {
  if (started) return;
  started = true;
  const handle = delayRender("Loading fonts");
  const faces = [
    new FontFace(DISPLAY, `url(${grotesk700}) format("woff2")`, { weight: "700" }),
    new FontFace(DISPLAY, `url(${grotesk500}) format("woff2")`, { weight: "500" }),
    new FontFace(MONO, `url(${mono500}) format("woff2")`, { weight: "500" }),
    new FontFace(MONO, `url(${mono700}) format("woff2")`, { weight: "700" }),
    new FontFace(MONT, `url(${mont800}) format("woff2")`, { weight: "800" }),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((loaded) => {
      loaded.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f));
      continueRender(handle);
    })
    .catch(() => continueRender(handle));
}
