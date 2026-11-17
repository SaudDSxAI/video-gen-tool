import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { Cam, Env } from "../ha/CamEnv";
import { Arduino3D } from "../ha/Arduino3D";
import { Relay3D, MQ2_3D, DHT22_3D, BH1750_3D } from "../ha/Others3D";
import { WoodBoard, BulbOnHolder, Fan } from "../ha/Appliances3D";
import { useMmCanvas } from "../ha/kit";
import { W, H, FPS, TOTAL, BG, FONT, HF, loadFonts, prog, eo, eb, mix } from "./common";
import { LIB } from "./sfx_lib";
import { SM, HT, DK, BULB_ON, FAN_ON, ALL_OFF, END_T, VS, VD, S4E } from "./timeline";
import { ARD, BB, RELAY, MQ2, DHT, BH, AC, SLAB, DEVS, DEV_X, DEV_Z, DEV_LAND, WIRES, STAGE, WireDef, V, End } from "./layout";

const FOV = 26;
/* ------------------------------------------------ camera */
type K = { t: number; p: V; l: V };
const FAR: Omit<K, "t"> = { p: [0, 1400, 470], l: [0, 0, -62] };
const S1 = STAGE[1], S2 = STAGE[2], S3 = STAGE[3], S4 = STAGE[4];
const KEYS: K[] = [
  { t: 0, p: [70, 1000, 760], l: [0, 0, -62] },
  { t: 1.2, ...FAR },
  { t: S1[0] - 0.3, ...FAR },
  { t: S1[0] + 0.3, p: [-10, 1150, -5], l: [-10, 0, -140] },     // power
  { t: S1[1], p: [-10, 1150, -5], l: [-10, 0, -140] },
  { t: S2[0] + 0.3, p: [-25, 1170, -5], l: [-25, 0, -145] },     // sensors
  { t: S2[1], p: [-25, 1170, -5], l: [-25, 0, -145] },
  { t: S3[0] + 0.3, p: [0, 1300, 420], l: [0, 0, -30] },         // control
  { t: S3[1], p: [0, 1300, 420], l: [0, 0, -30] },
  { t: S4[0] + 0.3, p: [5, 1400, 470], l: [5, 0, -45] },         // live
  { t: S4[1], p: [5, 1400, 470], l: [5, 0, -45] },
  { t: S4E + 0.1, p: [5, 1400, 470], l: [5, 0, -45] },
  { t: VS[0] - 0.05, p: [-10, 470, 170], l: [-58, 25, -190] },              // spray close-up
  { t: SM.sp1 + 0.15, p: [-10, 470, 170], l: [-58, 25, -190] },
  { t: SM.on - 0.12, p: [-90, 720, 330], l: [-90, 10, 15] },                // lamps: smoke light ON when the camera arrives
  { t: SM.on + 0.5, p: [-90, 720, 330], l: [-90, 10, 15] },
  { t: HT.a + 0.05, p: [100, 520, -20], l: [95, 15, -165] },                // DHT22 close-up
  { t: HT.pill, p: [100, 520, -20], l: [95, 15, -165] },
  { t: HT.on - 0.12, p: [-90, 720, 330], l: [-90, 10, 15] },                // lamps: heat light ON
  { t: HT.on + 0.45, p: [-90, 720, 330], l: [-90, 10, 15] },
  { t: DK.a - 0.1, p: [-110, 540, -60], l: [-115, 15, -200] },              // BH1750 close-up
  { t: DK.on - 0.9, p: [-110, 540, -60], l: [-115, 15, -200] },
  { t: DK.on - 0.12, p: [-90, 720, 330], l: [-90, 10, 15] },                // lamps: dark light ON
  { t: DK.off + 0.1, p: [-90, 720, 330], l: [-90, 10, 15] },
  { t: BULB_ON[0] - 0.2, p: [8, 1180, 450], l: [8, 10, 30] },
  { t: ALL_OFF + 1.5, p: [8, 1180, 450], l: [8, 10, 30] },
  { t: END_T, ...FAR },
  { t: 60, ...FAR },
];
const camAt = (t: number) => {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1]; const p = eo(prog(t, a.t, b.t));
  const lerp = (x: V, y: V): V => [mix(x[0], y[0], p), mix(x[1], y[1], p), mix(x[2], y[2], p)];
  return { p: lerp(a.p, b.p), l: lerp(a.l, b.l) };
};
const project = (cam: { p: V; l: V }, v: V) => {
  const c = new THREE.PerspectiveCamera(FOV, W / H, 1, 4000);
  c.position.set(...cam.p); c.lookAt(...cam.l); c.updateMatrixWorld(); c.updateProjectionMatrix();
  const q = new THREE.Vector3(...v).project(c); return [(q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H] as const;
};

/* ------------------------------------------------ small models */
const Breadboard: React.FC = () => {
  const w = BB.w, d = BB.d, h = BB.h;
  const tex = useMmCanvas(w, d, 14, (g) => {
    g.fillStyle = "#F1EEE6"; g.fillRect(-w / 2, -d / 2, w, d);
    g.fillStyle = "#D9D5CA"; g.fillRect(-w / 2, -1.3, w, 2.6);
    const dot = (x: number, z: number) => { g.fillStyle = "#4A4A48"; g.fillRect(x - 0.45, z - 0.45, 0.9, 0.9); };
    for (let k = 0; k < 30; k++) { const x = -22.7 + 2.54 * k - 16 + 0; if (Math.abs(x) < w / 2 - 2) { [-23.3 - 0, -25.84 + 0].forEach(() => 0); } }
    for (let k = 0; k < 30; k++) {
      const x = -22.7 + 2.54 * k - 16;           // local coords: world rail x = -22.7+2.54k, board centre x = 16
      dot(x, 23.3); dot(x, 25.84); dot(x, -23.3); dot(x, -25.84);
      for (let r = 0; r < 5; r++) { dot(x, -10.2 + r * 2.54 - 7.6 + 5.0 - 5.0 + 0); }
      for (let r = 0; r < 5; r++) { dot(x, 5.08 + r * 2.54 - 5.08 + 0.0 + 2.54 * 0); }
    }
    g.lineWidth = 0.35;
    g.strokeStyle = "#E8352B"; g.beginPath(); g.moveTo(-w / 2 + 2, 21.8); g.lineTo(w / 2 - 2, 21.8); g.moveTo(-w / 2 + 2, -27.0); g.lineTo(w / 2 - 2, -27.0); g.stroke();
    g.strokeStyle = "#2F7BFF"; g.beginPath(); g.moveTo(-w / 2 + 2, 27.1); g.lineTo(w / 2 - 2, 27.1); g.moveTo(-w / 2 + 2, -21.8); g.lineTo(w / 2 - 2, -21.8); g.stroke();
    g.font = "700 2.4px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#E8352B"; g.fillText("+", -w / 2 + 2.6, 23.3); g.fillStyle = "#2F7BFF"; g.fillText("−", -w / 2 + 2.6, 25.84);
  }, []);
  return (
    <mesh position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial attach="material-0" color="#E6E2D8" roughness={0.6} />
      <meshStandardMaterial attach="material-1" color="#E6E2D8" roughness={0.6} />
      <meshStandardMaterial attach="material-2" map={tex} roughness={0.5} />
      <meshStandardMaterial attach="material-3" color="#D8D3C6" roughness={0.7} />
      <meshStandardMaterial attach="material-4" color="#E6E2D8" roughness={0.6} />
      <meshStandardMaterial attach="material-5" color="#E6E2D8" roughness={0.6} />
    </mesh>
  );
};

const ACBox: React.FC = () => {
  const tex = useMmCanvas(34, 16, 24, (g) => {
    g.fillStyle = "#1F8A4C"; g.fillRect(-17, -8, 34, 16);
    g.fillStyle = "#fff"; g.font = "700 3.4px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("AC IN", 0, 4.6);
    g.font = "700 2.6px sans-serif"; g.fillText("L", -8.5, -5.0); g.fillText("N", 8.5, -5.0);
  }, []);
  return (
    <group>
      <mesh position={[0, 6.5, 0]}><boxGeometry args={[34, 13, 16]} />
        <meshStandardMaterial attach="material-0" color="#1F8A4C" roughness={0.5} /><meshStandardMaterial attach="material-1" color="#1F8A4C" roughness={0.5} />
        <meshStandardMaterial attach="material-2" map={tex} roughness={0.5} /><meshStandardMaterial attach="material-3" color="#176E3C" />
        <meshStandardMaterial attach="material-4" color="#1F8A4C" /><meshStandardMaterial attach="material-5" color="#1F8A4C" /></mesh>
      {[-8.5, 8.5].map((x) => <mesh key={x} position={[x, 13.2, 0]}><cylinderGeometry args={[2.6, 2.6, 0.9, 24]} /><meshStandardMaterial color="#B9BDC4" metalness={0.85} roughness={0.3} /></mesh>)}
      <mesh position={[22, 3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[3, 3, 14, 20]} /><meshStandardMaterial color="#1B1C1F" roughness={0.6} /></mesh>
    </group>
  );
};

/* ------------------------------------------------ wires */
const OFF = { m: 8.4, f: 5, s: 4.4 };
const vec = (p: V) => new THREE.Vector3(...p);
const endStart = (e: End): V => [e.p[0] + e.dir[0] * OFF[e.kind], e.p[1] + e.dir[1] * OFF[e.kind], e.p[2] + e.dir[2] * OFF[e.kind]];
const lead = (e: End): V => { const s = endStart(e); return [s[0] + e.dir[0] * 4, s[1] + e.dir[1] * 4, s[2] + e.dir[2] * 4]; };
const SEG = 140, RAD = 8;
const Plug: React.FC<{ e: End; color: string; r: number }> = ({ e, color, r }) => {
  const len = e.kind === "s" ? 4.4 : e.kind === "m" ? 8.4 : 8; const wd = e.kind === "s" ? 2.2 : 2.5;
  const c = e.kind === "f" ? 1 + len / 2 - 1 : len / 2;
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec(e.dir).normalize()), [e]);
  const pos: V = [e.p[0] + e.dir[0] * (c - (e.kind === "f" ? 3 : 0)), e.p[1] + e.dir[1] * (c - (e.kind === "f" ? 3 : 0)), e.p[2] + e.dir[2] * (c - (e.kind === "f" ? 3 : 0))];
  return (
    <mesh position={pos} quaternion={q}>
      <boxGeometry args={[wd, len, wd]} />
      <meshStandardMaterial color={e.kind === "s" ? color : "#1C1D21"} roughness={0.5} metalness={e.kind === "s" ? 0.5 : 0.1} />
    </mesh>
  );
};
const Wire: React.FC<{ w: WireDef; p: number }> = ({ w, p }) => {
  const geo = useMemo(() => {
    const pts = [endStart(w.a), lead(w.a), ...w.mid, lead(w.b), endStart(w.b)].map(vec);
    const base = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    // wires never go inside the breadboard: over its footprint they ride on top of it, falling off smoothly at the edges
    const bbMin = (x: number, z: number) => { const dx = Math.max(Math.abs(x - BB.x) - BB.w / 2, 0), dz = Math.max(Math.abs(z - BB.z) - BB.d / 2, 0); const k = Math.max(0, 1 - Math.hypot(dx, dz) / 12); return k * (BB.h + w.r + 0.9); };
    const dense = base.getPoints(260).map((v) => new THREE.Vector3(v.x, Math.max(v.y, w.r + 0.5, bbMin(v.x, v.z)), v.z));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dense, false, "centripetal"), SEG, w.r, RAD);
  }, [w]);
  const n = Math.floor(p * SEG);
  geo.setDrawRange(0, n * RAD * 6);
  if (p <= 0) return null;
  return (
    <group>
      <mesh geometry={geo}><meshStandardMaterial color={w.color} roughness={0.45} /></mesh>
      <Plug e={w.a} color={w.color} r={w.r} />
      {p >= 0.995 && <Plug e={w.b} color={w.color} r={w.r} />}
    </group>
  );
};

