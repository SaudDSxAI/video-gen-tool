import fs from "fs";
import { T, FPS, NF, ARR1, ARR2, ARR3, ARR4, ARRB, CLOSES, OPENS, PULSES, ease, seg, swOn, curOnB } from "./tl";
const DT = 1 / 480;
/* ---- 1) the wire between the magnets (stage 1-3): spring toward the force ---- */
const lenAt = (t: number) => 44 + (132 - 44) * ease(seg(t, T.magGrow[0], T.magGrow[1]));
const Iat = (t: number) => {            // signed current in the straight wire
  for (const p of PULSES) if (p.k === "A" && t >= p.c + p.arr && t < p.o) return p.I;
  return 0;
};
const Fat = (t: number) => Iat(t) * lenAt(t);
let d = 0, v = 0; const wireD: number[] = [], Fs: number[] = [], lens: number[] = [];
const target = (t: number) => { const F = Fat(t); return Math.sign(F) * 30 * Math.tanh(Math.abs(F) / 44 / 6); };
// the push stays while current flows; when the switch opens the wire falls back
for (let f = 0; f < NF; f++) {
  const t0 = f / FPS;
  for (let k = 0; k < 16; k++) { const t = t0 + (k / 16) / FPS; const w0 = 12; const a = -w0 * w0 * (d - target(t)) - 2 * 0.5 * w0 * v; v += a * DT; d += v * DT; }
  wireD.push(+d.toFixed(3)); Fs.push(+(Fat(t0)).toFixed(2)); lens.push(+lenAt(t0).toFixed(2));
}
/* ---- 2) the armature: stage 5 (no split ring) and 6-8 (split ring) ---- */
const nCoilsAt = (t: number) => (t >= T.coil3 ? 3 : t >= T.coil2 ? 2 : 1);
let th = 0, w = 0; const theta: number[] = [], omega: number[] = [], poleS: number[][] = [];
const audio: number[] = []; const comm: number[] = [];   // commutation moments
const DELTA = 0.45;
const sgn = (x: number) => (x > 0 ? 1 : x < 0 ? -1 : 0);
let prevSign: number[] = [1, 1, 1];
const N = Math.round(T.total / DT);
for (let i = 0; i < N; i++) {
  const t = i * DT;
  let on = false, mode = "off";
  if (t >= T.close5 && t < T.ring1) { on = curOnB(t); mode = "bare"; }
  else if (t >= T.ring1) { mode = "split"; on = curOnB(t); }
  const n = nCoilsAt(t);
  let tq = 0;
  if (on && mode === "bare") tq = -16 * Math.cos(th - DELTA);
  if (on && mode === "split") { let S = 0; for (let k = 0; k < n; k++) { const c0 = Math.cos(th - (k * Math.PI) / n); S += Math.sqrt(c0 * c0 + 0.03) - 0.17; } tq = -40 * S; }
  let a = tq - (mode === "bare" || t < T.close5 ? 1.6 : 0.5) * w - 0.2 * Math.abs(w) * w * (mode === "split" ? 1 : 0);
  if ((t >= T.open6 && t < T.coil2 + 0.3) || (t >= T.open7 && t < T.coil3 + 0.3) || (t >= T.open8 && t < T.close9)) a += -7 * w;   // the motor is stopped by hand before parts are added or merged
  if (Math.abs(w) > 0.02) a += -0.8 * sgn(w); else if (!on) { w = 0; a = 0; }
  w += a * DT; th += w * DT;
  if (mode === "split" && on) for (let k = 0; k < n; k++) { const s = sgn(Math.cos(th - (k * Math.PI) / n)); if (s !== prevSign[k]) { comm.push(+t.toFixed(4)); prevSign[k] = s; } }
  if (i % 16 === 0) { theta.push(+th.toFixed(4)); omega.push(+w.toFixed(4)); }
  audio.push(+w.toFixed(3));
}
fs.writeFileSync("src/dc/sim.json", JSON.stringify({ wireD, F: Fs, len: lens, theta: theta.slice(0, NF), omega: omega.slice(0, NF) }));
fs.mkdirSync("work", { recursive: true });
fs.writeFileSync("work/audio_sim.json", JSON.stringify({ dt: DT, omega: audio, comm, T, FPS, ARR1, ARR2, ARR3, ARR4, ARRB, CLOSES, OPENS, PULSES }));
const rest = (a: number, b: number) => theta[Math.round(b * FPS)];
console.log("frames", NF, "theta@61.5s", theta[Math.round(T.ring1 * FPS)-5].toFixed(3), "(eq -1.12 = -pi/2+0.45)", "w terminal 1coil", omega[Math.round(T.open6*FPS-15)], "2coil", omega[Math.round(T.open7*FPS-15)], "3coil", omega[Math.round(T.fadeEnd[0]*FPS-15)], "stop1", omega[Math.round((T.coil2-0.2) * FPS)], "stop2", omega[Math.round((T.coil3-0.2) * FPS)], "commutations", comm.length);
