/**
 * Fonts for text clips. SHARED FILE (copied into the Remotion project at export time).
 * Files live in studio/public (Remotion: staticFile(path); browser: /api/studio-files/path).
 * "system" fonts need no file (Arial, Georgia, ...): they exist in both the browser and the renderer.
 */
export type FontDef = { family: string; files?: { weight: number; path: string }[]; system?: boolean };

export const FONTS: FontDef[] = [
  { family: "Arial", system: true },
  { family: "Helvetica", system: true },
  { family: "Georgia", system: true },
  { family: "Times New Roman", system: true },
  { family: "Courier New", system: true },
  { family: "Impact", system: true },
  { family: "Verdana", system: true },
  { family: "Trebuchet MS", system: true },
  { family: "Poppins", files: [
    { weight: 500, path: "shw/fonts/poppins-latin-500-normal.woff2" }, { weight: 600, path: "shw/fonts/poppins-latin-600-normal.woff2" },
    { weight: 700, path: "shw/fonts/poppins-latin-700-normal.woff2" }, { weight: 800, path: "dt_a2a/fonts/poppins-latin-800-normal.woff2" }] },
  { family: "Montserrat", files: [
    { weight: 700, path: "dt_ragvdb/fonts/montserrat-latin-700-normal.woff2" }, { weight: 800, path: "dt_ragvdb/fonts/montserrat-latin-800-normal.woff2" },
    { weight: 900, path: "dt_ragvdb/fonts/montserrat-latin-900-normal.woff2" }] },
  { family: "Outfit", files: [
    { weight: 600, path: "dcm/fonts/outfit-latin-600-normal.woff2" }, { weight: 800, path: "dcm/fonts/outfit-latin-800-normal.woff2" }] },
  { family: "Barlow Condensed", files: [
    { weight: 500, path: "shw/fonts/barlow-condensed-latin-500-normal.woff2" }, { weight: 600, path: "shw/fonts/barlow-condensed-latin-600-normal.woff2" },
    { weight: 700, path: "shw/fonts/barlow-condensed-latin-700-normal.woff2" }] },
  { family: "IBM Plex Sans", files: [
    { weight: 400, path: "shw/fonts/ibm-plex-sans-latin-400-normal.woff2" }, { weight: 500, path: "shw/fonts/ibm-plex-sans-latin-500-normal.woff2" },
    { weight: 600, path: "shw/fonts/ibm-plex-sans-latin-600-normal.woff2" }, { weight: 700, path: "shw/fonts/ibm-plex-sans-latin-700-normal.woff2" }] },
  { family: "JetBrains Mono", files: [
    { weight: 400, path: "shw/fonts/jetbrains-mono-latin-400-normal.woff2" }, { weight: 500, path: "dt_computer/fonts/jetbrains-mono-latin-500-normal.woff2" },
    { weight: 700, path: "dt_computer/fonts/jetbrains-mono-latin-700-normal.woff2" }] },
  { family: "Caveat", files: [{ weight: 700, path: "dt_computer/fonts/caveat-latin-700-normal.woff2" }] },
  { family: "Caveat Brush", files: [{ weight: 400, path: "dt_computer/fonts/caveat-brush-latin-400-normal.woff2" }] },
];

/** @font-face rules for every font file, with `urlOf(path)` giving the address of a studio/public file. */
export function fontFaceCss(urlOf: (path: string) => string) {
  return FONTS.flatMap((f) => (f.files ?? []).map((x) =>
    `@font-face{font-family:"${f.family}";font-weight:${x.weight};font-style:normal;font-display:swap;src:url("${urlOf(x.path)}") format("${x.path.endsWith(".ttf") ? "truetype" : "woff2"}");}`)).join("\n");
}

export const fontStack = (family?: string) => `"${family || "Arial"}", Arial, Helvetica, sans-serif`;
