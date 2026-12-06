import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Env } from "./Hopper3";
import { loadFonts } from "../ld_p004/common";
loadFonts();

export const P3_SECONDS = 35.8;
const FPS = 30;
type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eb = (p: number) => { const c = 1.5, t = clamp(p) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };

const RB: React.FC<{ p: V3; s: V3; r?: number; c?: string; m?: number; rough?: number; emi?: string }> = ({ p, s, r = 0.5, c = "#ddd", m = 0, rough = 0.5, emi }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.max(0.05, Math.min(r, Math.min(...s) / 2 - 0.02))), [s[0], s[1], s[2], r]);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial color={c} metalness={m} roughness={rough} emissive={emi ?? "#000"} emissiveIntensity={emi ? 0.8 : 0} /></mesh>;
};
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; m?: number; rough?: number; rot?: V3 }> = ({ p, r, h, c, m = 0, rough = 0.5, rot = [0, 0, 0] }) => (
  <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r, r, h, 36]} /><meshStandardMaterial color={c} metalness={m} roughness={rough} /></mesh>
);
const Pins: React.FC<{ x0: number; n: number; z: number; y: number }> = ({ x0, n, z, y }) => (<>{Array.from({ length: n }, (_, i) => <RB key={i} p={[x0 + i * 2.54, y, z]} s={[1, 6, 1]} r={0.1} c="#d9b44a" m={1} rough={0.3} />)}</>);

/* timing: [drop-in time] for each part (seconds, from the voice words) */
const TD = { esp: 2.0, drv: 10.0, cells: 18.2, buck: 21.2, chg: 26.0, btn: 30.4, wires: 33.4 };
const drop = (t: number, t0: number) => { const p = clamp((t - t0) / 0.7); return { vis: t >= t0, y: (1 - eb(p)) * 80 }; };

const Esp: React.FC = () => (<group>
  <RB p={[0, 0.8, 0]} s={[52, 1.6, 28]} r={0.4} c="#14181c" rough={0.6} />
  <RB p={[-12, 2.8, 0]} s={[26, 2.6, 18]} r={0.5} c="#aeb3b8" m={1} rough={0.35} />
  <RB p={[14, 1.8, 0]} s={[18, 0.6, 22]} r={0.2} c="#0b0e10" rough={0.8} />
  <RB p={[-27, 2.4, 0]} s={[9, 3, 8]} r={0.4} c="#c9ced3" m={1} rough={0.3} />
  <Pins x0={-24} n={15} z={-12.5} y={-2} /><Pins x0={-24} n={15} z={12.5} y={-2} />
  <RB p={[20, 2, -6]} s={[4, 1.4, 4]} r={0.2} c="#1d1f22" /><RB p={[20, 2, 6]} s={[4, 1.4, 4]} r={0.2} c="#1d1f22" />
  <mesh position={[8, 2, -9]}><sphereGeometry args={[1.1, 12, 12]} /><meshStandardMaterial color="#39ff9a" emissive="#39d98a" emissiveIntensity={1.4} /></mesh>
</group>);
const Drv: React.FC = () => (<group>
  <RB p={[0, 0.8, 0]} s={[20.5, 1.6, 15.5]} r={0.3} c="#5b2a8c" rough={0.5} />
  <RB p={[1, 3, 0]} s={[9, 3.4, 7]} r={0.4} c="#16191c" rough={0.6} />
  <RB p={[1, 5.4, 0]} s={[11, 1.6, 9]} r={0.3} c="#2b3036" m={0.6} rough={0.4} />
  <Cyl p={[-6.5, 2.1, 5]} r={2.2} h={1.8} c="#d9b44a" m={1} rough={0.35} />
  <Pins x0={-10.16} n={8} z={-6.8} y={-2} /><Pins x0={-10.16} n={8} z={6.8} y={-2} />
  <RB p={[-5.5, 2, -4]} s={[3, 2.4, 3]} r={0.3} c="#222" />
</group>);
const Cells: React.FC = () => (<group>
  <RB p={[0, 3, 0]} s={[72, 6, 66]} r={1.5} c="#16181a" rough={0.7} />
  {[-21, 0, 21].map((z, i) => (<group key={i}>
    <Cyl p={[0, 12, z]} r={9} h={65} c="#2f6fb5" rough={0.35} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[0, 12, z]} r={9.05} h={20} c="#d9dde1" rough={0.3} rot={[0, 0, Math.PI / 2]} />
    <Cyl p={[33.4, 12, z]} r={4} h={1.4} c="#c9ced3" m={1} rough={0.3} rot={[0, 0, Math.PI / 2]} />
  </group>))}
