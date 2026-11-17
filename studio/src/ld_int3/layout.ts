import { T, AX, BBH, ESP_PIN_Z0, L_W, L_D } from "./Parts3Dconst";
import { WIRE0, WIRE1 } from "./timeline";
export type V = [number, number, number];
export type End = { p: V; dir: V; kind: "f" | "m" | "s" };
export type WireDef = { id: string; color: string; r: number; a: End; b: End; mid: V[]; t0: number; t1: number; stage: "P" | "C" | "E" | "G"; tag?: { text: string; at: V; col: string } };

export const SLAB = { w: 330, d: 450, cz: -75 };
export const MOTOR = { x: -75, z: -190 };                  // bracket plate position, shaft axis along +x
export const SUPPLY = { x: 108, z: -228 };
export const L298 = { x: 50, z: -120, y: 5 };                // pcb bottom at y = 5 (brass standoffs)
export const BB = { x: 0, z: 40 };
export const ESP = { x: 0, z: BB.z + 1.27, y: BBH + 2.5 };    // board frame origin (pcb bottom), yaw +90 deg

export const HOLE_Z = BB.z - 13.97;                         // free hole beside the right-hand pin row of the ESP32
export const RAIL_P = BB.z - 25.84, RAIL_N = BB.z - 23.3;   // + rail (outer), - rail (inner), on the -z side
const pinX = (i: number) => ESP_PIN_Z0 + i * 2.54;          // x of ESP32 right-hand pin i (0..14)
export const PIN = { D23: pinX(0), D22: pinX(1), D21: pinX(4), D19: pinX(5), D18: pinX(6), GND: pinX(13), V33: pinX(14) };

const ty = L298.y + T;                                      // l298n pcb top
const l = (x: number, z: number) => [L298.x + x, L298.z + z] as const;
const HY = BBH + 0.2;
const holeEnd = (x: number, z: number): End => ({ p: [x, HY, z], dir: [0, 1, 0], kind: "m" });
const terminal = (x: number, z: number, dir: V): End => ({ p: [x, ty + 4.4, z], dir, kind: "s" });
const header = (i: number): End => { const [x, z] = l(1.27 + i * 2.54, 19.6); return { p: [x, ty + 8.8, z], dir: [0, 1, 0], kind: "f" }; };

const MCON_X = MOTOR.x - 70.6, MCON_Y = AX - 4.5, MCON_Z = MOTOR.z + 11.2;
const cabEnd = (k: number): End => ({ p: [MCON_X - 2.2 + k * 0.88, MCON_Y - 6.0, MCON_Z + 0.6], dir: [0, -1, 0.3], kind: "s" });
export const WIRE_R = 1.0;