/* ------------------------------------------------ landing */
const drop = (t: number, land: number) => {
  const dur = 0.3; const p = prog(t, land - dur, land); const visible = t > land - dur - 0.02;
  const since = Math.max(0, t - land);
  const bounce = t > land ? 2.6 * Math.exp(-since * 9) * Math.abs(Math.sin(since * 20)) : 0;
  return { y: visible ? 130 * (1 - p * p) + bounce : 400, p, visible, tilt: 0.3 * (1 - p), yaw: 0.4 * (1 - p) };
};
const Shadow: React.FC<{ w: number; d: number; s: number; o: number }> = ({ w, d, s, o }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, "rgba(0,0,0,0.6)"); gr.addColorStop(0.65, "rgba(0,0,0,0.28)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }, []);
  return (<mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[s, s, 1]}><planeGeometry args={[w * 1.5, d * 1.6]} /><meshBasicMaterial map={tex} transparent opacity={0.75 * o} depthWrite={false} /></mesh>);
};
type Item = { id: string; x: number; z: number; rot: number; land: number; w: number; d: number; node: React.ReactNode };
const ITEMS: Item[] = [
  { id: "bb", x: BB.x, z: BB.z, rot: 0, land: 0.9, w: 82, d: 55, node: <Breadboard /> },
  { id: "relay", x: RELAY.x, z: RELAY.z, rot: Math.PI, land: 1.1, w: 138, d: 58, node: <Relay3D /> },
  { id: "ard", x: ARD.x, z: ARD.z, rot: 0, land: 1.3, w: 69, d: 54, node: <Arduino3D /> },
  { id: "mq2", x: MQ2.x, z: MQ2.z, rot: 0, land: 1.5, w: 44, d: 20, node: <MQ2_3D /> },
  { id: "dht", x: DHT.x, z: DHT.z, rot: 0, land: 1.7, w: 16, d: 44, node: <DHT22_3D /> },
  { id: "bh", x: BH.x, z: BH.z, rot: 0, land: 1.9, w: 14, d: 19, node: <BH1750_3D /> },
  { id: "ac", x: AC.x, z: AC.z, rot: 0, land: 2.1, w: 40, d: 16, node: <ACBox /> },
];

