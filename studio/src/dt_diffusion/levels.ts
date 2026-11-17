import { LV, P, T, clamp, prog, w } from "./common";

/* noise levels (1 = pure static, 0 = clean picture) shared by the pictures and the quiet static bed in the sound */
export const L1 = (t: number) => LV(t, [[18.9, 0], [19.95, 1], [20.1, 1], [21.6, 0]]);
export const L2 = (t: number) => LV(t, [[w("p01", "covering"), 0], [w("p01", "time") + 0.1, 0.28], [w("p01", "Keep") - 0.1, 0.28], [w("p01", "completely") + 0.1, 1]]);
export const L2b = (t: number) => LV(t, [[w("p01", "Over") + 1.0, 1], [w("p01", "turn"), 0.95], [w("p01", "make") + 0.05, 0]]);
export const L3 = (t: number) => LV(t, [[P("p02", 64.5), 1], [P("p02", 70.6), 0.7], [P("p02", 74.3), 0.66], [P("p02", 78.3), 0.3], [P("p02", 80.8), 0]]);
export const L4 = (t: number) => (t < P("p03", 97.4) ? 1 : LV(t, [[P("p03", 97.4), 1], [P("p03", 103), 0.82], [P("p03", 108), 0.36], [P("p03", 111.5), 0.1], [P("p03", 113.6), 0]]));
export const LL = (t: number) => LV(t, [[P("p04", 131.7), 0], [P("p04", 131.95), 1], [P("p04", 132.43), 1], [P("p04", 135.0), 0]]);
export const L7 = (t: number) => LV(t, [[P("p06", 185.4), 1], [P("p06", 186.1), 0.9], [P("p06", 187.4), 0]]);

const win = (t: number, a: number, b: number) => Math.min(prog(t, a, a + 0.25), 1 - prog(t, b - 0.25, b));
/** how much static is on screen (0..1) */
export const bedLevel = (t: number): number => {
  let v = 0;
  v = Math.max(v, win(t, 16.77, 21.7) * L1(t));
  v = Math.max(v, win(t, w("p01", "taking"), w("p01", "During") - 0.1) * L2(t));
  v = Math.max(v, win(t, w("p01", "added"), T.s2[1] - 0.2) * 0.8 * (t < w("p01", "Over") ? 1 : 0));
  v = Math.max(v, win(t, w("p01", "Over") + 1.0, T.s2[1]) * L2b(t));
  v = Math.max(v, win(t, P("p02", 62.3), T.s3[1]) * L3(t));
  v = Math.max(v, win(t, T.s4[0], P("p03", 113.8)) * L4(t));
  v = Math.max(v, win(t, P("p04", 131.7), P("p04", 135.2)) * LL(t));
  v = Math.max(v, win(t, w("p06", "The", 1), P("p06", 184.7)) * 0.3);
  v = Math.max(v, win(t, P("p06", 185.4), P("p06", 187.6)) * L7(t));
  return clamp(v);
};
