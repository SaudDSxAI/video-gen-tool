/* Part 2 layout: every part on ONE wooden slab + every wire (real project wiring).
   World units = mm, slab top face at y = 0, x right, z toward the viewer. */
export type V = [number, number, number];
export type End = { p: V; dir: V; kind: "m" | "f" | "s" };   // m = dupont male into a female header/hole, f = dupont female on a pin, s = screw terminal
export type Tag = { text: string; at: V; dx?: number; dy?: number; col?: string };
export type WireDef = { id: string; color: string; r: number; a: End; b: End; mid: V[]; stage: 1 | 2 | 3 | 4; t0: number; t1: number; tag?: Tag; dev?: number };

export const SLAB = { w: 340, d: 370, cz: -62 };
export const UP: V = [0, 1, 0], DOWN: V = [0, -1, 0], PX: V = [1, 0, 0], NX: V = [-1, 0, 0], PZ: V = [0, 0, 1], NZ: V = [0, 0, -1];

/* ---- where everything stands ---- */
export const ARD = { x: 16, z: -95 };
export const BB = { x: 16, z: -170, h: 8.5, w: 82.5, d: 55 };
export const RELAY = { x: 0, z: -10 };           // rotated 180 deg (terminals face the lights)
export const MQ2 = { x: -85, z: -165 };
export const DHT = { x: 100, z: -175 };
export const BH = { x: -120, z: -205 };
export const AC = { x: 140, z: -20 };
export const DEV_Z = 90;
export const DEV_X = (j: number) => -140 + 40 * j;     // j = 0..7 (left to right)

/* device j (left to right) -> relay channel c (0 = IN1) */
export type Dev = { j: number; c: number; kind: "bulb" | "fan"; color?: string; tint?: number; name: string; pin: string; tag: string; s: number };
const D: Omit<Dev, "j">[] = [
  { c: 7, kind: "bulb", color: "#9FD0FF", tint: 0.35, name: "DARK", pin: "D2", tag: "#9FD0FF", s: 0.42 },
  { c: 6, kind: "bulb", color: "#FF8A1F", tint: 0.5, name: "HEAT", pin: "D3", tag: "#FFB02E", s: 0.42 },
  { c: 5, kind: "bulb", color: "#FFD21F", tint: 0.55, name: "SMOKE", pin: "D4", tag: "#FFD21F", s: 0.42 },
  { c: 4, kind: "bulb", name: "BULB 4", pin: "D5", tag: "#FFE2A8", s: 0.42 },
  { c: 3, kind: "bulb", name: "BULB 3", pin: "D7", tag: "#FFE2A8", s: 0.42 },
  { c: 2, kind: "bulb", name: "BULB 2", pin: "D6", tag: "#FFE2A8", s: 0.42 },
  { c: 1, kind: "bulb", name: "BULB 1", pin: "D9", tag: "#FFE2A8", s: 0.42 },
  { c: 0, kind: "fan", name: "FAN", pin: "D8", tag: "#C9CCD2", s: 0.3 },
];
export const DEVS: Dev[] = D.map((d, j) => ({ ...d, j }));
export const DEV_LAND = (j: number) => 2.3 + 0.17 * j;

/* ---- Arduino header pins (world) ---- */
const AH = 10.05;
const topPin = (xl: number): V => [ARD.x + xl, AH, ARD.z - 25.2];
const botPin = (xl: number): V => [ARD.x + xl, AH, ARD.z + 25.2];
export const P5V = topPin(-2.88), P3V3 = topPin(-0.34), PGND_T = topPin(-5.42);
export const PA0 = topPin(-18.8), PA4 = topPin(-28.96), PA5 = topPin(-31.5);
export const DPIN: Record<number, V> = { 2: botPin(-27.62), 3: botPin(-25.08), 4: botPin(-22.54), 5: botPin(-20), 6: botPin(-17.46), 7: botPin(-14.92), 8: botPin(-7.5), 9: botPin(-4.96), 11: botPin(0.12) };
export const PGND_B = botPin(7.74);

