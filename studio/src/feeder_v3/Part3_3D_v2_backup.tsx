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
import { Holder3S18650 } from "../feeder_auger/Holder3S18650";
import { loadFonts } from "../ld_p004/common";
loadFonts();

export const P3_SECONDS = 37.4;
const FPS = 30;
type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eb = (p: number) => { const c = 1.4, t = clamp(p) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };

const RB: React.FC<{ p: V3; s: V3; r?: number; c?: string; m?: number; rough?: number }> = ({ p, s, r = 0.5, c = "#ddd", m = 0, rough = 0.5 }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.max(0.05, Math.min(r, Math.min(...s) / 2 - 0.02))), [s[0], s[1], s[2], r]);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial color={c} metalness={m} roughness={rough} /></mesh>;
};
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; m?: number; rough?: number; rot?: V3 }> = ({ p, r, h, c, m = 0, rough = 0.5, rot = [0, 0, 0] }) => (
  <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r, r, h, 32]} /><meshStandardMaterial color={c} metalness={m} roughness={rough} /></mesh>
);

/* ---------- layout (mm, wood floor top = y 0, x right, z toward the camera) ---------- */
const ESP_C: [number, number] = [-40, -48];     // rotated -90 deg: USB to the right, antenna to the left, pin rows front/back
const DRV_C: [number, number] = [30, -48];
const MP_C: [number, number] = [-5, -12];
const HOL_C: [number, number] = [-72, 45];
const BMS_C: [number, number] = [-5, 45];
const CHG_C: [number, number] = [104, 50];
const SW_C: [number, number] = [24, 12];
const CAP_C: [number, number] = [50, -63];
const GY = 4.8;                                    // header-pin boards: pin tips sit on a 1.6 mm carrier plate
const PADY = 12.7;                                 // y of pad tops on ESP / DRV

/* pin positions (world) computed from the real model coordinates */
const espPin = (right: boolean, k: number): V3 => [ESP_C[0] + 15.75 - 2.54 * k, PADY, ESP_C[1] + (right ? 12.7 : -12.7)];
const drvPin = (right: boolean, k: number): V3 => [DRV_C[0] + (right ? 6.53 : -6.62), PADY, DRV_C[1] - 9.11 + 2.54 * k];
const mpPad = (inp: boolean, plus: boolean): V3 => [MP_C[0] + (inp ? 8.9 : -9.55), 1.2, MP_C[1] + (plus ? -5.55 : 5.8)];
const bmsPad = (n: "B-" | "B1" | "B2" | "B+" | "P+" | "P-"): V3 => {
  const m: Record<string, [number, number]> = { "B-": [-11, 27], B1: [-11, 39], B2: [-11, 51], "B+": [-11, 63], "P+": [1, 35], "P-": [1, 55] };
  return [BMS_C[0] + m[n][0] + 5, 2.2, m[n][1]];
};
const HOLX = { L: HOL_C[0] - 38.1, R: HOL_C[0] + 38.1 };
const holZ = (i: number) => HOL_C[1] + (i - 1) * 20.2;
const chgPad = (plus: boolean): V3 => [CHG_C[0] - 13.8, 1.3, CHG_C[1] - 8.65 + (plus ? 3.3 : 11.0)];

