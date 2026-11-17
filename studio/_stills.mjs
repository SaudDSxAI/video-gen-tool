import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "path";
const out = process.argv[2]; const secs = process.argv.slice(3).map(Number);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const opts = { browserExecutable: "/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell", chromiumOptions: { gl: "swangle" } };
const comp = await selectComposition({ serveUrl, id: process.env.COMP || "SelfDrivingVideo", ...opts });
console.log("total", comp.durationInFrames / 30);
for (const s of secs) {
  await renderStill({ composition: comp, serveUrl, output: `${out}/f_${String(s).replace(".", "_")}.jpeg`, frame: Math.round(s * 30), imageFormat: "jpeg", scale: 0.5, ...opts });
  console.log("ok", s);
}