/* finale: each sensor detects, its light turns ON then OFF; then bulbs + fan */
// by device j: 0 dark, 1 heat, 2 smoke, 3 bulb4, 4 bulb3, 5 bulb2, 6 bulb1, 7 fan
const WIN: [number, number][] = [[DK.on, DK.off], [HT.on, HT.off], [SM.on, SM.off], [BULB_ON[3], ALL_OFF + 0.6], [BULB_ON[2], ALL_OFF + 0.4], [BULB_ON[1], ALL_OFF + 0.2], [BULB_ON[0], ALL_OFF], [FAN_ON, ALL_OFF + 0.8]];
const onAmt = (j: number, t: number) => { const [a, b] = WIN[j]; return Math.max(0, Math.min(prog(t, a, a + 0.1), 1 - prog(t, b, b + 0.15))); };
const fanAngle = (t: number) => { const [a, b] = WIN[7]; return Math.max(0, Math.min(t, b + 0.8) - a) * 16; };
const darkAmt = (t: number) => Math.min(prog(t, DK.a, DK.a + 0.7), 1 - prog(t, DK.off, DK.off + 0.7));

const puffTex = (() => { let tx: THREE.Texture | null = null; return () => { if (tx) return tx; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, "rgba(245,245,248,1)"); gr.addColorStop(0.55, "rgba(225,226,230,0.8)"); gr.addColorStop(1, "rgba(200,200,206,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); tx = new THREE.CanvasTexture(c); return tx; }; })();
const glowT = (() => { let tx: THREE.Texture | null = null; return () => { if (tx) return tx; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,170,60,1)"); gr.addColorStop(0.5, "rgba(255,110,20,0.45)"); gr.addColorStop(1, "rgba(255,80,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); tx = new THREE.CanvasTexture(c); return tx; }; })();
const CAN = { x: -10, z: -218 };
const YAW = Math.atan2(MQ2.z - CAN.z, CAN.x - MQ2.x); const TILT = 0.4;          // nozzle (local -x) points at the sensor
const SprayHand: React.FC<{ t: number }> = ({ t }) => {
  if (t < SM.a - 0.05 || t > SM.off + 0.6) return null;
  const inn = eo(prog(t, SM.a, SM.a + 0.5)), out = eo(prog(t, SM.sp1 + 0.1, SM.sp1 + 0.6));
  const away = 1 - inn + out; const press = prog(t, SM.sp0 - 0.1, SM.sp0) * (1 - prog(t, SM.sp1, SM.sp1 + 0.1));
  const skin = "#E3A982", sleeve = "#2F6DB5";
  const finger = (y: number, k: number) => <mesh key={k} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[16.6, 4.6, 12, 36, 3.5]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>;
  return (
    <group position={[CAN.x + away * 70, 26, CAN.z - away * 45]} rotation={[0, YAW, 0]}><group rotation={[0, 0, TILT]}>
      {/* can */}
      <mesh position={[0, 31, 0]}><cylinderGeometry args={[14, 14, 62, 40]} /><meshStandardMaterial color="#C8362B" roughness={0.35} metalness={0.5} /></mesh>
      <mesh position={[0, 31, 0]}><cylinderGeometry args={[14.15, 14.15, 20, 40]} /><meshStandardMaterial color="#F1F1EE" roughness={0.4} metalness={0.3} /></mesh>
      <mesh position={[0, 66, 0]}><cylinderGeometry args={[12, 14, 8, 40]} /><meshStandardMaterial color="#2A2B30" roughness={0.4} metalness={0.4} /></mesh>
      <mesh position={[-1, 73.5 - press * 3, 0]}><boxGeometry args={[9, 7, 9]} /><meshStandardMaterial color="#F4F4F2" roughness={0.4} /></mesh>
      <mesh position={[-7.5, 74.5 - press * 3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.5, 1.5, 7, 12]} /><meshStandardMaterial color="#F4F4F2" roughness={0.4} /></mesh>
      {/* hand: palm + 4 fingers wrapped round the can + thumb on the nozzle */}
      <mesh position={[18, 36, 0]}><boxGeometry args={[11, 36, 24]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>
      {[22, 32, 42, 52].map((y, k) => finger(y, k))}
      <mesh position={[8, 70 - press * 3, 0]} rotation={[0, 0, 0.9]}><capsuleGeometry args={[4.6, 16, 6, 14]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>
      {/* forearm + sleeve */}
      <mesh position={[62, 44, 0]} rotation={[0, 0, Math.PI / 2 - 0.25]}><capsuleGeometry args={[11, 70, 8, 20]} /><meshStandardMaterial color={skin} roughness={0.6} /></mesh>
      <mesh position={[102, 53, 0]} rotation={[0, 0, Math.PI / 2 - 0.25]}><cylinderGeometry args={[14, 15, 50, 28]} /><meshStandardMaterial color={sleeve} roughness={0.8} /></mesh>
    </group></group>
  );
};
const Spray: React.FC<{ t: number }> = ({ t }) => {
  if (t < SM.sp0 || t > SM.off + 1.6) return null;
  const inn = eo(prog(t, SM.a, SM.a + 0.5)), out = eo(prog(t, SM.sp1 + 0.1, SM.sp1 + 0.6)); const away = 1 - inn + out;
  const lx = -12, ly = 74, x1 = lx * Math.cos(TILT) - ly * Math.sin(TILT), y1 = lx * Math.sin(TILT) + ly * Math.cos(TILT);
  const nx = CAN.x + away * 70 + x1 * Math.cos(YAW), ny = 26 + y1, nz = CAN.z - away * 45 - x1 * Math.sin(YAW);      // nozzle tip
  const vx = MQ2.x - nx, vy = 12 - ny, vz = MQ2.z - nz; const VL = Math.hypot(vx, vy, vz); const dx = vx / VL, dy = vy / VL, dz = vz / VL;   // spray aims at the sensor
  const spraying = prog(t, SM.sp0, SM.sp0 + 0.1) * (1 - prog(t, SM.sp1, SM.sp1 + 0.1));
  const lingerFade = prog(t, SM.sp0 + 0.8, SM.on) * (1 - prog(t, SM.off - 0.2, SM.off + 1.4));
  return <>
    {spraying > 0 && Array.from({ length: 24 }, (_, i) => {
      const age = (((t - SM.sp0) * 1.6 - i * 0.06) % 1.3 + 1.3) % 1.3; const d = (age / 1.3) * VL * 1.05; const jx = Math.sin(i * 12.9) * age * 7, jz = Math.cos(i * 7.7) * age * 6;
      return <sprite key={i} position={[nx + dx * d + jz * 0.5, ny + dy * d + age * age * 10 + Math.sin(i) * 2, nz + dz * d + jx]} scale={[5 + age * 20, 5 + age * 20, 1]}><spriteMaterial map={puffTex()} transparent opacity={0.95 * (1 - age / 1.3) * spraying} depthWrite={false} depthTest={false} /></sprite>;
    })}
    {lingerFade > 0 && Array.from({ length: 12 }, (_, i) => {
      const age = (((t - SM.sp0) * 0.5 + i * 0.22) % 2.4 + 2.4) % 2.4;
      return <sprite key={`l${i}`} position={[MQ2.x - 4 + Math.sin(i * 2.3 + age) * 9, 14 + age * 9, MQ2.z + Math.cos(i * 1.9) * 5]} scale={[20 + age * 9, 20 + age * 9, 1]}><spriteMaterial map={puffTex()} transparent opacity={0.8 * (1 - age / 2.4) * lingerFade} depthWrite={false} depthTest={false} /></sprite>;
    })}
  </>;
};
const tempAt = (t: number) => 24 + 12 * prog(t, HT.a + 0.2, HT.a + 2.4);
const HeatGlow: React.FC<{ t: number }> = ({ t }) => {
  if (t < HT.a || t > HT.off + 0.8) return null;
  const f = prog(t, HT.a + 0.2, HT.a + 2.4) * (1 - prog(t, HT.off - 0.2, HT.off + 0.6)); const pulse = 0.85 + 0.15 * Math.sin(t * 9);
  return <>
    <sprite position={[DHT.x, 14, DHT.z - 8]} scale={[70 * pulse, 70 * pulse, 1]}><spriteMaterial map={glowT()} transparent opacity={0.9 * f} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    <pointLight position={[DHT.x, 22, DHT.z - 8]} color="#FF8A1F" intensity={1100 * f} distance={160} decay={1.6} />
  </>;
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const bp = eo(prog(t, 0, 0.6));
  return (
    <>
      <Env intensity={0.1} />
      <ambientLight intensity={0.34} />
      <directionalLight position={[-120, 420, 160]} intensity={2.0} />
      <directionalLight position={[160, 120, -80]} intensity={0.5} />
      <group position={[0, mix(-60, 0, bp), 0]} rotation={[0, mix(0.35, 0, bp), 0]} scale={mix(0.9, 1, bp)} visible={t > 0.01}>
        <group position={[0, 0, SLAB.cz]}><WoodBoard w={SLAB.w} d={SLAB.d} /></group>
        {ITEMS.map((it) => {
          const s = drop(t, it.land);
          return (
            <group key={it.id} position={[it.x, 0, it.z]}>
              {s.visible && <Shadow w={it.w} d={it.d} s={mix(1.9, 1, s.p)} o={s.p * s.p} />}
              <group position={[0, s.y, 0]} rotation={[s.tilt, it.rot + s.yaw, 0]} visible={s.visible}>{it.node}</group>
            </group>
          );
        })}
        {DEVS.map((d) => {
          const s = drop(t, DEV_LAND(d.j)); const on = onAmt(d.j, t);
          return (
            <group key={d.j} position={[DEV_X(d.j), 0, DEV_Z]}>
              {s.visible && <Shadow w={d.kind === "fan" ? 40 : 38} d={d.kind === "fan" ? 40 : 38} s={mix(1.9, 1, s.p)} o={s.p * s.p} />}
              <group position={[0, s.y, 0]} rotation={[s.tilt, s.yaw, 0]} visible={s.visible}>
                <group scale={d.s} rotation={[0, d.kind === "fan" ? 0 : Math.PI / 2, 0]}>
                  {d.kind === "fan" ? <Fan angle={fanAngle(t)} cable={false} /> : <BulbOnHolder color={d.color ?? "#ffffff"} tint={d.tint ?? 0.07} on={on} lum={d.j < 3 ? 0.5 : 0.28} />}
                </group>
              </group>
            </group>
          );
        })}
        {DEVS.filter((d) => d.kind === "bulb").map((d) => { const o = onAmt(d.j, t); return o > 0.01 ? <sprite key={`h${d.j}`} position={[DEV_X(d.j), 26, DEV_Z]} scale={[130 * o, 130 * o, 1]}><spriteMaterial map={glowT()} color={d.color ?? "#FFD9A0"} transparent opacity={0.85 * o} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} /></sprite> : null; })}
        <SprayHand t={t} /><Spray t={t} /><HeatGlow t={t} />
        {WIRES.map((w) => <Wire key={w.id} w={w} p={prog(t, w.t0, w.t1)} />)}
      </group>
    </>
  );
};

/* ------------------------------------------------ text */
const BANNERS: { a: number; b: number; title: string; sub: string; col: string }[] = [
  { a: 0.15, b: 2.0, title: "HOME AUTOMATION", sub: "+ DANGER ALERT SYSTEM", col: "#FFFFFF" },
  { a: 2.05, b: S1[0] - 0.05, title: "EVERYTHING ON ONE BOARD", sub: "Arduino + relay + 3 sensors", col: "#FF8A1F" },
  { a: S1[0], b: S1[1], title: "1  POWER", sub: "5V and GND feed the sensors and the relay", col: "#FF5A4A" },
  { a: S2[0], b: S2[1] + 0.2, title: "2  SENSORS", sub: "smoke · temperature · light", col: "#3EA6FF" },
  { a: S3[0], b: S3[1] + 0.2, title: "3  RELAY CONTROL", sub: "D2–D9 to IN1–IN8", col: "#4FE3B5" },
  { a: S4[0], b: S4[1] + 0.3, title: "4  LIVE POWER (220 V)", sub: "relay switches the live wire", col: "#FF8A1F" },
  { a: VS[0] - 0.1, b: DK.off + 0.2, title: "IT SENSES AND ACTS", sub: "smoke · heat · darkness", col: "#FFFFFF" },
  { a: BULB_ON[0] - 0.1, b: END_T, title: "IT WORKS", sub: "8 things. 8 relays. 1 board.", col: "#FFFFFF" },
];
const Banner: React.FC<{ t: number }> = ({ t }) => (
  <>
    {BANNERS.map((b, i) => {
      const p = eb(prog(t, b.a, b.a + 0.4)), o = 1 - prog(t, b.b - 0.35, b.b);
      if (p <= 0 || o <= 0) return null;
      return (
        <div key={i} style={{ position: "absolute", left: 50, right: 50, top: 165, textAlign: "center", opacity: Math.min(1, p) * o, transform: `translateY(${(1 - Math.min(1, p)) * 30}px)` }}>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: i < 2 || i >= 6 ? 84 : 72, color: b.col, letterSpacing: 2, lineHeight: 1 }}>{b.title}</div>
          <div style={{ fontFamily: i === 0 ? HF : FONT, fontWeight: i === 0 ? 700 : 500, fontSize: i === 0 ? 70 : 34, color: i === 0 ? "#FF8A1F" : "#D5D8DE", letterSpacing: i === 0 ? 3 : 0, marginTop: 12 }}>{b.sub}</div>
        </div>
      );
    })}
  </>
);
const Pill: React.FC<{ x: number; y: number; o: number; text: string; sub?: string; col: string; size?: number }> = ({ x, y, o, text, sub, col, size = 28 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, 0)", opacity: o, whiteSpace: "nowrap" }}>
    <div style={{ background: "rgba(14,16,20,0.9)", borderRadius: 12, padding: "3px 12px", borderBottom: `5px solid ${col}`, textAlign: "center" }}>
      <div style={{ fontFamily: HF, fontWeight: 700, fontSize: size, color: "#fff", letterSpacing: 1, lineHeight: 1.15 }}>{text}</div>
      {sub ? <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: size * 0.72, color: col, lineHeight: 1.1 }}>{sub}</div> : null}
    </div>
  </div>
);