const [o1x, o1z] = l(-23.1, -1.6 - 2.54), [o2x, o2z] = l(-23.1, -1.6 + 2.54);
const [p12x, p12z] = l(-10.5 - 5.08, 21.8), [pgx, pgz] = l(-10.5, 21.8);
export const WIRES: WireDef[] = [
  // ---- stage P : power
  { id: "sup+", color: "#D32F2F", r: WIRE_R * 1.15, stage: "P", t0: WIRE0, t1: WIRE1, a: { p: [SUPPLY.x + 9, 3.5, SUPPLY.z + 20.4], dir: [0, 0, 1], kind: "s" }, b: terminal(p12x, p12z, [0, 0, 1]),
    mid: [[SUPPLY.x + 9, 1.2, SUPPLY.z + 36], [92, 1.2, -170], [88, 1.2, -90], [60, 1.4, -80], [p12x + 2, 3, p12z + 14]], tag: { text: "12 V +", at: [SUPPLY.x + 12, 18, SUPPLY.z + 40], col: "#FF5A4D" } },
  { id: "sup-", color: "#17181B", r: WIRE_R * 1.15, stage: "P", t0: WIRE0, t1: WIRE1, a: { p: [SUPPLY.x - 9, 3.5, SUPPLY.z + 20.4], dir: [0, 0, 1], kind: "s" }, b: terminal(pgx - 0.8, pgz, [0, 0, 1]),
    mid: [[SUPPLY.x - 9, 1.2, SUPPLY.z + 38], [80, 1.2, -165], [76, 1.2, -88], [58, 1.4, -74], [pgx - 1, 3, pgz + 16]] },
  { id: "m1", color: "#D32F2F", r: WIRE_R, stage: "P", t0: WIRE0, t1: WIRE1, a: cabEnd(0), b: terminal(o1x, o1z, [-1, 0, 0]),
    mid: [[MCON_X - 4, 1.2, -150], [-110, 1.2, -128], [-60, 1.2, -126], [0, 1.2, -126], [o1x - 8, 3, o1z - 1]], tag: { text: "MOTOR POWER", at: [-30, 12, -140], col: "#FF5A4D" } },
  { id: "m2", color: "#F1F1EE", r: WIRE_R, stage: "P", t0: WIRE0, t1: WIRE1, a: cabEnd(5), b: terminal(o2x, o2z, [-1, 0, 0]),
    mid: [[MCON_X + 0, 1.2, -148], [-104, 1.2, -122], [-58, 1.2, -119], [2, 1.2, -118], [o2x - 8, 3, o2z + 1]] },
  // ---- stage C : control (ESP32 -> L298N)
  { id: "ena", color: "#F28A1D", r: WIRE_R, stage: "C", t0: WIRE0, t1: WIRE1, a: header(0), b: holeEnd(PIN.D23, HOLE_Z),
    mid: [[51.3, ty + 20, L298.z + 28], [44, 18, -60], [20, 17, -22], [PIN.D23 + 4, 14, 4], [PIN.D23, 14, HOLE_Z - 8]], tag: { text: "ENA · D23", at: [92, 22, -52], col: "#F28A1D" } },
  { id: "in1", color: "#8A4FD6", r: WIRE_R, stage: "C", t0: WIRE0, t1: WIRE1, a: header(1), b: holeEnd(PIN.D22, HOLE_Z),
    mid: [[53.8, ty + 22, L298.z + 30], [40, 21, -58], [14, 19, -20], [PIN.D22 + 6, 16, 6], [PIN.D22, 15, HOLE_Z - 8]], tag: { text: "IN1 · D22", at: [92, 22, -36], col: "#B98BF0" } },
  { id: "in2", color: "#9AA0A8", r: WIRE_R, stage: "C", t0: WIRE0, t1: WIRE1, a: header(2), b: holeEnd(PIN.D21, HOLE_Z),
    mid: [[56.3, ty + 24, L298.z + 32], [38, 23, -56], [8, 21, -18], [PIN.D21 + 6, 18, 8], [PIN.D21, 16, HOLE_Z - 8]], tag: { text: "IN2 · D21", at: [92, 22, -20], col: "#C9CED6" } },
  // ---- rails (power for the encoder)
  { id: "gnd", color: "#8A5A33", r: WIRE_R, stage: "G", t0: WIRE0, t1: WIRE1, a: holeEnd(PIN.GND, HOLE_Z), b: holeEnd(PIN.GND, RAIL_N), mid: [[PIN.GND, 12, HOLE_Z - 3], [PIN.GND, 12, RAIL_N + 3]] },
  { id: "v33", color: "#D32F2F", r: WIRE_R, stage: "G", t0: WIRE0, t1: WIRE1, a: holeEnd(PIN.V33, HOLE_Z), b: holeEnd(PIN.V33, RAIL_P), mid: [[PIN.V33, 13.5, HOLE_Z - 4], [PIN.V33, 13.5, RAIL_P + 4]] },
  // ---- stage E : encoder
  { id: "ea", color: "#F2C230", r: WIRE_R, stage: "E", t0: WIRE0, t1: WIRE1, a: cabEnd(2), b: holeEnd(PIN.D19, HOLE_Z),
    mid: [[MCON_X + 1, 1.2, -140], [-100, 1.2, -80], [-70, 1.2, -30], [PIN.D19 - 24, 5, -6], [PIN.D19 - 4, 12, 6], [PIN.D19, 13, HOLE_Z - 6]], tag: { text: "ENCODER A · D19", at: [-112, 14, -52], col: "#F2C230" } },
  { id: "eb", color: "#2EAF5B", r: WIRE_R, stage: "E", t0: WIRE0, t1: WIRE1, a: cabEnd(3), b: holeEnd(PIN.D18, HOLE_Z),
    mid: [[MCON_X + 2, 1.2, -138], [-96, 1.2, -78], [-66, 1.2, -28], [PIN.D18 - 20, 5, -4], [PIN.D18 - 3, 11, 8], [PIN.D18, 12, HOLE_Z - 6]], tag: { text: "ENCODER B · D18", at: [-112, 14, -30], col: "#4FD17E" } },
  { id: "evcc", color: "#2F6FDB", r: WIRE_R, stage: "E", t0: WIRE0, t1: WIRE1, a: cabEnd(4), b: { p: [27.94, HY, RAIL_P], dir: [0, 1, 0], kind: "m" },
    mid: [[MCON_X + 3, 1.2, -136], [-92, 1.2, -76], [-30, 1.2, -50], [20, 1.2, -18], [27.94, 9, RAIL_P - 8]], tag: { text: "ENCODER POWER (example)", at: [75, 12, 12], col: "#6C9BFF" } },
  { id: "egnd", color: "#2A2D33", r: WIRE_R, stage: "E", t0: WIRE0, t1: WIRE1, a: cabEnd(1), b: { p: [25.4, HY, RAIL_N], dir: [0, 1, 0], kind: "m" },
    mid: [[MCON_X - 1, 1.2, -134], [-88, 1.2, -72], [-26, 1.2, -46], [18, 1.2, -14], [25.4, 8, RAIL_N - 6]] },
  { id: "cgnd", color: "#E8709F", r: WIRE_R, stage: "G", t0: WIRE0, t1: WIRE1, a: terminal(pgx + 0.8, pgz, [0, 0, 1]), b: { p: [22.86, HY, RAIL_N], dir: [0, 1, 0], kind: "m" },
    mid: [[pgx + 1, 3, pgz + 12], [pgx + 2, 1.4, -70], [30, 1.4, -44], [23, 8, RAIL_N - 10]], tag: { text: "COMMON GND", at: [128, 14, -96], col: "#C9CED6" } },
];
export const STAGE_T: Record<string, [number, number]> = { P: [6.4, 8.8], C: [8.9, 10.3], G: [10.2, 10.9], E: [10.9, 12.4] };
