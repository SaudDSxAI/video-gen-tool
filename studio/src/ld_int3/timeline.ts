export const HOOK_END = 3.4;
export const LAND = { motor: 3.9, supply: 3.9, l298: 3.9, bb: 3.9, esp: 3.9 };   // everything lands together
export const WIRE0 = 5.3, WIRE1 = 6.7;                                           // every wire draws together
export const RUN0 = 7.8;         // power on: motor starts
export const ENC0 = 8.9, ENC1 = 10.2;   // encoder close-up (kept about as long as the loud motor sound)
export const POLL0 = 17.6, POLL1 = 24.2;
export const ZOOM0 = 26.0, SHIELD0 = 28.4, CHIP0 = 29.2;
export const INT0 = 32.6, PRIO0 = 44.0, END0 = 51.0, TOTAL_END = 57.0;
// ---- real (video) time <-> picture time. The picture runs on its own clock t; the video clock T follows the voice script.
export const B_INT = [0, 3.4, 7.6, 12.7, 17.5, 20.3, 23.6, 26, 32.6, 33.6, 44, 51, 52.5, 54, 55.5, 57];
// aligned with the real voice (voice.wav starts at VOICE0; scene starts = word start + VOICE0 - 0.15)
export const VOICE0 = 0.3;
export const B_REAL = [0, 4.81, 12.97, 20.71, 26.79, 33.6, 39.5, 40.43, 49.49, 51.7, 63.67, 75.37, 77.45, 79.35, 83.65, 87.0];
export const TOTAL_REAL = B_REAL[B_REAL.length - 1];
const lin = (x: number, A: number[], B: number[]) => { let i = 0; while (i < A.length - 2 && x > A[i + 1]) i++; return B[i] + ((x - A[i]) / (A[i + 1] - A[i])) * (B[i + 1] - B[i]); };
export const tmap = (T: number) => lin(T, B_REAL, B_INT);   // video time -> picture time
export const tinv = (t: number) => lin(t, B_INT, B_REAL);   // picture time -> video time
export const T_HOOK = tinv(HOOK_END), T_RUN = tinv(RUN0);
// wheel angle (rad) on the VIDEO clock: spins in the hook, stands still, starts at power-on and ramps up to full speed.
export const OMEGA = 4.8;        // rad/s at full speed (wheel)
export const MAG_RATIO = 5.2;    // magnet turns 5.2x the wheel (gear ratio of this model)
export const PULSES_PER_REV = 4; // 4 pulses per magnet turn on sensor A
export const wheelAngleT = (T: number) => {
  if (T < 0.2) return 0;
  if (T < T_HOOK) return (T - 0.2) * OMEGA;
  if (T < T_RUN) return 0;
  const T1 = Math.min(T - T_RUN, 1.4); const s = T1 / 1.4; const ramped = OMEGA * 1.4 * (s ** 3 - s ** 4 / 2);
  return ramped + (T - T_RUN > 1.4 ? (T - T_RUN - 1.4) * OMEGA : 0);
};
export const PULSE_T: number[] = (() => {
  const out: number[] = []; const per = (2 * Math.PI) / PULSES_PER_REV; const step = 1 / 600;
  const win = (a: number, b: number) => { let prev = Math.floor((wheelAngleT(a) * MAG_RATIO) / per); for (let t = a + step; t < b; t += step) { const k = Math.floor((wheelAngleT(t) * MAG_RATIO) / per); if (k > prev) { out.push(t); prev = k; } } };
  win(0.2, T_HOOK); win(T_RUN, TOTAL_REAL);
  return out;
})();
export const pulseCount = (T: number) => { let n = 0; for (const p of PULSE_T) if (p >= T_RUN && p <= T) n++; return n; };
// the loud motor sound (4.05 s, plays once, no loop) + loud ticks happen only here
export const FULL0 = T_RUN - 0.1, FULL1 = FULL0 + 4.05;