</group>);
const Buck: React.FC = () => (<group>
  <RB p={[0, 0.8, 0]} s={[43, 1.6, 21]} r={0.4} c="#1f4fa8" rough={0.5} />
  <Cyl p={[-8, 5.5, 0]} r={7.5} h={9} c="#16181a" rough={0.7} />
  <Cyl p={[-8, 10.3, 0]} r={5} h={1} c="#6b4a2a" m={0.4} rough={0.6} />
  <Cyl p={[12, 5, -5]} r={3.6} h={9} c="#2a2d30" rough={0.5} /><Cyl p={[17, 5, 5]} r={3.6} h={9} c="#2a2d30" rough={0.5} />
  <RB p={[19, 3, -2]} s={[9, 3.6, 7]} r={0.3} c="#16191c" />
  <RB p={[2, 3.2, 8]} s={[8, 4, 8]} r={0.4} c="#2f86d6" rough={0.4} />
</group>);
const Chg: React.FC = () => (<group>
  <RB p={[0, 0.8, 0]} s={[28, 1.6, 20]} r={0.4} c="#1a6b3a" rough={0.5} />
  <RB p={[14.5, 3.2, 0]} s={[9, 3.4, 9]} r={0.6} c="#aeb3b8" m={1} rough={0.3} />
  <RB p={[15, 3.2, 0]} s={[9, 1.9, 6.4]} r={0.5} c="#0b0c0d" />
  <RB p={[-5, 2.2, -4]} s={[6, 2.2, 4]} r={0.3} c="#16191c" /><RB p={[-5, 2.2, 5]} s={[6, 2.2, 4]} r={0.3} c="#16191c" />
  <mesh position={[2, 2, 7]}><sphereGeometry args={[1.3, 12, 12]} /><meshStandardMaterial color="#e03a30" emissive="#e03a30" emissiveIntensity={1.2} /></mesh>
</group>);
const Btn: React.FC = () => (<group rotation={[Math.PI / 2, 0, 0]}>
  <Cyl p={[0, 0, 0]} r={11} h={3} c="#d9dde1" m={1} rough={0.2} />
  <Cyl p={[0, 4, 0]} r={8} h={7} c="#c8342a" rough={0.3} />
  <Cyl p={[0, -6, 0]} r={9} h={9} c="#222" rough={0.6} />
</group>);

/* wires: coloured tubes that draw on */
const WS: { pts: V3[]; c: string; r: number; t0: number }[] = [
  { pts: [[80, 4, -30], [72, 4, -56], [8, 4, -58], [6, 4, 6], [-4, 4, 24]], c: "#d33a30", r: 1.4, t0: 33.5 },
  { pts: [[-4, 4, 30], [22, 4, 60], [40, 4, 52], [36, 4, 36]], c: "#d33a30", r: 1.4, t0: 33.9 },
  { pts: [[34, 4, 24], [16, 4, 2], [-12, 4, -4], [-20, 4, -16]], c: "#d33a30", r: 1.2, t0: 34.3 },
  { pts: [[-4, 4, 34], [14, 4, 20], [24, 4, -6], [32, 4, -22]], c: "#e5822c", r: 1.6, t0: 34.7 },
  { pts: [[-14, 4, -30], [4, 4, -46], [26, 4, -36]], c: "#2e9d4f", r: 1.0, t0: 35.0 },
  { pts: [[-14, 4, -27], [6, 4, -40], [28, 4, -34]], c: "#e8d04a", r: 1.0, t0: 35.1 },
  { pts: [[0, 4, 78], [0, 4, 58], [-28, 4, 8], [-40, 4, -14]], c: "#f0efed", r: 1.0, t0: 35.2 },
];
const Wire: React.FC<{ w: typeof WS[number]; t: number }> = ({ w, t }) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w.pts.map((p) => new THREE.Vector3(...p))), 60, w.r, 8, false), [w]);
  const p = clamp((t - w.t0) / 0.9); if (p <= 0) return null;
  g.setDrawRange(0, Math.floor((g.index!.count * p) / 3) * 3);
  return <mesh geometry={g} castShadow><meshStandardMaterial color={w.c} roughness={0.45} /></mesh>;
};