/* ---- relay (rotated 180 deg about Y at (0,-10)): header on the top edge, screws on the bottom edge ---- */
const rhx = -11.43, rhz = 21.53;
export const INPIN = (k: number): V => [-(rhx + 2.54 * k), 9.8, RELAY.z - rhz];   // k = 0 GND, 1..8 IN1..IN8, 9 VCC
const xb = (c: number) => -46.8 + 30.87 * Math.floor(c / 2);
/* unrotated order left to right inside a block: NC COM NO */
const scr = (c: number, which: 0 | 1 | 2): V => {
  const odd = c % 2 === 1; const base = odd ? [2.5, 7.4, 12.4] : [-12.4, -7.4, -2.5];
  return [-(xb(c) + base[which]), 12.4, RELAY.z + 19.0];
};
export const COM = (c: number) => scr(c, 1), NO = (c: number) => scr(c, 2);

/* ---- breadboard power rails (bottom edge, facing the Arduino) ---- */
const RZP = BB.z + 23.3, RZM = BB.z + 25.84;       // + row , - row
const rx = (k: number) => -22.7 + 2.54 * k;
const bbP = (k: number): V => [rx(k), BB.h, RZP], bbM = (k: number): V => [rx(k), BB.h, RZM];

/* ---- sensor pins ---- */
const mq = (i: number): V => [MQ2.x + 24.5, 1.6 + 0.7, MQ2.z + [-3.8, -1.3, 1.2, 3.7][i]];          // VCC GND DO AO
const dht = (i: number): V => [DHT.x + [-2.54, 0, 2.54][i], 1.6 + 1.25, DHT.z + 28.8];               // VCC DATA GND
const bh = (i: number): V => [BH.x + (i - 2) * 2.54, 11.6, BH.z + 8.1];                              // VCC GND SCL SDA ADDR

/* ---- devices (holder screws / fan entry) ---- */
export const devLive = (j: number): V => (DEVS[j].kind === "fan" ? [DEV_X(j) - 6, 3.2, DEV_Z - 18] : [DEV_X(j), 3.9, DEV_Z - 33 * 0.42]);
export const devNeut = (j: number): V => (DEVS[j].kind === "fan" ? [DEV_X(j) + 6, 3.2, DEV_Z + 18] : [DEV_X(j), 3.9, DEV_Z + 33 * 0.42]);

const RED = "#E8352B", BLK = "#23252B", WHT = "#F2F2F2", LIVE = "#FF8A1F", NEUT = "#2F7BFF";
const INCOL = ["#4FE3B5", "#F5D032", "#FF7FB0", "#3EA6FF", "#FFA24A", "#E15BFF", "#A6E22E", "#FF7A7A"];
const m = (p: V, dir: V = UP): End => ({ p, dir, kind: "m" });
const f = (p: V, dir: V = UP): End => ({ p, dir, kind: "f" });
const s = (p: V, dir: V = UP): End => ({ p, dir, kind: "s" });

export const WIRES: WireDef[] = [];
let _t = 4.0;
export const STAGE: Record<number, [number, number]> = {};
const KS: Record<number, number> = { 1: 0.38, 2: 0.45, 3: 0.32, 4: 0.36 };
const add = (w: Omit<WireDef, "t0" | "t1"> & { dur: number; gap?: number }) => { const k = KS[w.stage]; const t0 = _t; const dur = w.dur * k; _t += dur + (w.gap ?? 0.12) * k; const { dur: _d, gap: _g, ...rest } = w; WIRES.push({ ...rest, t0, t1: t0 + dur }); };

