/* ONE timeline for picture, simulation and sound (seconds). Same numbers are used by Reel.tsx, sim.ts and the sound maker. */
export const FPS = 30;
export const SPEED = 330;   // mm/s of the moving charges (x2 when there are 4 cells)
export const ARR1 = 0.73, ARR2 = 1.82, ARR3 = 0.36, ARR4 = 0.8, ARRB = 0.54;   // seconds the current front needs from the battery to the wire / the coil / the brushes
export const T = {
  total: 112.8,
  title: [0.5, 3.2] as [number, number],
  magN: 4.2, magS: 4.9, field: 5.5,
  bat: 7.0, sw: 7.7, postA: 8.4, postB: 8.9, wire: 9.4,
  red1: 10.7, red2: 11.4, blk: 12.1,
  close1: 13.8, open1: 23.2,           // first group of switch flicks (current +, wire is pushed UP)
  swap1: 23.7, close2: 25.6, open2: 33.8,   // second group (wires swapped, wire is pushed DOWN)
  swap2: 34.6, cells: [36.5, 37.1] as [number, number], close3: 38.5,
  magGrow: [41.3, 42.9] as [number, number],
  open3: 46.3, wireOut: [46.9, 47.7] as [number, number], block: 48.4, coil: 49.2, rewire: [52.3, 53.1] as [number, number],
  close4: 54.5,
  turns: [[54.5, 1], [58.0, 3], [61.5, 7], [65.0, 14]] as [number, number][],
  open4: 68.4, fadeOut: [68.8, 69.4], fadeIn: [69.8, 70.4],
  brgL: 70.8, brgR: 71.2, arm: 71.9, brush: 72.6, wireB: [73.1, 73.8] as [number, number],
  close5: 75.2, still5: 79.2,
  ring1: 81.6,
  open6: 88.4,
  coil2: 89.6, ring2: 90.4, close7: 91.6,
  open7: 94.0,
  coil3: 94.4, ring3: 95.2, close8: 96.2,
  open8: 99.6, merge: [100.2, 103.6] as [number, number], close9: 104.0, open9: 110.6,
  fadeEnd: [110.8, 112.8],
};
/** every switch flick: close time (contact), open time, sign of the current in the straight wire, seconds the current front needs to reach the wire/coil/brushes */
export const PULSES: { c: number; o: number; I: number; arr: number; k: string }[] = [
  { c: 13.8, o: 17.9, I: 1, arr: ARR1, k: "A" }, { c: 20.6, o: 23.2, I: 1, arr: ARR1, k: "A" },
  { c: 25.6, o: 29.0, I: -1, arr: ARR2, k: "A" }, { c: 30.2, o: 33.8, I: -1, arr: ARR2, k: "A" },
  { c: 38.5, o: 46.3, I: 2, arr: ARR3, k: "A" },
  { c: 54.5, o: 68.4, I: 1, arr: ARR4, k: "C" },
  { c: 75.2, o: 80.4, I: 1, arr: ARRB, k: "B" }, { c: 82.6, o: 88.4, I: 1, arr: ARRB, k: "B" },
  { c: 91.6, o: 94.0, I: 1, arr: ARRB, k: "B" }, { c: 96.2, o: 99.6, I: 1, arr: ARRB, k: "B" }, { c: 104.0, o: 110.6, I: 1, arr: ARRB, k: "B" },
];
export const NF = Math.round(T.total * FPS);
export const ease = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
/** number of AA cells (2 then 4) */
export const cellsAt = (t: number) => (t >= T.cells[1] ? 4 : t >= T.cells[0] ? 3 : 2);
/** which stage of the motor build: 5 = bare coil, 6 = 1 coil split ring, 7 = 2 coils, 8 = 3 coils */
export const coilsAt = (t: number) => (t >= T.coil3 ? 3 : t >= T.coil2 ? 2 : 1);
export const ringN = (t: number) => (t >= T.ring3 ? 3 : t >= T.ring2 ? 2 : t >= T.ring1 ? 1 : 0);
/** coil turns shown in the coil stage (fractional while a turn is growing) */
export const turnsAt = (t: number) => {
  let shown = clamp01((t - (T.coil + 0.3)) / 2.4);          // the first turn is wound by hand, no current yet
  if (t < T.close4) return shown;
  for (let i = 1; i < T.turns.length; i++) {
    const [t0, n] = T.turns[i]; const prev = T.turns[i - 1][1];
    if (t >= t0) { const k = n - prev; shown = prev + k * clamp01((t - t0) / (0.28 * k + 0.35)); }
  }
  return Math.max(shown, 1);
};
/** switch: the click (contact) is at the event time. Closing: blade travels in the 0.3 s BEFORE the click. Opening: blade leaves in the 0.3 s AFTER the click. */
export const CLOSES = PULSES.map((p) => p.c);
export const OPENS = PULSES.map((p) => p.o);
const EV: [number, number][] = [...CLOSES.map((x) => [x, 1] as [number, number]), ...OPENS.map((x) => [x, 0] as [number, number])].sort((a, b) => a[0] - b[0]);
export const swClosed = (t: number) => {
  let val = 0;
  for (const [te, to] of EV) { const s0 = to === 1 ? te - 0.3 : te; if (t < s0) break; const p = ease((t - s0) / 0.3); val = to === 1 ? p : 1 - p; }
  return val;
};
export const swOn = (t: number) => { let on = false; for (const [te, to] of EV) if (t >= te) on = to === 1; return on; };
export const lastClose = (t: number) => { let c = -1; for (const x of CLOSES) if (t >= x) c = x; return c; };
/** current has reached the brushes (stage B) */
export const curOnB = (t: number) => swOn(t) && t >= lastClose(t) + ARRB;
export const pulseAt = (t: number) => { let r = null as null | typeof PULSES[0]; for (const p of PULSES) if (t >= p.c && t < p.o) r = p; return r; };
export const SWAPD = 0.9;
export const swapAt = (t: number) => (t < T.swap1 ? 0 : t < T.swap1 + SWAPD ? ease((t - T.swap1) / SWAPD) : t < T.swap2 ? 1 : t < T.swap2 + SWAPD ? 1 - ease((t - T.swap2) / SWAPD) : 0);