/* ---------- small parts that have no photo model yet ---------- */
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
const Switch: React.FC = () => (<group>
  <RB p={[0, 4, 0]} s={[13, 8, 8.5]} r={0.8} c="#1b1c1e" rough={0.6} />
  <RB p={[0, 9.4, 0]} s={[5, 3.4, 3]} r={0.6} c="#e8e8e8" rough={0.4} />
  {[-5.5, 5.5].map((x, i) => <RB key={i} p={[x, 2, 0]} s={[2.4, 4, 2]} r={0.2} c="#c9ccd1" m={1} rough={0.3} />)}
</group>);
const Cap: React.FC = () => (<group>
  <Cyl p={[0, 7, 0]} r={3.4} h={14} c="#1a1c20" rough={0.55} />
  <Cyl p={[0, 13.9, 0]} r={3.3} h={0.4} c="#c9ccd1" m={1} rough={0.35} />
  <mesh position={[0, 7, 0]}><cylinderGeometry args={[3.42, 3.42, 11, 32, 1, true]} /><meshStandardMaterial color="#8ea0b4" roughness={0.4} /></mesh>
  {[-1.3, 1.3].map((x, i) => <Cyl key={i} p={[x, -1, 0]} r={0.3} h={4} c="#c9ccd1" m={1} rough={0.3} />)}
</group>);
const Btn: React.FC = () => (<group rotation={[-Math.PI / 2, 0, 0]}>
  <Cyl p={[0, 0, 0]} r={11} h={3} c="#d9dde1" m={1} rough={0.2} />
  <Cyl p={[0, 4, 0]} r={8} h={7} c="#c8342a" rough={0.3} />
  <Cyl p={[0, -6, 0]} r={9} h={9} c="#222" rough={0.6} />
</group>);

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
const MX = [54, 57, 60, 63];                       // motor wire lanes (go to the back wall)
const WS: Wire[] = [
  // A. cells -> protection board taps
  { c: RD, r: 1.3, t0: 33.3, pts: rt([HOLX.R, 6, holZ(2)], [[-20, holZ(2)], [-20, bmsPad("B+")[2]]], bmsPad("B+"), 8) },
  { c: OR, r: 0.8, t0: 33.4, pts: rt([HOLX.R, 6, holZ(1)], [[-24, holZ(1)], [-24, bmsPad("B1")[2]]], bmsPad("B1"), 8) },
  { c: BK, r: 1.0, t0: 33.5, pts: rt([HOLX.L, 6, holZ(0)], [[HOLX.L, 35], [-14, 35], [-14, bmsPad("B-")[2]]], bmsPad("B-"), 28) },
  { c: YL, r: 0.8, t0: 33.6, pts: rt([HOLX.L, 6, holZ(2)], [[HOLX.L, 55], [-12, 55], [-12, bmsPad("B2")[2]]], bmsPad("B2"), 26) },
  // charger -> protection board (P+ / P-)
  { c: RD, r: 1.3, t0: 33.8, pts: rt(chgPad(true), [[60, chgPad(true)[2]], [60, 35]], bmsPad("P+"), 10) },
  { c: BK, r: 1.3, t0: 33.9, pts: rt(chgPad(false), [[70, chgPad(false)[2]], [70, 55]], bmsPad("P-"), 10) },
  // protection board -> power switch -> 12 V
  { c: RD, r: 1.3, t0: 34.0, pts: rt(bmsPad("P+"), [[1, SW_C[1] + 1]], [SW_C[0] - 5.5, 4, SW_C[1] + 1], 12) },
  { c: YL, r: 1.3, t0: 34.1, pts: rt([SW_C[0] + 5.5, 4, SW_C[1] + 1], [[SW_C[0] + 5.5, mpPad(true, true)[2]]], mpPad(true, true), 14) },
  { c: BK, r: 1.3, t0: 34.2, pts: rt(bmsPad("P-"), [[10, 55], [10, mpPad(true, false)[2]]], mpPad(true, false), 16) },
  // 12 V and ground on to the driver (VMOT, GND)
  { c: YL, r: 1.3, t0: 34.3, pts: rt(mpPad(true, true), [[3.9, -70], [40, -70], [40, drvPin(true, 0)[2]]], drvPin(true, 0), 14) },
  { c: BK, r: 1.3, t0: 34.4, pts: rt(mpPad(true, false), [[7, mpPad(true, false)[2]], [7, -73], [43, -73], [43, drvPin(true, 1)[2]]], drvPin(true, 1), 12) },
  // buck 5 V -> ESP32 VIN, GND
  { c: OR, r: 1.3, t0: 34.5, pts: rt(mpPad(false, true), [[mpPad(false, true)[0], -26], [espPin(true, 0)[0], -26]], espPin(true, 0), 12) },
  { c: BK, r: 1.3, t0: 34.6, pts: rt(mpPad(false, false), [[espPin(true, 1)[0], mpPad(false, false)[2]]], espPin(true, 1), 10) },
  // ESP32 -> driver control (EN, STEP, DIR), 3V3 -> RST/SLP, common ground
  { c: WH, r: 0.8, t0: 34.7, pts: rt(espPin(true, 7), [[-42, -27], [21, -27], [21, drvPin(false, 0)[2]]], drvPin(false, 0), 26) },
  { c: GN, r: 0.8, t0: 34.8, pts: rt(espPin(true, 6), [[-39.5, -30], [17.5, -30], [17.5, drvPin(false, 6)[2]]], drvPin(false, 6), 23) },
  { c: BL, r: 0.8, t0: 34.9, pts: rt(espPin(true, 5), [[-36.9, -33], [14, -33], [14, drvPin(false, 7)[2]]], drvPin(false, 7), 20) },
  { c: RD, r: 0.8, t0: 35.0, pts: rt(espPin(false, 0), [[espPin(false, 0)[0], -66], [18.5, -66], [18.5, drvPin(false, 4)[2]]], drvPin(false, 4), 17) },
  { c: RD, r: 0.8, t0: 35.05, pts: rt(drvPin(false, 4), [[20.5, drvPin(false, 4)[2]], [20.5, drvPin(false, 5)[2]]], drvPin(false, 5), 17) },
  { c: BK, r: 0.9, t0: 35.1, pts: rt(espPin(true, 1), [[espPin(true, 1)[0], -24], [46, -24], [46, drvPin(true, 7)[2]]], drvPin(true, 7), 16) },
  // driver -> motor (B2 blue, B1 red, A1 green, A2 black), out through the cable gland in the back wall
  ...[[2, BL], [3, RD], [4, GN], [5, BK]].map(([k, c], i) => ({ c: c as string, r: 1.0, t0: 35.3 + i * 0.05, pts: rt(drvPin(true, k as number), [[MX[i], drvPin(true, k as number)[2]], [MX[i], -100]], [MX[i], 9, -100], 9) })),
  // push button on the back wall: GPIO4 and GND (the board's back pin row), straight back
  { c: PU, r: 0.8, t0: 35.6, pts: rt(espPin(false, 4), [[espPin(false, 4)[0], -76]], [-37, 13, -76], 16) },
  { c: BK, r: 0.8, t0: 35.7, pts: rt(espPin(false, 1), [[espPin(false, 1)[0], -73], [-31, -73]], [-31, 13, -76], 14) },
];
const WireM: React.FC<{ w: Wire; t: number }> = ({ w, t }) => {
  const g = useMemo(() => new THREE.TubeGeometry(fillet(w.pts, 5) as unknown as THREE.Curve<THREE.Vector3>, 260, w.r, 8, false), [w]);
  const p = clamp((t - w.t0) / 0.3); if (p <= 0) return null;
  g.setDrawRange(0, Math.floor((g.index!.count * p) / 3) * 3);
  return <mesh geometry={g} castShadow><meshStandardMaterial color={w.c} roughness={0.45} /></mesh>;
};