/* ===== stage 1: POWER (12.0 s ->) ===== */
add({ id: "p5", color: RED, r: 0.8, a: m(P5V), b: m(bbP(14)), mid: [[P5V[0], 13, -127], [rx(14), 13, -138]], stage: 1, dur: 0.7, tag: { text: "5V", at: [P5V[0] + 8, 14, -131], col: "#FF5A4A" } });
add({ id: "pg", color: BLK, r: 0.8, a: m(PGND_T), b: m(bbM(13)), mid: [[PGND_T[0], 12, -127], [rx(13), 12, -137]], stage: 1, dur: 0.7, tag: { text: "GND", at: [PGND_T[0] - 12, 14, -131], col: "#C9CCD2" } });
add({ id: "mqv", color: RED, r: 0.8, a: f(mq(0), PX), b: m(bbP(2)), mid: [[MQ2.x + 36, 3, MQ2.z - 4.8], [rx(2) - 6, 3, MQ2.z - 4.8], [rx(2), 13, -150]], stage: 1, dur: 0.7 });
add({ id: "mqg", color: BLK, r: 0.8, a: f(mq(1), PX), b: m(bbM(1)), mid: [[MQ2.x + 33, 3, MQ2.z - 2.3], [rx(1) - 9, 3, MQ2.z - 2.3], [rx(1), 12, -150]], stage: 1, dur: 0.7 });
add({ id: "dhv", color: RED, r: 0.8, a: f(dht(0), PZ), b: m(bbP(28)), mid: [[DHT.x - 2.54, 3, DHT.z + 40], [DHT.x - 2.54 - 8, 3, -137], [rx(28) + 8, 3, -137], [rx(28), 13, -150]], stage: 1, dur: 0.7 });
add({ id: "dhg", color: BLK, r: 0.8, a: f(dht(2), PZ), b: m(bbM(27)), mid: [[DHT.x + 2.54, 10, DHT.z + 40], [DHT.x + 2.54 - 6, 12, -133], [rx(27) + 10, 12, -134], [rx(27), 12, -140]], stage: 1, dur: 0.7 });
add({ id: "bhg", color: BLK, r: 0.8, a: f(bh(1)), b: m(bbM(3)), mid: [[bh(1)[0] - 4, 14, bh(1)[2] + 6], [bh(1)[0] - 4, 3, -140], [rx(3) - 6, 3, -139.5], [rx(3), 12, -141]], stage: 1, dur: 0.8 });
add({ id: "rv", color: RED, r: 0.8, a: m(bbP(4)), b: f(INPIN(9)), mid: [[rx(4), 14, -151], [-27, 12, -148], [-27, 3, -90], [-27, 3, -48], [INPIN(9)[0] - 8, 12, -38]], stage: 1, dur: 1.0, tag: { text: "relay 5V", at: [-34, 8, -80], col: "#FF5A4A" } });
add({ id: "rg", color: BLK, r: 0.8, a: m(PGND_B), b: f(INPIN(0)), mid: [[PGND_B[0] + 3, 13, -62], [INPIN(0)[0] + 6, 11, -42]], stage: 1, dur: 0.6, tag: { text: "relay GND", at: [PGND_B[0] + 12, 14, -52], col: "#C9CCD2" } });

/* ===== stage 2: SENSOR SIGNALS ===== */
STAGE[1] = [4.0, _t]; _t += 0.3; STAGE[2] = [_t, 0];
add({ id: "ao", color: "#FF6A3C", r: 0.8, a: f(mq(3), PX), b: m(PA0), mid: [[MQ2.x + 36, 3, MQ2.z + 3.7], [-55, 3, MQ2.z + 12], [-55, 3, -136], [PA0[0], 4, -136], [PA0[0], 12, -126]], stage: 2, dur: 0.9, tag: { text: "AO → A0", at: [-48, 6, -184], col: "#FF8A5C" } });
add({ id: "scl", color: "#B26CFF", r: 0.8, a: f(bh(2)), b: m(PA5), mid: [[bh(2)[0], 14, bh(2)[2] + 8], [bh(2)[0], 3, -128], [PA5[0] - 6, 3, -128], [PA5[0], 12, -124]], stage: 2, dur: 0.9, tag: { text: "SCL → A5", at: [-97, 6, -206], col: "#B26CFF" } });
add({ id: "sda", color: "#3EA6FF", r: 0.8, a: f(bh(3)), b: m(PA4), mid: [[bh(3)[0], 14, bh(3)[2] + 8], [bh(3)[0], 3, -132], [PA4[0] - 4, 3, -132], [PA4[0], 12, -124]], stage: 2, dur: 0.9, tag: { text: "SDA → A4", at: [-97, 6, -193], col: "#3EA6FF" } });
add({ id: "b33", color: WHT, r: 0.8, a: f(bh(0)), b: m(P3V3), mid: [[bh(0)[0] - 3, 15, bh(0)[2] + 6], [bh(0)[0] - 3, 3, -118], [-30, 3, -112], [10, 15, -112.5], [P3V3[0], 14, -118]], stage: 2, dur: 1.0, tag: { text: "BH1750 3V3", at: [-52, 6, -98], col: "#F2F2F2" } });
add({ id: "dd", color: "#F5D032", r: 0.8, a: f(dht(1), PZ), b: m(DPIN[11]), mid: [[DHT.x, 3, DHT.z + 40], [DHT.x, 3, -118], [78, 3, -112], [78, 14, -60], [DPIN[11][0] + 3, 14, -60]], stage: 2, dur: 1.1, tag: { text: "DATA → D11", at: [92, 6, -98], col: "#F5D032" } });

