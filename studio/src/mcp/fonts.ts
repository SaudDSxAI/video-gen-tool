import { continueRender, delayRender, staticFile } from "remotion";
export const HEAD = "McpLexend, sans-serif";
export const BODY = "McpInter, sans-serif";
export const HAND = "McpHand, sans-serif";
export const MARK = "McpMarker, sans-serif";
let started = false;
export function loadFonts(): void {
  if (started) return;
  started = true;
  const h = delayRender("mcp fonts");
  Promise.all([
    new FontFace("McpLexend", `url(${staticFile("mcp/fonts/lexend-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
    new FontFace("McpInter", `url(${staticFile("mcp/fonts/inter-latin-700-normal.woff2")}) format("woff2")`, { weight: "700" }).load(),
    new FontFace("McpHand", `url(${staticFile("mcp/fonts/patrick-hand-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
    new FontFace("McpMarker", `url(${staticFile("mcp/fonts/caveat-brush-latin-400-normal.woff2")}) format("woff2")`, { weight: "400" }).load(),
  ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
}
