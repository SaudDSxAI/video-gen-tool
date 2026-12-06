import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Env } from "./Hopper3";
import { woodTex } from "../feeder_auger/Auger";
import { Esp32Labelled } from "../feeder_auger/Esp32Pins";
import { Drv8825 } from "../feeder_auger/Drv8825";
import { Mp1584Real } from "../feeder_auger/Mp1584Real";
import { Ip2326Charger } from "../feeder_auger/Ip2326Charger";
import { Holder3S18650, HolderCell } from "../feeder_auger/Holder3S18650";
import { loadFonts } from "../ld_p004/common";
loadFonts();

export const P3_SECONDS = 47.6;
const FPS = 30;
type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

const RB: React.FC<{ p: V3; s: V3; r?: number; c?: string; m?: number; rough?: number }> = ({ p, s, r = 0.5, c = "#ddd", m = 0, rough = 0.5 }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.max(0.05, Math.min(r, Math.min(...s) / 2 - 0.02))), [s[0], s[1], s[2], r]);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial color={c} metalness={m} roughness={rough} /></mesh>;
};
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; m?: number; rough?: number; rot?: V3; seg?: number }> = ({ p, r, h, c, m = 0, rough = 0.5, rot = [0, 0, 0], seg = 40 }) => (
  <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r, r, h, seg]} /><meshStandardMaterial color={c} metalness={m} roughness={rough} /></mesh>
);

/* ---------- layout (mm, wood floor top = y 0, x right, z toward the camera). Footprints do not overlap. ---------- */
const ESP_C: [number, number] = [-40, -48];     // rotated -90 deg: USB right, antenna left, pin rows front/back
const DRV_C: [number, number] = [30, -48];
const MP_C: [number, number] = [-5, -12];
const HOL_C: [number, number] = [-72, 45];
const BMS_C: [number, number] = [-5, 45];
const CHG_C: [number, number] = [104, 50];
const ESP_Y = 10.8, PADY = 18.6;                   // boards plug into female sockets on a perfboard (standoffs)
const HX = 127, HZ = 92, WALL = 25;

const espPin = (right: boolean, k: number): V3 => [ESP_C[0] + 15.75 - 2.54 * k, PADY, ESP_C[1] + (right ? 12.7 : -12.7)];
const drvPin = (right: boolean, k: number): V3 => [DRV_C[0] + (right ? 6.53 : -6.62), PADY, DRV_C[1] - 9.11 + 2.54 * k];
const mpPad = (inp: boolean, plus: boolean): V3 => [MP_C[0] + (inp ? 8.9 : -9.55), 3.8, MP_C[1] + (plus ? -5.55 : 5.8)];
const bmsPad = (n: "B-" | "B1" | "B2" | "B+" | "P+" | "P-"): V3 => {
  const m: Record<string, [number, number]> = { "B-": [-11, 27], B1: [-11, 39], B2: [-11, 51], "B+": [-11, 63], "P+": [1, 35], "P-": [1, 55] };
  return [BMS_C[0] + m[n][0] + 5, 4.2, m[n][1]];
};
const HOLX = { L: HOL_C[0] - 38.1, R: HOL_C[0] + 38.1 };
const holZ = (i: number) => HOL_C[1] + (i - 1) * 20.2;
const chgPad = (plus: boolean): V3 => [CHG_C[0] - 13.8, 3.8, CHG_C[1] - 8.65 + (plus ? 3.3 : 11.0)];

