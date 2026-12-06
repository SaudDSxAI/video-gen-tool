import { CUES, SFX } from "./Main";
const out = CUES.map((c, i) => {
  const [file, vol, off] = SFX[c.k];
  return { i, t: c.t, k: c.k, file, vol, off };
});
process.stdout.write(JSON.stringify(out));
