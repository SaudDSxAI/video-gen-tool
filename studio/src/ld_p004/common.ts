import { Easing, continueRender, delayRender, staticFile } from "remotion";
export const W = 1080, H = 1920, FPS = 30;
export const C = { bg: "#0C161F", ink: "#F0EFED", grey: "#D6D6D5", mint: "#6DD6CB", amber: "#F2B544", dim: "rgba(240,239,237,0.55)" };
export const BRUSH = "P4Brush", HAND = "P4Hand", MONO = "P4Mono";
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.7))(clamp(p));
let started = false;
export function loadFonts(): void {
  if (started) return; started = true;
  const h = delayRender("p4fonts");
  const f = (name: string, file: string, weight: string) => new FontFace(name, `url(${staticFile(`ld_p004/fonts/${file}`)}) format("woff2")`, { weight });
  const faces = [f(BRUSH, "caveat-brush-latin-400-normal.woff2", "400"), f(HAND, "caveat-latin-700-normal.woff2", "700"), f(MONO, "jetbrains-mono-latin-500-normal.woff2", "500"), f(MONO, "jetbrains-mono-latin-700-normal.woff2", "700")];
  Promise.all(faces.map((x) => x.load())).then((l) => { l.forEach((x) => (document.fonts as unknown as { add(f: FontFace): void }).add(x)); continueRender(h); }).catch(() => continueRender(h));
}