/* camera: look-at points per time (x, z) and distance */
const CK: [number, number, number, number][] = [
  [0, 0, 0, 560], [1.6, -40, -20, 420], [8.5, -40, -20, 420], [9.8, 30, -26, 300], [15.8, 30, -26, 300], [17.6, -30, 28, 420], [21.0, -20, 30, 400],
  [21.5, 55, 36, 320], [25.0, 55, 36, 320], [25.6, 85, -28, 300], [29.6, 85, -28, 300], [30.2, 0, 60, 360], [32.8, 0, 60, 360], [33.4, 0, 0, 560], [35.8, 0, 0, 540],
];
const camAt = (t: number) => {
  let i = 0; while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const a = CK[i], b = CK[i + 1], u = ss(a[0], b[0], t);
  return { x: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u, d: a[3] + (b[3] - a[3]) * u };
};
const CamRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree(); const c = camAt(t); const cam = camera as THREE.PerspectiveCamera;
  const dir = new THREE.Vector3(0.0, 0.88, 0.48).normalize();
  cam.position.set(c.x + dir.x * c.d, dir.y * c.d, c.z + dir.z * c.d); cam.fov = 34; cam.aspect = 1080 / 1920; cam.lookAt(c.x, 0, c.z); cam.updateProjectionMatrix(); return null;
};

const Scene: React.FC<{ t: number }> = ({ t }) => {
  const lid = ss(0.2, 1.6, t);
  const items: [number, V3, React.ReactNode][] = [
    [TD.esp, [-62, 0, -30], <Esp />], [TD.drv, [32, 0, -30], <Drv />], [TD.cells, [-36, 0, 28], <Cells />], [TD.buck, [58, 0, 36], <Buck />], [TD.chg, [88, 0, -30], <Chg />],
  ];
  return (<group>
    <CamRig t={t} />
    {/* tray */}
    <RB p={[0, -2, 0]} s={[230, 4, 160]} r={2} c="#3e444b" rough={0.55} />
    {[[0, 80, 230, 4], [0, -80, 230, 4], [115, 0, 4, 160], [-115, 0, 4, 160]].map(([x, z, w, d], i) => <RB key={i} p={[x, 7, z]} s={[w, 18, d]} r={1.5} c="#3e444b" rough={0.55} />)}
    <RB p={[117, 4, -30]} s={[3, 7, 11]} r={0.8} c="#0b0c0d" />
    {/* lid lifting away */}
    <group position={[0, 20 + lid * 700, 0]} rotation={[lid * 0.2, 0, 0]}><RB p={[0, 0, 0]} s={[236, 8, 166]} r={2.4} c="#343a40" rough={0.45} /></group>
    {items.map(([t0, p, node], i) => { const d = drop(t, t0); return d.vis ? <group key={i} position={[p[0], 2 + d.y, p[2]]}>{node}</group> : null; })}
    {t >= TD.btn && (() => { const d = drop(t, TD.btn); return <group position={[0, 16 + d.y, 82]}><Btn /></group>; })()}
    {WS.map((w, i) => <Wire key={i} w={w} t={t} />)}
  </group>);
};

const NAMES: [number, number, string][] = [[2.1, 8.8, "ESP32 · THE BRAIN"], [5.5, 8.8, "ESP32 · BUILT-IN WI-FI"], [10.0, 16.0, "DRV8825 · MOTOR DRIVER"], [18.2, 21.0, "3 × RECHARGEABLE CELLS"], [21.4, 25.0, "BUCK CONVERTER"], [26.0, 29.6, "CHARGING + PROTECTION · USB-C"], [30.4, 33.0, "PUSH BUTTON"], [33.4, 35.8, "WIRING (ILLUSTRATION)"]];
export const Part3_3D: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const nm = [...NAMES].reverse().find(([a, b]) => t >= a && t < b);
  const p = nm ? Math.min(1, (t - nm[0]) / 0.3) * Math.min(1, (nm[1] - t) / 0.3) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 1, far: 8000, position: [0, 580, 320] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 } as any}>
        <Env /><ambientLight intensity={0.25} /><hemisphereLight args={["#ffffff", "#9aa3ad", 0.4]} />
        <directionalLight position={[200, 700, 300]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-220} shadow-camera-right={220} shadow-camera-top={200} shadow-camera-bottom={-200} shadow-bias={-0.0003} />
        <directionalLight position={[-300, 200, 200]} intensity={0.5} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.1, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.2} /></mesh>
        <Scene t={t} />
      </ThreeCanvas>
      {nm && <div style={{ position: "absolute", left: 0, right: 0, bottom: 230, textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
        <span style={{ display: "inline-block", padding: "14px 30px", borderRadius: 18, background: "#0C161F", color: "#6DD6CB", fontFamily: "P4Mono, monospace", fontWeight: 700, fontSize: 38, letterSpacing: 3 }}>{nm[2]}</span>
      </div>}
    </AbsoluteFill>
  );
};
