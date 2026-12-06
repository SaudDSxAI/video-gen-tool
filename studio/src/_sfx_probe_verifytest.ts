import { CUES, SFX } from "./dt_reg6/Main";
process.stdout.write(JSON.stringify(CUES.map((c: any, i: number) => {
  const [file, vol, off] = (SFX as any)[c.k];
  return { i, t: c.t, k: c.k, file, vol, off };
})));