/* ---------- timing from the voice words ---------- */
const TD = { esp: 2.0, drv: 10.0, cap: 13.2, cells: 17.6, buck: 21.2, bms: 26.2, chg: 27.8, btn: 30.4, sw: 33.1 };
const drop = (t: number, t0: number) => { const p = clamp((t - t0) / 0.7); return { vis: t >= t0, y: (1 - eb(p)) * 90 }; };

/* camera: look-at (x, z) and distance per time */
const CK: [number, number, number, number][] = [
  [0, 0, 0, 800], [1.6, -40, -48, 330], [8.6, -40, -48, 330], [9.8, 30, -48, 250], [16.0, 30, -48, 250], [17.4, -72, 45, 360], [21.0, -60, 40, 360],
  [21.6, -5, -12, 250], [25.0, -5, -12, 250], [25.8, -5, 45, 280], [27.6, -5, 45, 280], [28.2, 100, 50, 250], [30.0, 100, 50, 250], [30.6, -34, -75, 280], [32.8, -34, -75, 280], [33.6, 0, 0, 750], [37.4, 0, 0, 740],
];
const camAt = (t: number) => {
  let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const a = CK[i], b = CK[i + 1], u = ss(a[0], b[0], t);
  return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, d: a[3] + (b[3] - a[3]) * u };
};
const CamRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree(); const c = camAt(t); const cam = camera as THREE.PerspectiveCamera;
  const dir = new THREE.Vector3(0.0, 0.94, 0.34).normalize();
  cam.position.set(c.x + dir.x * c.d, dir.y * c.d, c.z + dir.z * c.d); cam.fov = 34; cam.aspect = 1080 / 1920; cam.lookAt(c.x, 0, c.z); cam.updateProjectionMatrix(); return null;
};