/* ---------- BMS (generic board, no photo yet) ---------- */
const Bms: React.FC = () => {
  const tx = useMemo(() => {
    const K = 30, c = document.createElement("canvas"); c.width = 50 * K; c.height = 16 * K; const g = c.getContext("2d")!;
    g.fillStyle = "#e6e8ea"; g.font = `bold ${1.7 * K}px Arial`; g.textAlign = "center"; g.textBaseline = "middle";
    ["B-", "B1", "B2", "B+"].forEach((s, i) => g.fillText(s, (7 + i * 12) * K, 11.3 * K));
    g.fillText("P+", 15 * K, 4.8 * K); g.fillText("P-", 35 * K, 4.8 * K);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (<group>
    <RB p={[0, 0.8, 0]} s={[50, 1.6, 16]} r={0.4} c="#1e7f4c" rough={0.45} />
    <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[50, 16]} /><meshBasicMaterial map={tx} transparent toneMapped={false} /></mesh>
    {[-8, 0, 8].map((x, i) => <RB key={i} p={[x, 2.4, -1]} s={[5, 1.6, 4]} r={0.3} c="#17181a" />)}
    {[-16, 16].map((x, i) => <RB key={i} p={[x, 2.2, -1]} s={[3, 1.2, 3]} r={0.3} c="#2b2b2b" />)}
    {[-18, -6, 6, 18].map((x, i) => <RB key={i} p={[x, 1.7, 6]} s={[4, 0.3, 3.2]} r={0.1} c="#d4af37" m={1} rough={0.3} />)}
    {[-10, 10].map((x, i) => <RB key={i} p={[x, 1.7, -6]} s={[4, 0.3, 3.2]} r={0.1} c="#d4af37" m={1} rough={0.3} />)}
  </group>);
};

/* ---------- wires (real connections, see wiring_table.md): straight runs, rounded corners ---------- */
const BK = "#141414", RD = "#d33a30", YL = "#e8c33a", OR = "#e5822c", GN = "#2e9d4f", BL = "#2a6fdb", WH = "#f0efed", PU = "#9b6bd6";
type Wire = { pts: V3[]; c: string; r: number; t0: number };
const rt = (a: V3, mid: [number, number][], b: V3, y: number): V3[] => [a, [a[0], y, a[2]], ...mid.map(([x, z]) => [x, y, z] as V3), [b[0], y, b[2]], b];
const fillet = (raw: V3[], rad: number) => {
  const p = raw.map((v) => new THREE.Vector3(...v)).filter((v, i, arr) => i === 0 || v.distanceTo(arr[i - 1]) > 0.01);
  const path = new THREE.CurvePath<THREE.Vector3>(); let cur = p[0].clone();
  for (let i = 1; i < p.length - 1; i++) {
    const d1 = p[i].clone().sub(p[i - 1]), d2 = p[i + 1].clone().sub(p[i]);
    const r1 = Math.min(rad, d1.length() / 2), r2 = Math.min(rad, d2.length() / 2);
    const en = p[i].clone().sub(d1.normalize().multiplyScalar(r1)), ex = p[i].clone().add(d2.normalize().multiplyScalar(r2));
    path.add(new THREE.LineCurve3(cur, en)); path.add(new THREE.QuadraticBezierCurve3(en, p[i].clone(), ex)); cur = ex;
  }
  path.add(new THREE.LineCurve3(cur, p[p.length - 1])); return path;
};
const MX = [70, 73, 76, 79];
const WS: Wire[] = [
  // stop 1: cells -> protection board taps
  { c: RD, r: 1.3, t0: 33.5, pts: rt([HOLX.R, 6, holZ(2)], [[-20, holZ(2)], [-20, bmsPad("B+")[2]]], bmsPad("B+"), 8) },
  { c: OR, r: 0.8, t0: 33.8, pts: rt([HOLX.R, 6, holZ(1)], [[-24, holZ(1)], [-24, bmsPad("B1")[2]]], bmsPad("B1"), 8) },
  { c: BK, r: 1.0, t0: 34.1, pts: rt([HOLX.L, 6, holZ(0)], [[HOLX.L, 35], [-14, 35], [-14, bmsPad("B-")[2]]], bmsPad("B-"), 28) },
  { c: YL, r: 0.8, t0: 34.4, pts: rt([HOLX.L, 6, holZ(2)], [[HOLX.L, 55], [-12, 55], [-12, bmsPad("B2")[2]]], bmsPad("B2"), 26) },
  // stop 2: USB-C charger -> protection board
  { c: RD, r: 1.3, t0: 35.6, pts: rt(chgPad(true), [[60, chgPad(true)[2]], [60, 35]], bmsPad("P+"), 10) },
  { c: BK, r: 1.3, t0: 35.9, pts: rt(chgPad(false), [[70, chgPad(false)[2]], [70, 55]], bmsPad("P-"), 10) },
  // stop 3: 12 V and ground to the buck and the driver
  { c: YL, r: 1.3, t0: 37.0, pts: rt(bmsPad("P+"), [[10, 35], [10, mpPad(true, true)[2]]], mpPad(true, true), 14) },
  { c: BK, r: 1.3, t0: 37.3, pts: rt(bmsPad("P-"), [[14, 55], [14, mpPad(true, false)[2]]], mpPad(true, false), 16) },
  { c: YL, r: 1.3, t0: 37.6, pts: rt(mpPad(true, true), [[3.9, -70], [40, -70], [40, drvPin(true, 0)[2]]], drvPin(true, 0), 19) },
  { c: BK, r: 1.3, t0: 37.9, pts: rt(mpPad(true, false), [[7, mpPad(true, false)[2]], [7, -73], [43, -73], [43, drvPin(true, 1)[2]]], drvPin(true, 1), 18.5) },
  // stop 4: buck 5 V -> ESP32 VIN, GND
  { c: OR, r: 1.3, t0: 39.1, pts: rt(mpPad(false, true), [[mpPad(false, true)[0], -26], [espPin(true, 0)[0], -26]], espPin(true, 0), 19) },
  { c: BK, r: 1.3, t0: 39.4, pts: rt(mpPad(false, false), [[espPin(true, 1)[0], mpPad(false, false)[2]]], espPin(true, 1), 18) },
  // stop 5: ESP32 -> driver control, 3V3 -> RST/SLP, common ground
  { c: WH, r: 0.8, t0: 40.3, pts: rt(espPin(true, 7), [[-42, -27], [21, -27], [21, drvPin(false, 0)[2]]], drvPin(false, 0), 23) },
  { c: GN, r: 0.8, t0: 40.6, pts: rt(espPin(true, 6), [[-39.5, -30], [17.5, -30], [17.5, drvPin(false, 6)[2]]], drvPin(false, 6), 21.5) },
  { c: BL, r: 0.8, t0: 40.9, pts: rt(espPin(true, 5), [[-36.9, -33], [14, -33], [14, drvPin(false, 7)[2]]], drvPin(false, 7), 20) },
  { c: RD, r: 0.8, t0: 41.2, pts: rt(espPin(false, 0), [[espPin(false, 0)[0], -66], [18.5, -66], [18.5, drvPin(false, 4)[2]]], drvPin(false, 4), 19) },
  { c: RD, r: 0.8, t0: 41.45, pts: rt(drvPin(false, 4), [[20.5, drvPin(false, 4)[2]], [20.5, drvPin(false, 5)[2]]], drvPin(false, 5), 19) },
  { c: BK, r: 0.9, t0: 41.65, pts: rt(espPin(true, 1), [[espPin(true, 1)[0], -24], [46, -24], [46, drvPin(true, 7)[2]]], drvPin(true, 7), 19) },
  // stop 6: driver -> motor (B2 blue, B1 red, A1 green, A2 black) out through the cable gland in the back wall
  ...[[2, BL], [3, RD], [4, GN], [5, BK]].map(([k, c], i) => ({ c: c as string, r: 1.0, t0: 42.3 + i * 0.12, pts: rt(drvPin(true, k as number), [[MX[i], drvPin(true, k as number)[2]], [MX[i], -100]], [MX[i], 9, -100], 12) })),
];
const WireM: React.FC<{ w: Wire; t: number }> = ({ w, t }) => {
  const g = useMemo(() => new THREE.TubeGeometry(fillet(w.pts, 5) as unknown as THREE.Curve<THREE.Vector3>, 260, w.r, 8, false), [w]);
  const p = clamp((t - w.t0) / 0.45); if (p <= 0) return null;
  g.setDrawRange(0, Math.floor((g.index!.count * p) / 3) * 3);
  return <mesh geometry={g} castShadow><meshStandardMaterial color={w.c} roughness={0.45} /></mesh>;
};

/* ---------- lid, hinged at the back edge; red button + LED on top at the SAME places as in Part 1 ---------- */
const HINGE: V3 = [0, WALL + 1, -HZ - 2.5];
const LID_LEN = HZ * 2 + 5;
const BTN_U = 55.4, LED_U = -55.4, LID_V = 82.9;       // x on the lid, distance from the hinge (right of centre, slightly to the back)
const OPEN_DEG = 160;
const lidAngle = (t: number) => (ss(0.3, 2.2, t) * OPEN_DEG - ss(45.0, 47.0, t) * OPEN_DEG) * Math.PI / 180;
const lugWorld = (t: number, u: number, ly: number): V3 => {
  const a = -lidAngle(t), c = Math.cos(a), s = Math.sin(a);
  return [u, HINGE[1] + (ly * c - LID_V * s), HINGE[2] + (ly * s + LID_V * c)];
};
const Lid: React.FC<{ t: number }> = ({ t }) => (
  <group position={HINGE} rotation={[-lidAngle(t), 0, 0]}>
    <RB p={[0, 3, LID_LEN / 2]} s={[HX * 2 + 4, 6, LID_LEN]} r={2.6} c="#2f343a" rough={0.5} />
    {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz], i) => (<group key={i} position={[sx * (HX - 9), 6, LID_LEN / 2 + sz * (HZ - 9)]}>
      <Cyl p={[0, 0.7, 0]} r={2.9} h={1.4} c="#9aa1a8" m={1} rough={0.35} seg={24} />
      <RB p={[0, 1.5, 0]} s={[3.4, 0.3, 0.7]} r={0.1} c="#2a2d30" />
    </group>))}
    {[-85, 85].map((x, i) => <Cyl key={i} p={[x, 0, 0]} r={3.6} h={26} c="#8d949b" m={1} rough={0.4} rot={[0, 0, Math.PI / 2]} />)}
    {/* red push button */}
    <group position={[BTN_U, 0, LID_V]}>
      <Cyl p={[0, 7.5, 0]} r={10} h={3} c="#d9dde1" m={1} rough={0.2} />
      <Cyl p={[0, 12.2, 0]} r={7.6} h={6.4} c="#c8342a" rough={0.3} />
      <mesh position={[0, 15.4, 0]} scale={[1, 0.3, 1]}><sphereGeometry args={[7.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c8342a" roughness={0.3} /></mesh>
      <Cyl p={[0, -5, 0]} r={7.8} h={10} c="#25282b" rough={0.6} />
      <Cyl p={[0, -1.5, 0]} r={9.4} h={3} c="#c9ced3" m={1} rough={0.3} seg={6} />
      {[-4, 4].map((x, i) => <RB key={i} p={[x, -11.5, 0]} s={[2.4, 3, 0.8]} r={0.2} c="#d4af37" m={1} rough={0.3} />)}
    </group>
    {/* green LED in a bezel */}
    <group position={[LED_U, 0, LID_V]}>
      <Cyl p={[0, 6.7, 0]} r={4.6} h={1.4} c="#d9dde1" m={1} rough={0.2} />
      <mesh position={[0, 7.4, 0]}><cylinderGeometry args={[2.5, 2.5, 1.2, 24]} /><meshStandardMaterial color="#1d3a2b" emissive="#39d98a" emissiveIntensity={0.02} /></mesh>
      <Cyl p={[0, -3, 0]} r={3.2} h={6} c="#25282b" rough={0.6} />
      <Cyl p={[0, -0.5, 0]} r={4.4} h={1.6} c="#c9ced3" m={1} rough={0.3} seg={6} />
      {[-1.3, 1.3].map((x, i) => <RB key={i} p={[x, -8, 0]} s={[0.6, 4, 0.5]} r={0.1} c="#d4af37" m={1} rough={0.3} />)}
    </group>
  </group>
);
/* wires from the ESP32 to the lid parts follow the lid while it moves; they run over the back wall at y ~30 */
const LidWires: React.FC<{ t: number }> = ({ t }) => {
  const fr = Math.round(t * FPS) / FPS, open = lidAngle(fr) / (OPEN_DEG * Math.PI / 180);
  const specs: [V3, number, number, number, number, number, string, number][] = [
    // pin, lug x, lug ly, lane z, lane y, closed waypoint z, colour, start
    [espPin(false, 4), BTN_U + 4, -13, -84, 31.5, -24, PU, 43.3],     // D4 -> button
    [espPin(false, 1), BTN_U - 4, -13, -80, 30, -24, BK, 43.6],       // GND -> button (shared with LED)
    [espPin(false, 3), LED_U + 1.3, -10, -76, 28.5, -24, GN, 43.9],   // D2 -> LED
  ];
  return (<>{specs.map(([pin, lx, ly, lz, ly0, wz, c, t0], i) => {
    const p = clamp((t - t0) / 0.5); if (p <= 0) return null;
    const L = lugWorld(fr, lx, ly), Y = 22 + (ly0 - 22) * open, W = wz + (lz - wz) * open;
    const raw: V3[] = [pin, [pin[0], Y, pin[2]], [pin[0], Y, lz], [L[0], Y, lz], [L[0], Y, W], L];
    const g = new THREE.TubeGeometry(fillet(raw, 4) as unknown as THREE.Curve<THREE.Vector3>, 200, 0.7, 8, false);
    g.setDrawRange(0, Math.floor((g.index!.count * p) / 3) * 3);
    return <mesh key={i} geometry={g} castShadow><meshStandardMaterial color={c} roughness={0.45} /></mesh>;
  })}</>);
};

/* ---------- box: dark ABS tray on rubber feet, natural plywood floor, perfboard on standoffs ---------- */
const rrect = (w: number, h: number, r: number, hole = false) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
const PB = { cx: -12, cz: -48, w: 124, d: 42, top: 7.6 };
const Box: React.FC = () => {
  const wood = useMemo(() => { const x = woodTex(); x.repeat.set(1 / 190, 1 / 190); return x; }, []);
  const bump = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const im = g.createImageData(256, 256);
    for (let i = 0; i < im.data.length; i += 4) { const v = 120 + Math.random() * 40; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 12, 1 / 12); return t;
  }, []);
  const tray = useMemo(() => { const s = rrect(HX * 2, HZ * 2, 12); s.holes.push(rrect(HX * 2 - 10, HZ * 2 - 10, 7)); return new THREE.ExtrudeGeometry(s, { depth: WALL + 9, bevelEnabled: false, curveSegments: 16 }); }, []);
  const bot = useMemo(() => new THREE.ExtrudeGeometry(rrect(HX * 2, HZ * 2, 12), { depth: 5, bevelEnabled: false, curveSegments: 16 }), []);
  const pbTex = useMemo(() => {
    const K = 10, c = document.createElement("canvas"); c.width = PB.w * K; c.height = PB.d * K; const g = c.getContext("2d")!;
    g.fillStyle = "#2b6a46"; g.fillRect(0, 0, c.width, c.height);
    for (let x = 1.27; x < PB.w; x += 2.54) for (let z = 1.27; z < PB.d; z += 2.54) {
      g.fillStyle = "#c9a24d"; g.beginPath(); g.arc(x * K, z * K, 0.95 * K, 0, 6.3); g.fill();
      g.fillStyle = "#0e1a14"; g.beginPath(); g.arc(x * K, z * K, 0.5 * K, 0, 6.3); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const ABS = { color: "#2c3035", roughness: 0.62, metalness: 0.0, bumpMap: bump, bumpScale: 0.6 };
  const rows: [number, number, number, number][] = [   // sockets: cx, cz, length (x), width (z)
    [-42, -60.7, 38.1, 2.6], [-42, -35.3, 38.1, 2.6], [23.38, -48.22, 2.6, 20.4], [36.53, -48.22, 2.6, 20.4]];
  return (<group>
    {/* ABS tray (walls + bottom) and feet */}
    <mesh geometry={tray} rotation={[-Math.PI / 2, 0, 0]} position={[0, -9, 0]} castShadow receiveShadow><meshStandardMaterial {...ABS} /></mesh>
    <mesh geometry={bot} rotation={[-Math.PI / 2, 0, 0]} position={[0, -9, 0]} castShadow receiveShadow><meshStandardMaterial {...ABS} /></mesh>
    {[[-100, -68], [100, -68], [-100, 68], [100, 68]].map(([x, z], i) => <Cyl key={i} p={[x, -11, z]} r={8} h={4} c="#111214" rough={0.9} />)}
    {/* natural plywood floor */}
    <mesh position={[0, -2, 0]} castShadow receiveShadow><boxGeometry args={[HX * 2 - 12, 4, HZ * 2 - 12]} /><meshStandardMaterial map={wood} color="#ece0cc" roughness={0.75} /></mesh>
    {/* perfboard on four brass standoffs, with female header sockets */}
    {[[-70, -65], [46, -65], [-70, -31], [46, -31]].map(([x, z], i) => <Cyl key={i} p={[x, 3, z]} r={2.6} h={6} c="#b08d3c" m={0.9} rough={0.35} seg={6} />)}
    <mesh position={[PB.cx, PB.top - 0.8, PB.cz]} castShadow receiveShadow>
      <boxGeometry args={[PB.w, 1.6, PB.d]} /><meshStandardMaterial color="#2b6a46" roughness={0.55} />
    </mesh>
    <mesh position={[PB.cx, PB.top + 0.01, PB.cz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[PB.w, PB.d]} /><meshStandardMaterial map={pbTex} roughness={0.55} /></mesh>
    {rows.map(([x, z, l, w], i) => <RB key={i} p={[x, PB.top + 1.5, z]} s={[l, 3, w]} r={0.3} c="#141516" rough={0.5} />)}
    {/* foam pads under the flat boards */}
    <RB p={[MP_C[0], 1, MP_C[1]]} s={[19, 2, 14]} r={0.4} c="#46484c" rough={0.95} />
    <RB p={[BMS_C[0], 1, BMS_C[1]]} s={[13, 2, 44]} r={0.4} c="#46484c" rough={0.95} />
    <RB p={[CHG_C[0], 1, CHG_C[1]]} s={[26, 2, 14]} r={0.4} c="#46484c" rough={0.95} />
    {/* USB-C opening, cable gland in the back wall */}
    <RB p={[HX - 5.5, 3.2, CHG_C[1]]} s={[1, 5.4, 11.4]} r={2.4} c="#0b0c0d" />
    <Cyl p={[74.5, 9, -HZ + 2]} r={7.6} h={7} c="#2b2f33" rough={0.55} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[74.5, 9, -HZ - 3]} r={6.2} h={8} c="#1a1c1e" rough={0.85} rot={[Math.PI / 2, 0, 0]} />
  </group>);
};

/* ---------- each part: comes to the camera, flips once to show its back, flips back, then lands straight down on its spot ---------- */
type Item = { t0: number; t1: number; t2: number; slot: [number, number]; yaw: number; hy: number; flip?: [number, number, number]; node: React.ReactNode };
const pose = (it: Item, t: number) => {
  if (t < it.t0) return null;
  let y = 0, tilt = 0, fl = 0;
  if (t < it.t1) {
    y = it.hy + 220 * (1 - eo((t - it.t0) / 0.8)); tilt = 0.5;
    if (it.flip) { const [s, d, h] = it.flip; fl = Math.PI * (ss(s, s + d, t) - ss(s + d + h, s + 2 * d + h, t)); }
  } else if (t < it.t2) {
    const u = ss(it.t1, it.t2, t); y = it.hy * (1 - u); tilt = 0.5 * (1 - u);
  }
  return { y, rx: tilt + fl, yaw: it.yaw };
};
const Waves: React.FC<{ t: number }> = ({ t }) => (<>{[0, 1, 2].map((i) => {
  const u = clamp((t - 6.3 - i * 0.35) / 1.3); if (u <= 0 || u >= 1) return null;
  return <mesh key={i} position={[0, 12 + u * 16, 30]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[5 + u * 13, 0.6, 8, 40]} /><meshBasicMaterial color="#6DD6CB" transparent opacity={(1 - u) * 0.9} /></mesh>;
})}</>);

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const items: Item[] = [
    { t0: 2.0, t1: 7.4, t2: 8.4, slot: ESP_C, yaw: -Math.PI / 2, hy: 60, flip: [3.6, 0.9, 0.7], node: <group position={[0, ESP_Y, 0]}><Esp32Labelled /><Waves t={t} /></group> },
    { t0: 10.0, t1: 14.7, t2: 15.7, slot: DRV_C, yaw: 0, hy: 50, flip: [11.7, 0.9, 1.0], node: <group position={[0, ESP_Y, 0]}><Drv8825 /></group> },
    { t0: 17.4, t1: 20.4, t2: 21.2, slot: HOL_C, yaw: 0, hy: 70, node: <><Holder3S18650 />{[[0, true, 18.5], [1, false, 19.0], [2, true, 19.5]].map(([i, pr, tc]) => { const d = (1 - eo(((t as number) - (tc as number)) / 0.5)) * 90; return t >= (tc as number) ? <HolderCell key={i as number} z={([-20.2, 0, 20.2])[i as number]} plusRight={pr as boolean} dy={d} /> : null; })}</> },
    { t0: 21.4, t1: 24.4, t2: 25.2, slot: MP_C, yaw: 0, hy: 50, flip: [22.4, 0.7, 0.3], node: <group position={[0, 2, 0]}><Mp1584Real /></group> },
    { t0: 26.1, t1: 26.9, t2: 27.7, slot: BMS_C, yaw: -Math.PI / 2, hy: 50, node: <group position={[0, 2, 0]}><Bms /></group> },
    { t0: 27.9, t1: 29.2, t2: 30.0, slot: CHG_C, yaw: 0, hy: 50, node: <group position={[0, 2, 0]}><Ip2326Charger /></group> },
  ];
  return (<group>
    <CamRig t={t} />
    <Box />
    <Lid t={t} />
    {items.map((it, i) => { const p = pose(it, t); if (!p) return null; return (
      <group key={i} position={[it.slot[0], p.y, it.slot[1]]}><group rotation={[p.rx, 0, 0]}><group rotation={[0, p.yaw, 0]}>{it.node}</group></group></group>); })}
    {WS.map((w, i) => <WireM key={i} w={w} t={t} />)}
    <LidWires t={t} />
  </group>);
};

/* ---------- camera: look-at (x, y, z) and distance per time ---------- */
const CK: [number, number, number, number, number][] = [
  [0, 0, 20, 0, 780], [0.3, 0, 20, 0, 780], [2.0, 0, 20, -40, 820], [2.5, -40, 30, -48, 270], [7.4, -40, 30, -48, 270], [8.6, -40, 0, -45, 340],
  [9.8, 30, 0, -48, 330], [10.8, 30, 24, -48, 105], [14.7, 30, 24, -48, 105], [15.9, 10, 0, -40, 320],
  [17.2, -72, 0, 45, 400], [18.0, -72, 30, 45, 290], [20.4, -72, 30, 45, 290], [21.3, -50, 0, 25, 420],
  [21.5, -5, 0, -12, 380], [22.2, -5, 25, -12, 120], [24.4, -5, 25, -12, 120], [25.4, -5, 0, 20, 360],
  [26.0, -5, 0, 45, 330], [26.6, -5, 25, 45, 190], [26.9, -5, 25, 45, 190], [27.8, 40, 0, 48, 340],
  [27.9, 80, 0, 50, 300], [28.4, 100, 20, 50, 180], [29.2, 100, 20, 50, 180], [30.1, 40, 0, -20, 520],
  [31.0, 0, 55, -172, 470], [33.0, 0, 55, -172, 470],
  [33.9, -55, 0, 45, 380], [35.0, -55, 0, 45, 380], [35.6, 50, 0, 45, 330], [36.7, 50, 0, 45, 330],
  [37.2, 22, 0, 5, 440], [38.6, 22, 0, 5, 440], [39.2, -18, 0, -28, 270], [39.9, -18, 0, -28, 270],
  [40.4, 0, 0, -45, 340], [42.0, 0, 0, -45, 340], [42.5, 55, 0, -65, 270], [43.0, 55, 0, -65, 270],
  [43.6, 0, 45, -120, 400], [44.7, 0, 45, -120, 400], [45.4, 0, 10, -30, 820], [47.6, 0, 10, -30, 820],
];
const camAt = (t: number) => {
  let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const a = CK[i], b = CK[i + 1], u = ss(a[0], b[0], t);
  return { x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u, z: a[3] + (b[3] - a[3]) * u, d: a[4] + (b[4] - a[4]) * u };
};
const CamRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree(); const c = camAt(t); const cam = camera as THREE.PerspectiveCamera;
  const dir = new THREE.Vector3(0.0, 0.88, 0.47).normalize();
  cam.position.set(c.x + dir.x * c.d, c.y + dir.y * c.d, c.z + dir.z * c.d); cam.fov = 34; cam.aspect = 1080 / 1920; cam.lookAt(c.x, c.y, c.z); cam.updateProjectionMatrix(); return null;
};

