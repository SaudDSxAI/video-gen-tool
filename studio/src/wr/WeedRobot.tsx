import React from "react";
import "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { WPal } from "./palettes";

/* Weed-spraying robot, v2: every part modelled as its own clean unit.
   Local frame: x = right, y = up, z = forward. Wheels sit on the ground (y = 0). */

export const NOZ = 8;
export const H = 0.6;                       // body lift above the wheels
export const NOZ_X = Array.from({ length: NOZ }, (_, i) => -1.0 + (i * 2.0) / (NOZ - 1));
type V3 = [number, number, number];

/** where each part is, for labels/leader lines (robot-local) */
export const ANCHORS: Record<string, V3> = {
  gps: [0, 3.72, -1.65], solar: [0.8, 3.14, -0.8], radar: [0, 1.72, 2.0], thermal: [0.85, 2.25, 1.98],
  camera: [0, 0.86, 2.05], leds: [0.16, 0.8, 2.05], imu: [0, 1.6, 0.1], battery: [0.65, 1.78, 1.05], computer: [0.65, 1.75, 0.05],
  tank: [0, 1.95, -1.15], pump: [-0.85, 1.72, 0.1], wheels: [2.22, 0.62, 1.55], motors: [1.18, 0.62, 1.55], encoders: [0.9, 0.62, 1.55],
  suspension: [0.8, 1.15, 1.55], boom: [0, 0.98, -0.1], nozzles: [0.43, 0.5, -0.1], nozzleMotors: [0.43, 0.8, -0.1], shell: [1.3, 2.1, 0.4],
};

export type WRProps = {
  pal: WPal; xray: number; focus: string | null; t: number; ghost?: number;
  wheelRot?: number; lidarSpin?: number; boomY?: number; ledFlash?: number; camBeam?: number;
  aim?: [number, number][]; spray?: number[]; jetL?: number[]; scale?: number; dataPulse?: number;
};
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type MP = { c: string; o?: number; m?: number; r?: number; em?: string; ei?: number; cc?: number; side?: THREE.Side };
const Mat: React.FC<MP> = ({ c, o = 1, m = 0.25, r = 0.45, em, ei = 0, cc = 0, side }) => (
  <meshPhysicalMaterial color={c} transparent={o < 0.999} opacity={o} metalness={m} roughness={r} emissive={em ?? "#000"} emissiveIntensity={ei} clearcoat={cc} clearcoatRoughness={0.2} depthWrite={o > 0.97} side={side} />
);

/* ---------- high-pressure jet: thin straight stream nozzle → target, splash at the end ---------- */
export const Jet: React.FC<{ t: number; L: number; sp: number; seed: number; color?: string }> = ({ t, L, sp, seed, color = "#E9FBFF" }) => {
  if (sp < 0.02) return null;
  const len = L * Math.min(1, sp * 1.7); const hit = sp > 0.55 ? (sp - 0.55) / 0.45 : 0;
  return (
    <group>
      <mesh position={[0, -len / 2, 0]}><cylinderGeometry args={[0.009, 0.006, len, 8]} /><meshBasicMaterial color={color} transparent opacity={0.95} /></mesh>
      <mesh position={[0, -len / 2, 0]}><cylinderGeometry args={[0.024, 0.014, len, 10, 1, true]} /><meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} /></mesh>
      {Array.from({ length: 7 }, (_, k) => { const p = ((t * 7 + k / 7 + seed * 0.13) % 1) * Math.min(1, len / Math.max(L, 1e-3)); return (
        <mesh key={k} position={[0, -p * L, 0]}><capsuleGeometry args={[0.012, 0.06, 3, 6]} /><meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} /></mesh>
      ); })}
      {hit > 0 && (
        <group position={[0, -L, 0]}>
          {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2 + seed; const p = (t * 5 + rnd(k + seed * 9)) % 1; const r = 0.03 + p * 0.22; return (
            <mesh key={k} position={[Math.cos(a) * r, 0.03 + Math.sin(p * Math.PI) * 0.1, Math.sin(a) * r]}><sphereGeometry args={[0.012 * (1 - p * 0.5), 6, 5]} /><meshBasicMaterial color={color} transparent opacity={hit * (1 - p)} /></mesh>
          ); })}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={0.6 + 0.4 * ((t * 6) % 1)}><ringGeometry args={[0.06, 0.1, 24]} /><meshBasicMaterial color={color} transparent opacity={0.5 * hit} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        </group>
      )}
    </group>
  );
};
/** kept for older scenes */
export const Spray = Jet;

const Gear: React.FC<{ r: number; n: number; w: number; c: string; o: number; rot: number }> = ({ r, n, w, c, o, rot }) => (
  <group rotation={[rot, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r, r, w, 24]} /><Mat c={c} m={0.9} r={0.25} o={o} /></mesh>
    {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return <mesh key={i} position={[0, Math.sin(a) * (r + 0.012), Math.cos(a) * (r + 0.012)]} rotation={[-a, 0, 0]}><boxGeometry args={[w, 0.03, 0.025]} /><Mat c={c} m={0.9} r={0.25} o={o} /></mesh>; })}
  </group>
);