/* ------------------------------------------------ sound (natural sounds from the library) */
type S = { at: number; n: string; k: number; dur?: number };
const SFX: S[] = [];
const FANSND: { at: number; dur: number }[] = [];
const sn = (at: number, n: string, k = 1, dur?: number) => SFX.push({ at: Math.max(0, at), n: `lib_${n}`, k, dur });
const ON: Record<string, number> = { impact_soft_2: 0.003, lock_snap_2: 0.045, switch_click_1: 0.06, switch_click_3: 0.001, switch_click_4: 0.047, steam_hiss_2: 0.173, downlifter_1: 0.007 };  // onset inside each file, so the hit lands exactly on the action
const sn2 = (at: number, n: string, k = 1, dur?: number) => sn(at - (ON[n] ?? 0), n, k, dur);
sn(0.05, "ui_slide_in_1", 0.9);
ITEMS.forEach((it) => sn2(it.land, "impact_soft_2", 1.0));                       // every part: the SAME wood-put-down sound (Saud pick: wood 1)
DEVS.forEach((d) => sn2(DEV_LAND(d.j), "impact_soft_2", 1.0));
WIRES.forEach((w) => sn2(w.t1, "lock_snap_2", 0.7));                                    // every wire: the SAME connect sound (Saud pick: wire 2)
[S1[0], S2[0], S3[0], S4[0]].forEach((a, i) => sn(a - 0.02, "ui_pop_" + (1 + (i % 3)), 0.7));
// smoke: spray hiss, then relay tick + light glow at the same instant (camera is on the lamps)
sn2(SM.sp0, "steam_hiss_2", 1.0, SM.sp1 - SM.sp0 + 0.2); sn2(SM.on, "switch_click_1", 1.2); sn2(SM.off, "switch_click_3", 1.1);
sn(HT.a + 0.2, "code_whoosh_soft_1", 0.4); sn2(HT.on, "switch_click_4", 1.2); sn2(HT.off, "switch_click_1", 1.1);
sn2(DK.a, "downlifter_1", 0.7); sn2(DK.on, "switch_click_3", 1.2); sn2(DK.off, "switch_click_4", 1.1);
BULB_ON.forEach((b, i) => sn2(b, ["switch_click_1", "switch_click_3", "switch_click_4", "switch_click_1"][i], 1.2));
sn2(FAN_ON, "switch_click_1", 1.2);
FANSND.push({ at: FAN_ON, dur: ALL_OFF + 0.8 - FAN_ON });   // fan: airflow starts slow, then rises (Saud pick: fan 5)
[0, 1, 2, 3].forEach((i) => sn2(ALL_OFF + i * 0.15, i % 2 ? "switch_click_4" : "switch_click_3", 1.0)); sn2(ALL_OFF + 0.9, "switch_click_1", 1.0);
sn(END_T - 2.2, "success_chime_2", 0.7);