const Box: React.FC<{ t: number }> = ({ t }) => {
  const wood = useMemo(() => { const x = woodTex(); x.repeat.set(1 / 190, 1 / 190); return x; }, []);
  const lid = ss(0.2, 1.8, t);
  const HX = 126, HZ = 90, WH_ = 24;
  return (<group>
    {/* wooden floor */}
    <mesh position={[0, -4, 0]} castShadow receiveShadow><boxGeometry args={[HX * 2 - 6, 8, HZ * 2 - 6]} /><meshStandardMaterial map={wood} color="#e3ae72" roughness={0.55} /></mesh>
    {/* walls: wood inside, dark ABS outside */}
    {[[0, HZ - 3, HX * 2, 6, 1], [0, -HZ + 3, HX * 2, 6, 1], [HX - 3, 0, 6, HZ * 2, 0], [-HX + 3, 0, 6, HZ * 2, 0]].map(([x, z, w, d, a], i) => (<group key={i}>
      <mesh position={[x as number, WH_ / 2, z as number]} castShadow receiveShadow><boxGeometry args={[w as number, WH_, d as number]} /><meshStandardMaterial map={wood} color="#d99c5e" roughness={0.6} /></mesh>
      <RB p={[(x as number) + (a ? 0 : Math.sign(x as number) * 3.1), WH_ / 2, (z as number) + (a ? Math.sign(z as number) * 3.1 : 0)]} s={a ? [w as number, WH_ + 1, 2.4] : [2.4, WH_ + 1, d as number]} r={0.8} c="#3e444b" rough={0.55} />
    </group>))}
    {/* USB-C opening and motor cable gland on the right wall */}
    <RB p={[HX - 5.5, 6, CHG_C[1]]} s={[1, 5.4, 11.4]} r={2.4} c="#0b0c0d" />
    <Cyl p={[58.5, 9, -HZ + 2]} r={7.6} h={7} c="#2b2f33" rough={0.55} rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[58.5, 9, -HZ - 3]} r={6.2} h={8} c="#1a1c1e" rough={0.85} rot={[Math.PI / 2, 0, 0]} />
    {/* lid lifts away */}
    <group position={[0, 40 + lid * 800, 0]} rotation={[lid * 0.2, 0, 0]}>
      <RB p={[0, 0, 0]} s={[HX * 2 + 4, 6, HZ * 2 + 4]} r={2.4} c="#343a40" rough={0.45} />
      <Cyl p={[HX * 0.55, 6, -HZ * 0.25]} r={8} h={4} c="#c8342a" rough={0.3} />
    </group>
  </group>);
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const D = (t0: number) => drop(t, t0);
  const e = D(TD.esp), d = D(TD.drv), h = D(TD.cells), b = D(TD.buck), m = D(TD.bms), g = D(TD.chg), s = D(TD.sw), bt = D(TD.btn);
  return (<group>
    <CamRig t={t} />
    <Box t={t} />
    {e.vis && <group position={[ESP_C[0], e.y, ESP_C[1]]}><RB p={[0, 0.8, 0]} s={[60, 1.6, 34]} r={0.5} c="#1d2a24" rough={0.6} /><group position={[0, GY, 0]} rotation={[0, -Math.PI / 2, 0]}><Esp32Labelled /></group></group>}
    {d.vis && <group position={[DRV_C[0], d.y, DRV_C[1]]}><RB p={[0, 0.8, 0]} s={[18, 1.6, 24]} r={0.5} c="#1d2a24" rough={0.6} /><group position={[0, GY, 0]}><Drv8825 /></group></group>}
    {h.vis && <group position={[HOL_C[0], h.y, HOL_C[1]]}><Holder3S18650 cells /></group>}
    {b.vis && <group position={[MP_C[0], b.y, MP_C[1]]}><Mp1584Real /></group>}
    {m.vis && <group position={[BMS_C[0], m.y, BMS_C[1]]} rotation={[0, -Math.PI / 2, 0]}><Bms /></group>}
    {g.vis && <group position={[CHG_C[0], g.y, CHG_C[1]]}><Ip2326Charger /></group>}
    {s.vis && <group position={[SW_C[0], s.y, SW_C[1]]}><Switch /></group>}
    {bt.vis && <group position={[-34, 14 + bt.y, -86]}><Btn /></group>}
    {WS.map((w, i) => <WireM key={i} w={w} t={t} />)}
  </group>);
};

const NAMES: [number, number, string][] = [[2.1, 8.8, "ESP32 · THE BRAIN"], [5.5, 8.8, "ESP32 · BUILT-IN WI-FI"], [10.0, 16.0, "DRV8825 · MOTOR DRIVER"], [17.6, 21.0, "3 × RECHARGEABLE CELLS"], [21.4, 25.0, "BUCK CONVERTER"], [26.1, 27.7, "PROTECTION BOARD (BMS)"], [27.8, 30.0, "USB-C CHARGER"], [30.4, 33.0, "PUSH BUTTON"], [33.3, 37.4, "WIRING (ILLUSTRATION)"]];
export const Part3_3D: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const nm = [...NAMES].reverse().find(([a, b]) => t >= a && t < b);
  const p = nm ? Math.min(1, (t - nm[0]) / 0.3) * Math.min(1, (nm[1] - t) / 0.3) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 1, far: 8000, position: [0, 700, 250] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 } as any}>
        <Env /><ambientLight intensity={0.25} /><hemisphereLight args={["#ffffff", "#9aa3ad", 0.4]} />
        <directionalLight position={[200, 700, 300]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-220} shadow-camera-right={220} shadow-camera-top={200} shadow-camera-bottom={-200} shadow-bias={-0.0003} />
        <directionalLight position={[-300, 200, 200]} intensity={0.5} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -8.1, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.2} /></mesh>
        <Scene t={t} />
      </ThreeCanvas>
      {nm && <div style={{ position: "absolute", left: 0, right: 0, bottom: 230, textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
        <span style={{ display: "inline-block", padding: "14px 30px", borderRadius: 18, background: "#0C161F", color: "#6DD6CB", fontFamily: "P4Mono, monospace", fontWeight: 700, fontSize: 38, letterSpacing: 3 }}>{nm[2]}</span>
      </div>}
    </AbsoluteFill>
  );
};