export const WeedRobot: React.FC<WRProps> = ({ pal, xray, focus, t, ghost = 0, wheelRot = 0, lidarSpin = 0, boomY = 0.95, ledFlash = 0, camBeam = 0, aim, spray, jetL, scale = 1, dataPulse = 0 }) => {
  const see = Math.max(xray, ghost);                                   // how open the body is
  const inside = focus === "battery" || focus === "tank" || focus === "pump";          // one continuous "inside the body" view
  const drive = focus === "motors" || focus === "encoders";                              // motor + gearbox + encoder are one unit
  const same = (k: string) => (focus === k) || (focus === "boom" && (k === "nozzles" || k === "nozzleMotors" || k === "camera")) || (focus === "leds" && k === "camera") || (inside && (k === "battery" || k === "tank" || k === "pump")) || (drive && (k === "motors" || k === "encoders"));
  const res = inside ? 0 : focus === "imu" ? 0.4 : 0.07;
  const clear = inside && ghost > 0.95;                              // roof, mast and front sensors are removed completely so the inside is never hidden                          // how much of the other parts stays visible
  const g = (k: string) => (focus && !same(k) ? 1 - (1 - res) * ghost : 1);   // ghost everything except the focus group
  const gSh = inside ? 1 - 0.55 * ghost : g("shell");
  const gl = (k: string) => (focus === k && k !== "wheels" ? 0.02 + 0.03 * (0.5 + 0.5 * Math.sin(t * 4)) : 0);
  const inner = (k: string) => see * g(k);                              // parts inside the body
  const shellO = focus === "shell" ? 1 : 1 - 0.9 * see;

  const shellGeo = React.useMemo(() => new RoundedBoxGeometry(2.6, 1.0, 3.7, 4, 0.16), []);
  const shellEdges = React.useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 1.0, 3.7)), []);
  const radomeGeo = React.useMemo(() => new RoundedBoxGeometry(0.62, 0.34, 0.1, 3, 0.04), []);
  const tankGeo = React.useMemo(() => new RoundedBoxGeometry(1.8, 0.8, 1.0, 4, 0.12), []);
  const springGeo = React.useMemo(() => {
    const pts: THREE.Vector3[] = []; const N = 6 * 16;
    for (let i = 0; i <= N; i++) { const a = (i / 16) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 0.085, i / N, Math.sin(a) * 0.085)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.012, 6, false);
  }, []);
  const tube = (pts: V3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 32, r, 8, false);
  const camCurve = React.useMemo(() => new THREE.CatmullRomCurve3(([[0, 0.5, 2.0], [0, 0.75, 1.8], [0.3, 1.0, 1.0], [0.55, 1.0, 0.2]] as V3[]).map((p) => new THREE.Vector3(...p))), []);
  const wires = React.useMemo(() => [-1, 1].map((sx) => {
    const mk = (ds: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ds.map(([d, y, z]) => new THREE.Vector3(-sx * d, y, z))), 40, r, 8, false);
    const motor = [["#E23B3B", 0.05], ["#17191c", -0.05]] as [string, number][]; const enc = [["#FFD21F", -0.1], ["#3DDC6B", 0.0], ["#3D8BFF", 0.1]] as [string, number][];
    return [
      ...motor.map(([c, z]) => ({ c, enc: false, geo: mk([[0.995, 0.15, z], [1.07, 0.3, z * 1.1], [1.15, 0.62, z * 1.3], [1.2, 0.93, z * 1.2]], 0.017) })),
      ...enc.map(([c, z]) => ({ c, enc: true, geo: mk([[1.095, 0.12, z * 0.6], [1.14, 0.3, z * 0.9], [1.17, 0.62, z], [1.2, 0.93, z * 0.9]], 0.009) })),
    ];
  }), []);
  const beamGeo = React.useMemo(() => new THREE.ConeGeometry(1, 1, 4, 1, true).rotateY(Math.PI / 4), []);
  const hoses = React.useMemo(() => ({
    tankPump: tube([[-0.62, 1.03, -1.15], [-0.8, 1.05, -0.8], [-0.85, 1.1, -0.4], [-0.86, 1.3, 0.0]], 0.03),
    pumpBoom: tube([[-0.95, 1.3, 0.2], [-1.0, 0.95, 0.1], [-0.7, 0.5, 0.0], [-0.25, 0.9 - H, -0.1]], 0.03),
    camCable: tube([[0, 0.5, 2.0], [0, 0.75, 1.8], [0.3, 1.0, 1.0], [0.55, 1.0, 0.2]], 0.016),
    power: tube([[0.45, 1.4, 0.8], [0.5, 1.5, 0.5], [0.55, 1.2, 0.3]], 0.03),
    lidarCable: tube([[0.12, 2.6, 1.92], [0.3, 2.52, 1.75], [0.45, 2.0, 1.5], [0.6, 1.8, 0.6]], 0.016),
  }), []);

  /* ---------- wheel: tyre + rim, gear motor (gearbox shows gears when focused), optical encoder ---------- */
  const wheel = (sx: number, z: number) => {
    const ow = inside ? 1 - 0.75 * ghost : g("wheels"), om = g("motors"), oe = g("encoders");
    const gearsOpen = focus === "motors" ? ghost : 0;
    return (
      <group position={[sx * 1.95, 0.62, z]}>
        <group rotation={[wheelRot, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.6, 0.6, 0.48, 40]} /><Mat c="#16181b" r={0.9} m={0.02} o={ow} em={pal.accent} ei={gl("wheels") * 0.4} /></mesh>
          {Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return (
            <group key={i} position={[0, Math.sin(a) * 0.62, Math.cos(a) * 0.62]} rotation={[-a + Math.PI / 2, 0, 0]}>
              <mesh position={[0.12, 0, 0]} rotation={[0, 0.5, 0]}><boxGeometry args={[0.24, 0.07, 0.07]} /><Mat c="#0e0f11" r={0.95} m={0} o={ow} /></mesh>
              <mesh position={[-0.12, 0, 0]} rotation={[0, -0.5, 0]}><boxGeometry args={[0.24, 0.07, 0.07]} /><Mat c="#0e0f11" r={0.95} m={0} o={ow} /></mesh>
            </group>
          ); })}
          <mesh rotation={[0, 0, Math.PI / 2]} position={[sx * 0.2, 0, 0]}><cylinderGeometry args={[0.36, 0.36, 0.08, 32]} /><Mat c="#9aa3ad" m={0.85} r={0.28} o={ow} /></mesh>
          {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[sx * 0.25, Math.sin(a) * 0.2, Math.cos(a) * 0.2]} rotation={[-a, 0, 0]}><boxGeometry args={[0.04, 0.3, 0.07]} /><Mat c="#6c7480" m={0.85} r={0.3} o={ow} /></mesh>; })}
          <mesh rotation={[0, 0, Math.PI / 2]} position={[sx * 0.27, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.05, 20]} /><Mat c={pal.accent} m={0.5} r={0.3} o={ow} em={pal.accent} ei={0.3} /></mesh>
        </group>
        {/* ===== DRIVE UNIT (inboard of the tyre): gearbox in front, motor, encoder at the back, 5 wires ===== */}
        {/* gearbox: housing, flange, bolt ring, output hub joined to the wheel hub */}
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.39, 0, 0]}><cylinderGeometry args={[0.27, 0.27, 0.22, 36]} /><Mat c="#3b4148" m={0.8} r={0.35} o={om * (1 - 0.7 * gearsOpen)} em={pal.accent} ei={gl("motors") * 0.6} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.275, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.035, 36]} /><Mat c="#9aa3ad" m={0.85} r={0.3} o={om} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.27, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.06, 24]} /><Mat c="#cfd5dc" m={0.9} r={0.2} o={om} /></mesh>
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[-sx * 0.29, Math.sin(a) * 0.25, Math.cos(a) * 0.25]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 0.02, 8]} /><Mat c="#e7ecf1" m={0.9} r={0.2} o={om} /></mesh>; })}
          {Array.from({ length: 6 }, (_, i) => <mesh key={i} rotation={[0, 0, Math.PI / 2]} position={[-sx * (0.31 + i * 0.03), 0, 0]}><cylinderGeometry args={[0.275, 0.275, 0.006, 36]} /><Mat c="#20242a" o={om * (1 - 0.7 * gearsOpen)} /></mesh>)}
          {gearsOpen > 0.05 && (
            <group position={[-sx * 0.39, 0, 0]}>
              <Gear r={0.07} n={10} w={0.1} c="#d9b24a" o={gearsOpen} rot={wheelRot * 4} />
              {[0, 1, 2].map((k) => { const a = (k / 3) * Math.PI * 2 + wheelRot; return <group key={k} position={[0, Math.sin(a) * 0.15, Math.cos(a) * 0.15]}><Gear r={0.06} n={9} w={0.1} c="#c8cdd4" o={gearsOpen} rot={-wheelRot * 5} /></group>; })}
            </group>
          )}
        </group>
        {/* electric motor: aluminium can, end bells, label band, power lugs, rear shaft */}
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.725, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.45, 36]} /><Mat c="#b4bcc6" m={0.9} r={0.25} o={om} em={pal.accent} ei={gl("motors")} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.725, 0, 0]}><cylinderGeometry args={[0.206, 0.206, 0.17, 36]} /><Mat c="#1E3F73" m={0.3} r={0.5} o={om} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 0.725, 0, 0]}><cylinderGeometry args={[0.209, 0.209, 0.02, 36]} /><Mat c="#F2F4F1" m={0.1} r={0.5} o={om} /></mesh>
          {[0.525, 0.925].map((d) => <mesh key={d} rotation={[0, 0, Math.PI / 2]} position={[-sx * d, 0, 0]}><cylinderGeometry args={[0.218, 0.218, 0.055, 36]} /><Mat c="#2a2f36" m={0.7} r={0.35} o={om} /></mesh>)}
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[-sx * 0.925, Math.sin(a) * 0.19, Math.cos(a) * 0.19]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, 0.065, 8]} /><Mat c="#cfd5dc" m={0.9} o={om} /></mesh>; })}
          {[[0.05, "#E23B3B"], [-0.05, "#17191c"]].map(([zz, cc]) => <mesh key={cc as string} position={[-sx * 0.975, 0.14, zz as number]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.026, 0.026, 0.05, 12]} /><Mat c={cc as string} m={0.5} o={om} /></mesh>)}
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 1.0, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.1, 12]} /><Mat c="#cfd5dc" m={0.95} r={0.2} o={om} /></mesh>
        </group>
        {/* optical encoder on the rear shaft: slotted disc, U-fork sensor, circuit board with connector */}
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-sx * 1.09, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.022, 36]} /><Mat c="#0E5A45" r={0.5} o={oe} em={pal.glow} ei={gl("encoders") * 0.4} /></mesh>
          <group position={[-sx * 1.02, 0, 0]} rotation={[wheelRot * 6, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.012, 40]} /><Mat c="#1a1d22" m={0.6} r={0.3} o={oe} em={pal.glow} ei={gl("encoders") * 0.5} /></mesh>
            {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <mesh key={i} position={[0, Math.sin(a) * 0.13, Math.cos(a) * 0.13]} rotation={[-a, 0, 0]}><boxGeometry args={[0.016, 0.05, 0.014]} /><Mat c="#e8edf2" m={0.6} r={0.3} o={oe} em="#ffffff" ei={0.2} /></mesh>; })}
          </group>
          <group position={[-sx * 1.02, 0.14, 0]}>
            <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.1, 0.05, 0.1]} /><Mat c="#20242a" o={oe} em={pal.glow} ei={gl("encoders")} /></mesh>
            {[-1, 1].map((s2) => <mesh key={s2} position={[s2 * 0.035, 0.0, 0]}><boxGeometry args={[0.03, 0.1, 0.08]} /><Mat c="#20242a" o={oe} /></mesh>)}
            <mesh position={[sx * 0.055, 0.0, 0]}><sphereGeometry args={[0.014, 8, 6]} /><meshBasicMaterial color="#FF3B30" transparent opacity={oe} /></mesh>
          </group>
          <mesh position={[-sx * 1.085, 0.13, 0.0]}><boxGeometry args={[0.012, 0.07, 0.14]} /><Mat c="#111" o={oe} /></mesh>
          {wires[sx > 0 ? 1 : 0].map((wr, i) => <mesh key={i} geometry={wr.geo}><Mat c={wr.c} m={0.1} r={0.55} o={wr.enc ? oe : om} /></mesh>)}
          <mesh position={[-sx * 1.2, 0.93, 0.03]}><boxGeometry args={[0.09, 0.07, 0.24]} /><Mat c="#20242a" o={Math.max(om, oe)} /></mesh>
        </group>
      </group>
    );
  };

  const rod = (a: V3, b: V3, r: number, c: string, o: number, ei = 0) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const d = B.clone().sub(A); const L = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return <mesh position={A.clone().add(B).multiplyScalar(0.5).toArray() as V3} quaternion={q}><cylinderGeometry args={[r, r, L, 14]} /><Mat c={c} m={0.7} r={0.35} o={o} em={pal.accent} ei={ei} /></mesh>;
  };
  /* ---------- swing arm + coil-over shock ---------- */
  const susp = (sx: number, z: number) => {
    const o = g("suspension"), e = gl("suspension");
    const lo = new THREE.Vector3(sx * 0.8, 0.98, z), up = new THREE.Vector3(sx * 0.68, H + 0.88, z);
    const d = up.clone().sub(lo); const L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return (
      <group>
        <mesh position={[sx * 0.78, 0.62, z]}><boxGeometry args={[0.08, 0.9, 0.34]} /><Mat c={pal.frame} m={0.7} r={0.35} o={o} em={pal.accent} ei={e} /></mesh>
        <mesh position={[sx * 0.97, 0.62, z]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.24, 0.025, 8, 28]} /><Mat c="#aab1ba" m={0.9} r={0.25} o={o} /></mesh>
        {rod([sx * 0.8, 0.42, z + 0.14], [sx * 0.5, 1.28, z + 0.06], 0.045, pal.frame, o, e)}
        {rod([sx * 0.8, 0.42, z - 0.14], [sx * 0.5, 1.28, z - 0.06], 0.045, pal.frame, o, e)}
        <mesh position={[sx * 0.5, H + 0.84, z]}><boxGeometry args={[0.2, 0.4, 0.4]} /><Mat c={pal.frame} m={0.6} r={0.4} o={o} /></mesh>
        <mesh position={[sx * 0.68, H + 0.9, z]}><boxGeometry args={[0.16, 0.08, 0.3]} /><Mat c={pal.frame} m={0.6} o={o} /></mesh>
        {[lo, up].map((v, i) => <mesh key={i} position={v.toArray() as V3} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.3, 14]} /><Mat c="#cfd5dc" m={0.95} r={0.2} o={o} /></mesh>)}
        <group position={lo.toArray() as V3} quaternion={q}>
          <mesh position={[0, L * 0.2, 0]}><cylinderGeometry args={[0.05, 0.05, L * 0.4, 16]} /><Mat c="#14161a" m={0.6} r={0.3} o={o} em={pal.accent} ei={e} /></mesh>
          <mesh position={[0, L * 0.45, 0]}><cylinderGeometry args={[0.14, 0.14, 0.025, 20]} /><Mat c={pal.accent} m={0.5} r={0.3} o={o} /></mesh>
          <mesh position={[0, L * 0.7, 0]}><cylinderGeometry args={[0.022, 0.022, L * 0.6, 12]} /><Mat c="#e7ecf1" m={1} r={0.12} o={o} /></mesh>
          <mesh position={[0, L * 0.92, 0]}><cylinderGeometry args={[0.14, 0.14, 0.025, 20]} /><Mat c={pal.accent} m={0.5} r={0.3} o={o} /></mesh>
          <mesh position={[0, L * 0.46, 0]} scale={[1, L * 0.45, 1]}><primitive object={springGeo} attach="geometry" /><Mat c="#E2552B" m={0.5} r={0.4} o={o} /></mesh>
        </group>
      </group>
    );
  };

  /* ---------- one nozzle unit: hose tee, pan servo, tilt bracket, solenoid valve, brass tip, jet ---------- */
  const nozzle = (i: number) => {
    const [pan, tilt] = aim?.[i] ?? [0, 0]; const sp = spray?.[i] ?? 0;
    const L = jetL?.[i] ?? Math.max(0.25, boomY - 0.62) / Math.max(0.35, Math.cos(tilt));
    const os = g("nozzleMotors"), on = g("nozzles");
    return (
      <group key={i} position={[NOZ_X[i], -0.06, 0]}>
        <mesh position={[0, 0.1, 0.05]}><cylinderGeometry args={[0.022, 0.022, 0.12, 8]} /><Mat c="#1f6fb5" m={0.4} o={on} /></mesh>
        {/* pan servo */}
        <mesh position={[0, -0.04, 0]}><boxGeometry args={[0.14, 0.12, 0.2]} /><Mat c="#1d2329" m={0.4} r={0.4} o={os} em={pal.accent} ei={gl("nozzleMotors")} /></mesh>
        <mesh position={[0, -0.04, 0.101]}><boxGeometry args={[0.1, 0.05, 0.004]} /><Mat c={pal.accent} em={pal.accent} ei={0.5} o={os} /></mesh>
        <group position={[0, -0.12, 0]} rotation={[0, pan, 0]}>
          <mesh><cylinderGeometry args={[0.045, 0.045, 0.03, 16]} /><Mat c="#e7ecf1" m={0.9} r={0.2} o={os} /></mesh>
          {/* tilt bracket (U) */}
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.06, -0.06, 0]}><boxGeometry args={[0.015, 0.1, 0.06]} /><Mat c="#b8bfc9" m={0.85} r={0.3} o={os} /></mesh>)}
          <group position={[0, -0.09, 0]} rotation={[tilt, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.018, 0.018, 0.13, 10]} /><Mat c="#cfd5dc" m={0.9} o={os} /></mesh>
            {/* solenoid valve */}
            <mesh position={[0, -0.05, 0]}><boxGeometry args={[0.08, 0.07, 0.08]} /><Mat c="#2f3640" m={0.6} r={0.35} o={on} em={pal.accent} ei={gl("nozzles")} /></mesh>
            <mesh position={[0, -0.05, -0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 14]} /><Mat c="#B8733A" m={0.8} r={0.3} o={on} /></mesh>
            {/* brass nozzle tip */}
            <mesh position={[0, -0.12, 0]}><cylinderGeometry args={[0.022, 0.014, 0.07, 14]} /><Mat c="#D4A23A" m={0.95} r={0.22} o={on} em={pal.accent} ei={gl("nozzles") * 0.6} /></mesh>
            <mesh position={[0, -0.158, 0]}><cylinderGeometry args={[0.008, 0.008, 0.01, 8]} /><meshBasicMaterial color="#111" /></mesh>
            <group position={[0, -0.16, 0]}><Jet t={t} L={L} sp={sp} seed={i} /></group>
          </group>
        </group>
      </group>
    );
  };

  return (
    <group scale={scale}>
      {wheel(1, 1.55)}{wheel(-1, 1.55)}{wheel(1, -1.55)}{wheel(-1, -1.55)}
      {susp(1, 1.55)}{susp(-1, 1.55)}{susp(1, -1.55)}{susp(-1, -1.55)}

      <group position={[0, H, 0]}>
        {/* frame + floor */}
        {[-1.25, 1.25].map((x) => <mesh key={x} position={[x, 0.98, 0]}><boxGeometry args={[0.14, 0.14, 4.1]} /><Mat c={pal.frame} m={0.6} r={0.4} o={gSh} /></mesh>)}
        {[-1.95, 0, 1.95].map((z) => <mesh key={z} position={[0, 0.98, z]}><boxGeometry args={[2.64, 0.14, 0.14]} /><Mat c={pal.frame} m={0.6} r={0.4} o={gSh} /></mesh>)}
        <mesh position={[0, 0.92, 0]}><boxGeometry args={[2.5, 0.04, 3.9]} /><Mat c={pal.bodyDark} m={0.3} r={0.6} o={inside ? 0.85 : gSh * (1 - 0.5 * see)} /></mesh>
        {/* body shell */}
        {!clear && <mesh geometry={shellGeo} position={[0, 1.45, 0]}><Mat c={pal.body} m={0.15} r={0.35} cc={1} o={inside ? 0.16 : focus === "imu" ? 0.2 : shellO * g("shell")} em={pal.accent} ei={gl("shell")} /></mesh>}
        {clear && <lineSegments geometry={shellEdges} position={[0, 1.45, 0]}><lineBasicMaterial color={pal.accent} transparent opacity={0.55} /></lineSegments>}
                {Array.from({ length: 7 }, (_, i) => <React.Fragment key={i}>{[-1.31, 1.31].map((x) => <mesh key={x} position={[x, 1.35, -0.9 + i * 0.3]}><boxGeometry args={[0.02, 0.35, 0.1]} /><Mat c={pal.bodyDark} o={shellO * g("shell")} /></mesh>)}</React.Fragment>)}
        <mesh position={[0, 1.8, 1.86]}><boxGeometry args={[2.0, 0.05, 0.05]} /><Mat c="#fff" em={pal.glow} ei={1.0} o={shellO * g("shell")} /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 1.0, 1.48, 1.87]}><boxGeometry args={[0.34, 0.16, 0.06]} /><Mat c="#fff" em={pal.led} ei={1.1} o={shellO * g("shell")} /></mesh>)}
        <mesh position={[0.9, 1.5, -1.87]}><cylinderGeometry args={[0.07, 0.07, 0.05, 16]} /><Mat c="#E03030" em="#E03030" ei={0.6} o={shellO * g("shell")} /></mesh>

        {/* ===== RADAR (front, centre): white radome; antenna board shows through when focused ===== */}
        {!clear && <group position={[0, 1.12, 1.93]}>
          <mesh position={[0, 0, -0.05]}><boxGeometry args={[0.58, 0.3, 0.08]} /><Mat c="#1b1f24" m={0.5} r={0.35} o={g("radar")} /></mesh>
          <mesh geometry={radomeGeo} position={[0, 0, 0.03]}><Mat c="#ECEFF2" m={0.05} r={0.35} cc={0.6} o={g("radar") * (focus === "radar" ? 1 - 0.6 * ghost : 1)} em={pal.accent} ei={gl("radar") * 0.5} /></mesh>
          <mesh position={[0, 0, 0.0]}><boxGeometry args={[0.5, 0.26, 0.01]} /><Mat c="#0E6B4A" o={g("radar")} /></mesh>
          {Array.from({ length: 3 }, (_, r) => Array.from({ length: 8 }, (_, c) => <mesh key={`${r}${c}`} position={[-0.21 + c * 0.06, -0.07 + r * 0.07, 0.008]}><boxGeometry args={[0.035, 0.035, 0.003]} /><Mat c="#D9B24A" m={0.95} r={0.2} o={g("radar")} /></mesh>))}
        </group>}
        {/* ===== THERMAL CAMERA (front right): housing, sun shield, germanium lens ===== */}
        {!clear && <group position={[0.85, 1.62, 1.95]}>
          <mesh><boxGeometry args={[0.34, 0.28, 0.3]} /><Mat c="#2a2f36" m={0.6} r={0.35} o={g("thermal")} em={pal.glow} ei={gl("thermal")} /></mesh>
          <mesh position={[0, 0.17, 0.06]}><boxGeometry args={[0.4, 0.03, 0.44]} /><Mat c="#3a4048" m={0.6} o={g("thermal")} /></mesh>
          <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.11, 0.08, 28]} /><Mat c="#111317" m={0.8} o={g("thermal")} /></mesh>
          <mesh position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.095, 0.012, 8, 28]} /><Mat c="#D4A23A" m={0.95} r={0.2} o={g("thermal")} /></mesh>
          <mesh position={[0, 0, 0.222]}><circleGeometry args={[0.083, 28]} /><meshPhysicalMaterial color="#2B1A3D" metalness={0.9} roughness={0.08} iridescence={1} transparent opacity={g("thermal")} /></mesh>
          <mesh position={[-0.12, -0.1, 0.152]}><circleGeometry args={[0.012, 10]} /><meshBasicMaterial color="#FF5A1F" transparent opacity={g("thermal")} /></mesh>
        </group>}
        {/* ===== IMU (centre of the robot, inside) ===== */}
        {see > 0.02 && (
          <group position={[0, 0.99, 0.1]}>
            <mesh><boxGeometry args={[0.28, 0.02, 0.28]} /><Mat c="#0E6B4A" o={inner("imu")} em={pal.glow} ei={gl("imu")} /></mesh>
            <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.1, 0.04, 0.1]} /><Mat c="#111" o={inner("imu")} /></mesh>
            {[[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z], k) => <mesh key={k} position={[x, -0.035, z]}><cylinderGeometry args={[0.012, 0.012, 0.05, 8]} /><Mat c="#cfd5dc" m={0.9} o={inner("imu")} /></mesh>)}
            {focus === "imu" && ghost > 0.1 && ([[1, 0, 0, "#FF4D4D"], [0, 1, 0, "#79FF4D"], [0, 0, 1, "#4DA3FF"]] as [number, number, number, string][]).map(([x, y, z, c], k) => (
              <group key={k}><mesh position={[x * 0.35, 0.03 + y * 0.35, z * 0.35]} rotation={[z ? Math.PI / 2 : 0, 0, x ? -Math.PI / 2 : 0]}><cylinderGeometry args={[0.015, 0.015, 0.7, 8]} /><meshBasicMaterial color={c} transparent opacity={ghost} /></mesh>
                <mesh position={[x * 0.72, 0.03 + y * 0.72, z * 0.72]} rotation={[z ? Math.PI / 2 : 0, 0, x ? -Math.PI / 2 : 0]}><coneGeometry args={[0.05, 0.12, 12]} /><meshBasicMaterial color={c} transparent opacity={ghost} /></mesh></group>
            ))}
          </group>
        )}
        {/* ===== INSIDE ===== */}
        {see > 0.02 && (
          <group>
            {/* backup battery pack (small): casing, cells, nickel strips, BMS board, terminals. Sits on the floor, front right */}
            <group position={[0.65, 0.94, 1.05]}>
              <mesh position={[0, 0.07, 0]}><boxGeometry args={[1.0, 0.14, 0.7]} /><Mat c="#2a2f36" m={0.4} r={0.5} o={inner("battery")} em={pal.accent} ei={gl("battery") * 0.6} /></mesh>
              {Array.from({ length: 5 }, (_, i) => Array.from({ length: 4 }, (_, j) => <mesh key={`${i}-${j}`} position={[-0.36 + i * 0.18, 0.28, -0.27 + j * 0.18]}><cylinderGeometry args={[0.075, 0.075, 0.28, 16]} /><Mat c={j % 2 ? "#2F7DD1" : "#3B8FE0"} m={0.4} r={0.35} o={inner("battery")} em={pal.accent} ei={gl("battery") * 0.35} /></mesh>))}
              {Array.from({ length: 4 }, (_, j) => <mesh key={j} position={[0, 0.425, -0.27 + j * 0.18]}><boxGeometry args={[0.86, 0.008, 0.06]} /><Mat c="#cfd5dc" m={0.95} r={0.2} o={inner("battery")} /></mesh>)}
              <mesh position={[0.28, 0.44, 0.0]}><boxGeometry args={[0.3, 0.02, 0.14]} /><Mat c="#0E6B4A" o={inner("battery")} /></mesh>
              {[-1, 1].map((s2) => <mesh key={s2} position={[s2 * 0.4, 0.45, -0.28]}><cylinderGeometry args={[0.04, 0.04, 0.07, 12]} /><Mat c={s2 > 0 ? "#E23B3B" : "#222"} o={inner("battery")} /></mesh>)}
            </group>
            {/* AI computer: carrier board, module, finned heatsink, fan, ports */}
            <group position={[0.65, 1.05, 0.05]}>
              <mesh><boxGeometry args={[0.78, 0.03, 0.6]} /><Mat c="#0E5A45" r={0.45} o={inner("computer")} em={pal.glow} ei={gl("computer") * 0.4} /></mesh>
              {[[-0.34, -0.25], [0.34, -0.25], [-0.34, 0.25], [0.34, 0.25]].map(([x, z], k) => <mesh key={k} position={[x, -0.055, z]}><cylinderGeometry args={[0.025, 0.025, 0.11, 10]} /><Mat c="#cfd5dc" m={0.9} o={inner("computer")} /></mesh>)}
              {[[-0.28, 0.05, 0.2], [-0.28, 0.05, 0.05], [0.3, 0.04, 0.22]].map((p, k) => <mesh key={k} position={p as V3}><boxGeometry args={[0.1, 0.05, 0.08]} /><Mat c="#111" o={inner("computer")} /></mesh>)}
              {[-0.16, 0.0, 0.16].map((z) => <mesh key={z} position={[-0.38, 0.06, z]}><boxGeometry args={[0.06, 0.08, 0.1]} /><Mat c="#aab1ba" m={0.9} r={0.25} o={inner("computer")} /></mesh>)}
              <mesh position={[0.05, 0.05, -0.05]}><boxGeometry args={[0.42, 0.05, 0.36]} /><Mat c="#1b1f24" o={inner("computer")} /></mesh>
              {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[-0.13 + i * 0.03, 0.15, -0.05]}><boxGeometry args={[0.012, 0.14, 0.36]} /><Mat c="#c4ccd6" m={0.9} r={0.25} o={inner("computer")} /></mesh>)}
              <group position={[0.05, 0.24, -0.05]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.13, 0.015, 8, 30]} /><Mat c="#1b1f24" o={inner("computer")} /></mesh>
                <group rotation={[0, t * 25, 0]}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} rotation={[0.4, (i / 7) * Math.PI * 2, 0]} position={[Math.cos((i / 7) * Math.PI * 2) * 0.06, 0, -Math.sin((i / 7) * Math.PI * 2) * 0.06]}><boxGeometry args={[0.1, 0.008, 0.04]} /><Mat c="#2a3038" o={inner("computer")} /></mesh>)}</group>
                <mesh><cylinderGeometry args={[0.03, 0.03, 0.02, 14]} /><Mat c={pal.accent} em={pal.accent} ei={0.6} o={inner("computer")} /></mesh>
              </group>
              <mesh position={[0.3, 0.05, -0.22]}><boxGeometry args={[0.03, 0.02, 0.03]} /><meshBasicMaterial color={Math.floor(t * 4) % 2 ? pal.accent : "#103010"} transparent opacity={inner("computer")} /></mesh>
            </group>
            {/* tank: white plastic (HDPE), green weedkiller visible inside, level marks, cap, outlet to the pump */}
            <group position={[0, 1.35, -1.15]}>
              {[-0.6, 0.6].map((x) => <mesh key={x} position={[x, -0.43, 0]}><boxGeometry args={[0.2, 0.05, 0.9]} /><Mat c="#20242a" o={inner("tank")} /></mesh>)}
              <mesh geometry={tankGeo}><Mat c="#F2F4F1" m={0.0} r={0.35} cc={0.4} o={inner("tank") * 0.3} side={THREE.DoubleSide} /></mesh>
              <mesh position={[0, -0.13, 0]}><boxGeometry args={[1.7, 0.5, 0.9]} /><Mat c="#8BE34F" m={0.05} r={0.15} o={inner("tank") * 0.95} em="#8BE34F" ei={0.45} /></mesh>
              <mesh position={[0, 0.125, 0]}><boxGeometry args={[1.7, 0.01, 0.9]} /><Mat c="#C9FF8A" o={inner("tank") * 0.9} em="#C9FF8A" ei={0.3} /></mesh>
              {[-0.25, -0.05, 0.15].map((y) => <mesh key={y} position={[0.91, y, 0.32]}><boxGeometry args={[0.004, 0.012, 0.18]} /><meshBasicMaterial color="#1b1f24" transparent opacity={inner("tank")} /></mesh>)}
              <mesh position={[0.5, 0.45, 0]}><cylinderGeometry args={[0.12, 0.12, 0.09, 22]} /><Mat c="#E2552B" o={inner("tank")} /></mesh>
              <mesh position={[-0.62, -0.32, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.14, 12]} /><Mat c="#cfd5dc" m={0.9} o={inner("tank")} /></mesh>
            </group>
            {/* diaphragm pump: motor can + round pump head with screws + barbs */}
            <group position={[-0.85, 1.12, 0.1]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.12]}><cylinderGeometry args={[0.13, 0.13, 0.28, 22]} /><Mat c="#aeb6c0" m={0.85} r={0.3} o={inner("pump")} em={pal.accent} ei={gl("pump")} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}><cylinderGeometry args={[0.17, 0.17, 0.16, 26]} /><Mat c="#1b1f24" m={0.4} o={inner("pump")} /></mesh>
              {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.185]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.015, 0.015, 0.02, 8]} /><Mat c="#cfd5dc" m={0.9} o={inner("pump")} /></mesh>; })}
              {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0.16, 0.1]}><cylinderGeometry args={[0.025, 0.025, 0.1, 10]} /><Mat c="#cfd5dc" m={0.9} o={inner("pump")} /></mesh>)}
            </group>
            <mesh geometry={hoses.tankPump}><Mat c="#1f6fb5" r={0.5} o={inner("pump")} /></mesh>
            <mesh geometry={hoses.power}><Mat c="#E23B3B" r={0.6} o={inner("battery") * 0.8} /></mesh>
          </group>
        )}
        <mesh geometry={hoses.pumpBoom}><Mat c="#1f6fb5" r={0.5} o={Math.max(see, 0.6) * g("pump")} /></mesh>
        <mesh geometry={hoses.camCable}><Mat c="#2b2f36" r={0.6} o={Math.max(g("camera"), dataPulse)} /></mesh>
        {dataPulse > 0.01 && Array.from({ length: 6 }, (_, k) => { const p = (t * 0.9 + k / 6) % 1; const v = camCurve.getPointAt(p); return <mesh key={k} position={[v.x, v.y, v.z]}><sphereGeometry args={[0.04, 10, 8]} /><meshBasicMaterial color={pal.accent} transparent opacity={dataPulse} /></mesh>; })}

        {/* ===== SOLAR ROOF ===== */}
        {!clear && <group position={[0, 2.5, 0]}>
          {[[-1.25, 1.75], [1.25, 1.75], [-1.25, -1.75], [1.25, -1.75]].map(([x, z], i) => <mesh key={i} position={[x, -0.52, z]}><cylinderGeometry args={[0.05, 0.05, 1.0, 10]} /><Mat c={pal.frame} m={0.7} r={0.3} o={g("solar")} /></mesh>)}
          <mesh><boxGeometry args={[3.1, 0.07, 4.3]} /><Mat c="#aab1ba" m={0.8} r={0.3} o={g("solar")} em={pal.accent} ei={gl("solar") * 0.5} /></mesh>
          {Array.from({ length: 6 }, (_, i) => Array.from({ length: 9 }, (_, j) => (
            <mesh key={`${i}-${j}`} position={[-1.275 + i * 0.51, 0.045, -1.84 + j * 0.46]}><boxGeometry args={[0.47, 0.02, 0.42]} /><Mat c={pal.solar} m={0.5} r={0.15} cc={1} o={g("solar")} em={pal.solar} ei={0.15 + gl("solar") * 0.8} /></mesh>
          )))}
          {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-1.02 + i * 0.51, 0.058, 0]}><boxGeometry args={[0.012, 0.004, 4.1]} /><Mat c="#cfd5dc" m={0.9} r={0.2} o={g("solar")} /></mesh>)}
        </group>}
        {/* ===== GPS: mast + RTK antenna puck + beacon ===== */}
        {!clear && <group position={[0, 2.54, -1.65]}>
          <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.03, 0.03, 0.4, 10]} /><Mat c="#aab1ba" m={0.9} o={g("gps")} /></mesh>
          <mesh position={[0, 0.41, 0]}><cylinderGeometry args={[0.24, 0.24, 0.02, 30]} /><Mat c="#aab1ba" m={0.9} o={g("gps")} /></mesh>
          <mesh position={[0, 0.46, 0]}><cylinderGeometry args={[0.2, 0.22, 0.08, 30]} /><Mat c="#f1f3f5" m={0.1} r={0.35} cc={1} o={g("gps")} em={pal.accent} ei={gl("gps")} /></mesh>
          <mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.19, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c="#f1f3f5" m={0.1} r={0.35} cc={1} o={g("gps")} /></mesh>
          <mesh position={[0.9, 0.06, 0]}><cylinderGeometry args={[0.07, 0.07, 0.14, 14]} /><Mat c="#FFB020" em="#FFB020" ei={0.5 + 0.5 * Math.sin(t * 7)} o={g("shell")} /></mesh>
        </group>}

        {/* ===== ONE DOWNWARD CAMERA with LED ring light (front, under the body) ===== */}
        <group position={[0, 0.45 + (boomY - 0.95), 2.02]}>
          {[-1.15, 1.15].map((x) => <mesh key={x} position={[x, 0.6 - (boomY - 0.95), -0.1]}><boxGeometry args={[0.1, 0.9, 0.06]} /><Mat c="#20242a" m={0.5} o={g("camera")} /></mesh>)}
          <mesh><boxGeometry args={[2.5, 0.08, 0.14]} /><Mat c={pal.frame} m={0.6} o={g("camera")} /></mesh>
          {[-1.15, 1.15].map((x) => <mesh key={x} position={[x, 0.1, -0.04]}><boxGeometry args={[0.16, 0.3, 0.1]} /><Mat c="#8d96a3" m={0.8} r={0.3} o={g("camera")} /></mesh>)}
          <group position={[0, -0.16, 0.03]}>
            <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.26, 0.22, 0.26]} /><Mat c="#1b1f24" m={0.6} r={0.3} o={g("camera")} em={pal.accent} ei={gl("camera")} /></mesh>
            <mesh position={[0, 0.06, 0.131]}><boxGeometry args={[0.16, 0.04, 0.003]} /><Mat c={pal.accent} em={pal.accent} ei={0.6} o={g("camera")} /></mesh>
            <mesh position={[0, -0.1, 0]}><cylinderGeometry args={[0.095, 0.105, 0.12, 28]} /><Mat c="#0b0c0e" m={0.8} r={0.2} o={g("camera")} /></mesh>
            <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.01, 6, 28]} /><Mat c="#cfd5dc" m={0.9} o={g("camera")} /></mesh>
            <mesh position={[0, -0.16, 0]} rotation={[Math.PI, 0, 0]}><sphereGeometry args={[0.085, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshPhysicalMaterial color="#2a4d80" metalness={0.6} roughness={0.05} clearcoat={1} transparent opacity={g("camera")} /></mesh>
            {/* LED ring light */}
            <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.19, 0.035, 10, 36]} /><Mat c="#20242a" m={0.5} o={g("leds")} em={pal.accent} ei={gl("leds")} /></mesh>
            {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.19, -0.185, Math.sin(a) * 0.19]}><sphereGeometry args={[0.018, 8, 6]} /><meshBasicMaterial color={ledFlash > 0.5 ? "#FFFFFF" : pal.led} transparent opacity={(0.35 + 0.65 * ledFlash) * g("leds")} /></mesh>; })}
            {ledFlash > 0.5 && <pointLight position={[0, -0.3, 0]} intensity={8 * ledFlash} distance={3} color="#ffffff" />}
            {camBeam > 0.01 && (() => { const hF = 0.72 + (boomY - 0.95); const HX = 1.3, HZ = 1.0; const fl = 0.1 + 0.25 * ledFlash; return (
              <group position={[0, -0.17, 0]}>
                <mesh geometry={beamGeo} position={[0, -hF / 2, 0]} scale={[HX / 0.7071, hF, HZ / 0.7071]}><meshBasicMaterial color={pal.accent} transparent opacity={fl * camBeam} depthWrite={false} side={THREE.DoubleSide} /></mesh>
                <mesh position={[0, -hF + 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2 * HX, 2 * HZ]} /><meshBasicMaterial color={pal.accent} transparent opacity={(0.1 + 0.3 * ledFlash) * camBeam} depthWrite={false} /></mesh>
                {[[0, HZ, 2 * HX, 0.05], [0, -HZ, 2 * HX, 0.05], [HX, 0, 0.05, 2 * HZ], [-HX, 0, 0.05, 2 * HZ]].map(([x, z, w, d], k) => <mesh key={k} position={[x, -hF + 0.03, z]}><boxGeometry args={[w, 0.02, d]} /><meshBasicMaterial color={pal.accent} transparent opacity={0.95 * camBeam} /></mesh>)}
              </group>
            ); })()}
          </group>
        </group>
      </group>

      {/* ===== NOZZLE BOOM: rails + lift actuator + manifold + 8 nozzle units ===== */}
      {[-1.15, 1.15].map((x) => (
        <group key={x}>
          <mesh position={[x, (boomY + H + 0.95) / 2, -0.1]}><boxGeometry args={[0.1, H + 0.95 - boomY, 0.14]} /><Mat c={pal.frame} m={0.7} r={0.35} o={g("boom")} /></mesh>
          <mesh position={[x, boomY, -0.1]}><boxGeometry args={[0.18, 0.2, 0.22]} /><Mat c="#8d96a3" m={0.8} r={0.3} o={g("boom")} /></mesh>
        </group>
      ))}
      <mesh position={[0.95, (boomY + H + 0.95) / 2 + 0.1, -0.32]}><cylinderGeometry args={[0.06, 0.06, (H + 0.95 - boomY) * 0.6, 14]} /><Mat c="#2a2f36" m={0.6} o={g("boom")} /></mesh>
      <mesh position={[0.95, (boomY + H + 0.95) / 2 - 0.1, -0.32]}><cylinderGeometry args={[0.03, 0.03, H + 0.95 - boomY, 10]} /><Mat c="#e7ecf1" m={1} r={0.12} o={g("boom")} em={pal.accent} ei={gl("boom")} /></mesh>
      <group position={[0, boomY, -0.1]}>
        <mesh><boxGeometry args={[2.5, 0.1, 0.16]} /><Mat c="#aab1ba" m={0.8} r={0.3} o={g("boom")} em={pal.accent} ei={gl("boom") * 0.6} /></mesh>
        <mesh position={[0, 0.1, 0.05]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 2.3, 14]} /><Mat c="#1f6fb5" m={0.4} r={0.35} o={g("nozzles")} /></mesh>
        {Array.from({ length: NOZ }, (_, i) => nozzle(i))}
      </group>
    </group>
  );
};