export const Part2: React.FC = () => {
  loadFonts();
  const frame = useCurrentFrame(); const t = frame / FPS;
  const cam = camAt(t);
  const devPulse = (j: number) => { const w = WIRES.find((x) => x.stage === 3 && x.dev === j); return w ? w : null; };
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, #1C2027 0%, ${BG} 70%)` }}>
      <ThreeCanvas width={W} height={H} camera={{ fov: FOV, near: 1, far: 4000, position: cam.p }}>
        <Cam p={cam.p} l={cam.l} />
        <Scene t={t} />
      </ThreeCanvas>
      <div style={{ position: "absolute", inset: 0, background: "rgba(3,5,10,0.62)", opacity: darkAmt(t), pointerEvents: "none" }} />
      {(() => { const g = darkAmt(t) * onAmt(0, t); if (g <= 0.01) return null; const [gx, gy] = project(cam, [DEV_X(0), 26, DEV_Z]); const R = 520;
        return <div style={{ position: "absolute", left: gx - R, top: gy - R, width: R * 2, height: R * 2, borderRadius: "50%", opacity: g, mixBlendMode: "screen", pointerEvents: "none", background: "radial-gradient(circle, rgba(255,214,140,0.95) 0%, rgba(255,170,70,0.55) 22%, rgba(255,140,40,0.22) 50%, rgba(255,120,30,0) 72%)" }} />; })()}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 440, background: `linear-gradient(to bottom, ${BG} 0%, ${BG} 62%, rgba(14,16,20,0) 100%)` }} />
      <Banner t={t} />
      {/* device names */}
      {DEVS.map((d) => {
        const [x, y] = project(cam, [DEV_X(d.j), 0, DEV_Z + 36]);
        const land = DEV_LAND(d.j) + 0.1; const o = Math.min(1, eb(prog(t, land, land + 0.3))) * (1 - prog(t, 41.2, 41.6) * 0.0);
        if (o <= 0) return null;
        const w3 = devPulse(d.j); const showPin = t >= S3[0] && t < S4[1];
        const dimLbl = 1;
        return <Pill key={d.j} x={x} y={y} o={o} text={d.name} sub={showPin ? d.pin : undefined} col={d.tag} size={26} />;
      })}
      {/* wire tags */}
      {WIRES.filter((w) => w.tag).map((w) => {
        const o = prog(t, w.t1 - 0.1, w.t1 + 0.2) * (1 - prog(t, (STAGE[w.stage][1] + 0.3) - 0.4, (STAGE[w.stage][1] + 0.3)));
        if (o <= 0) return null;
        const [x, y] = project(cam, w.tag!.at);
        return <Pill key={w.id} x={x} y={y} o={o} text={w.tag!.text} col={w.tag!.col ?? "#fff"} size={28} />;
      })}
      {[{ s: SM, on: true, p: [MQ2.x + 6, 22, MQ2.z - 34] as V, text: "SMOKE DETECTED", col: "#FFD21F", a: SM.on - 0.1 }, { s: HT, on: true, p: [DHT.x, 22, DHT.z - 30] as V, text: "HEAT DETECTED", col: "#FFB02E", a: HT.on - 0.1 }, { s: DK, on: true, p: [BH.x + 6, 22, BH.z - 18] as V, text: "DARK DETECTED", col: "#9FD0FF", a: DK.on - 0.1 }].map((d, i) => {
        const o = prog(t, d.a, d.a + 0.2) * (1 - prog(t, d.s.off - 0.2, d.s.off + 0.2)); if (o <= 0) return null;
        const [x, y] = project(cam, d.p); return <Pill key={i} x={x} y={y} o={o} text={d.text} col={d.col} size={34} />;
      })}
      {/* room temperature going up (display only) */}
      {(() => { const o = prog(t, HT.a - 0.05, HT.a + 0.2) * (1 - prog(t, HT.pill - 0.2, HT.pill)); if (o <= 0) return null; const T = tempAt(t); const hot = T >= 35; const [x, y] = project(cam, [DHT.x + 8, 28, DHT.z + 72]);
        return (<div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,0)", opacity: o, background: "rgba(14,16,20,0.92)", borderRadius: 18, padding: "8px 24px", borderBottom: `6px solid ${hot ? "#FF4B3C" : "#FFB02E"}`, textAlign: "center", whiteSpace: "nowrap" }}>
          <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 24, color: "#C9CCD2" }}>ROOM TEMPERATURE</div>
          <div style={{ fontFamily: HF, fontWeight: 700, fontSize: 70, color: hot ? "#FF4B3C" : "#FFD27A", lineHeight: 1 }}>{T.toFixed(0)}°C</div>
        </div>); })()}
      {/* mains caution */}
      {(() => { const o = prog(t, S4[0] + 0.2, S4[0] + 0.5) * (1 - prog(t, S4[1], S4[1] + 0.4)); if (o <= 0) return null; const [x, y] = project(cam, [AC.x, 0, AC.z + 16]); return <Pill x={x} y={y + 6} o={o} text="220 V — DANGEROUS" col="#FF3B30" size={26} />; })()}
      {/* sound */}
      <Audio src={staticFile("ha3d/music.mp3")} startFrom={Math.round(14.4 * FPS)} volume={0.045} />
      {VS.map((v, i) => (
        <Sequence key={"vo" + i} from={Math.round(v * FPS)} durationInFrames={Math.round(VD[i] * FPS) + 4}>
          <Audio src={staticFile(`ha3d/voice/l${String(i + 4).padStart(2, "0")}.wav`)} volume={1} />
        </Sequence>
      ))}
      {FANSND.map((f, i) => { const L = LIB["lib_wind_1"]; const len = Math.round(f.dur * FPS); return (
        <Sequence key={"fan" + i} from={Math.round(f.at * FPS)} durationInFrames={len}>
          <Audio src={staticFile("ha3d/sfx/lib_wind_1.wav")} startFrom={Math.round(0.15 * FPS)} volume={(fr) => 0.55 * Math.min(1, L.v * 1.6) * (0.12 + 0.88 * Math.pow(interpolate(fr, [0, 2.2 * FPS], [0, 1], { extrapolateRight: "clamp" }), 1.6)) * interpolate(fr, [0, len - 10, len], [1, 1, 0], { extrapolateRight: "clamp" })} />
        </Sequence>); })}
      {SFX.map((s, i) => {
        const L = LIB[s.n]; const len = Math.round(Math.min(s.dur ?? L.s, L.s) * FPS) + 3;
        return (
          <Sequence key={i} from={Math.max(0, Math.round(s.at * FPS))} durationInFrames={Math.max(4, len)}>
            <Audio src={staticFile(`ha3d/sfx/${s.n}.wav`)} volume={(f) => 0.55 * Math.min(1, L.v * 1.6 * s.k) * interpolate(f, [0, Math.max(1, len - 8), len], [1, 1, 0], { extrapolateRight: "clamp" })} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