const NAMES: [number, number, string][] = [[2.4, 8.4, "ESP32 · THE BRAIN"], [5.5, 8.4, "ESP32 · BUILT-IN WI-FI"], [10.4, 15.6, "DRV8825 · MOTOR DRIVER"], [17.8, 21.0, "3 × RECHARGEABLE CELLS"], [21.8, 25.0, "BUCK CONVERTER"], [26.3, 27.7, "PROTECTION BOARD (BMS)"], [28.2, 30.0, "USB-C CHARGER"], [30.6, 33.0, "PUSH BUTTON"], [33.4, 45.0, "WIRING (ILLUSTRATION)"]];
export const Part3_3D: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const nm = [...NAMES].reverse().find(([a, b]) => t >= a && t < b);
  const p = nm ? Math.min(1, (t - nm[0]) / 0.3) * Math.min(1, (nm[1] - t) / 0.3) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows="soft" camera={{ fov: 34, near: 1, far: 8000, position: [0, 700, 500] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 } as any}>
        <Env /><ambientLight intensity={0.25} /><hemisphereLight args={["#ffffff", "#9aa3ad", 0.4]} />
        <directionalLight position={[200, 700, 300]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-260} shadow-camera-right={260} shadow-camera-top={260} shadow-camera-bottom={-260} shadow-bias={-0.0003} />
        <directionalLight position={[-300, 200, 200]} intensity={0.5} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -13.05, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.3} /></mesh>
        <Scene t={t} />
      </ThreeCanvas>
      {nm && <div style={{ position: "absolute", left: 0, right: 0, bottom: 200, textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
        <span style={{ display: "inline-block", padding: "14px 30px", borderRadius: 18, background: "#0C161F", color: "#6DD6CB", fontFamily: "P4Mono, monospace", fontWeight: 700, fontSize: 38, letterSpacing: 3 }}>{nm[2]}</span>
      </div>}
    </AbsoluteFill>
  );
};