/* ===== stage 3: RELAY CONTROL, 8 wires D2..D9 -> IN1..IN8 ===== */
STAGE[2][1] = _t; _t += 0.3; STAGE[3] = [_t, 0];
const ctl: [number, number][] = [[8, 1], [9, 2], [6, 3], [7, 4], [5, 5], [4, 6], [3, 7], [2, 8]];   // [arduino pin, relay IN]
ctl.forEach(([dp, k], i) => {
  const a = DPIN[dp], b = INPIN(k); const ya = 12 + (i % 2);
  add({ id: `c${k}`, color: INCOL[k - 1], r: 0.7, a: m(a), b: f(b), mid: [[a[0] + (b[0] - a[0]) * 0.1, ya, -60], [a[0] + (b[0] - a[0]) * 0.9, ya - 1, -42]], stage: 3, dur: 0.55, gap: 0.12, dev: DEVS.findIndex((d) => d.c === k - 1) });
});

/* ===== stage 4: LIVE POWER 220 V ===== */
STAGE[3][1] = _t; _t += 0.3; STAGE[4] = [_t, 0];
const LC = [AC.x - 8.5, 13, AC.z] as V, NC = [AC.x + 8.5, 13, AC.z] as V;
add({ id: "L", color: LIVE, r: 1.3, a: s(LC), b: s(COM(0)), mid: [[LC[0] - 10, 19, AC.z + 4], [COM(0)[0] + 16, 19, 0]], stage: 4, dur: 0.9, tag: { text: "LIVE (L)", at: [96, 16, -8], col: LIVE } });
for (let c = 0; c < 7; c++) {
  const a = COM(c), b = COM(c + 1); const mx = (a[0] + b[0]) / 2;
  add({ id: `com${c}`, color: LIVE, r: 1.1, a: s(a), b: s(b), mid: [[mx, 19.5, a[2] + 2]], stage: 4, dur: 0.3, gap: 0.05 });
}
DEVS.slice().reverse().forEach((d, i) => {   // fan first (nearest the AC box), then leftwards
  const a = NO(d.c), b = devLive(d.j); const xd = b[0];
  add({ id: `no${d.c}`, color: LIVE, r: 1.1, a: s(a), b: s(b), mid: [[a[0], 8, 21], [a[0] + (xd - a[0]) * 0.3, 2.8, 38], [a[0] + (xd - a[0]) * 0.75, 2.8, 58], [xd, 8, b[2] - 5]], stage: 4, dur: 0.5, gap: 0.1, dev: d.j, tag: i === 0 ? { text: "NO → lamp", at: [(a[0] + b[0]) / 2 + 12, 6, 40], col: LIVE } : undefined });
});
add({ id: "N", color: NEUT, r: 1.3, a: s(NC), b: s(devNeut(7)), mid: [[NC[0] + 10, 19, AC.z + 10], [NC[0] + 10, 3, 40], [NC[0] + 10, 3, 100], [devNeut(7)[0] + 12, 3, devNeut(7)[2] + 3]], stage: 4, dur: 0.9, tag: { text: "NEUTRAL (N)", at: [AC.x - 14, 8, 62], col: "#5C9BFF" } });
for (let j = 7; j > 0; j--) {
  const a = devNeut(j), b = devNeut(j - 1); const mx = (a[0] + b[0]) / 2;
  add({ id: `n${j}`, color: NEUT, r: 1.1, a: s(a), b: s(b), mid: [[mx, 8.5, a[2] + 3]], stage: 4, dur: 0.3, gap: 0.05 });
}
STAGE[4][1] = _t;
export const WIRES_END = _t;
