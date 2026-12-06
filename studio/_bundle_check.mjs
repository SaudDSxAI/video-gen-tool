import { bundle } from "@remotion/bundler";
import path from "path";
try {
  await bundle({ entryPoint: path.resolve("src/index.ts") });
  console.log("BUNDLE_OK");
} catch (e) {
  console.error("BUNDLE_FAIL");
  console.error(e.message || e);
  process.exit(1);
}
