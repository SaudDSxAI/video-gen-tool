import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Hopper3, Cam, Env } from "./Hopper3";
import { Auger3 } from "./Auger3";
import { Hose } from "./Tube3";
import { Plate, PLATE } from "./Base3";

/* DESIGN V3 part 5: everything on one slab: electronics box, NEMA17 + coupler, short auger, hopper, hose with clamp. No cage. */
const TOP = PLATE.TOP, YC = -33;
const dark = <meshStandardMaterial color="#2b2f33" roughness={0.5} />;
const steel = <meshStandardMaterial color="#c9ced4" metalness={1} roughness={0.28} />;

const HOSE2 = new THREE.CatmullRomCurve3([[82, -56, 0], [82, -100, 0], [100, -152, 0], [124, -208, 0], [144, -262, 0], [158, -312, 0]].map((p) => new THREE.Vector3(...p)));

const Motor: React.FC = () => {            // NEMA17 17HS4401: 42.3 face, 40 long, axis along x, front face at x=-76, shaft 24 mm
  const lam = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);
  return (<group position={[0, YC, 0]}>
    <mesh position={[-96, 0, 0]} castShadow><boxGeometry args={[40, 42.3, 42.3]} /><meshStandardMaterial color="#35393d" roughness={0.55} metalness={0.4} /></mesh>
    {lam.map((i) => <mesh key={i} position={[-111 + i * 4.3, 0, 0]}><boxGeometry args={[0.7, 42.8, 42.8]} /><meshStandardMaterial color="#14171a" /></mesh>)}
    <mesh position={[-79.5, 0, 0]} castShadow><boxGeometry args={[7, 42.3, 42.3]} /><meshStandardMaterial color="#b9bec4" metalness={1} roughness={0.35} /></mesh>
    <mesh position={[-112.5, 0, 0]}><boxGeometry args={[7, 42.3, 42.3]} /><meshStandardMaterial color="#b9bec4" metalness={1} roughness={0.35} /></mesh>
    <mesh position={[-77, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[11, 11, 2, 40]} />{steel}</mesh>
    <mesh position={[-64, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[2.5, 2.5, 26, 24]} />{steel}</mesh>
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <mesh key={i} position={[-76.3, a * 15.5, b * 15.5]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.7, 1.7, 1, 12]} />{dark}</mesh>)}
    {/* mounting strap over the top */}
    <mesh position={[-96, 22.6, 0]}><boxGeometry args={[14, 3, 48]} />{dark}</mesh>
  </group>);
};

const Box: React.FC = () => {            // electronics box 100 (x) x 75 (z) x 45 (y), on the slab, x -255..-155
  const X = -205, H = 45, Y0 = TOP;
  return (<group>
    <mesh position={[X, Y0 + (H - 4) / 2, 0]} castShadow><boxGeometry args={[100, H - 4, 75]} /><meshStandardMaterial color="#e6e8ea" roughness={0.45} /></mesh>
    <mesh position={[X, Y0 + H - 2, 0]} castShadow><boxGeometry args={[102, 4, 77]} /><meshStandardMaterial color="#cfd3d7" roughness={0.4} /></mesh>
    {/* push button + LED on the lid */}
    <mesh position={[X + 22, Y0 + H + 2, -4]}><cylinderGeometry args={[11, 11, 4, 32]} />{dark}</mesh>
    <mesh position={[X + 22, Y0 + H + 6, -4]}><cylinderGeometry args={[8, 8, 5, 32]} /><meshStandardMaterial color="#c0392b" roughness={0.35} /></mesh>
    <mesh position={[X - 22, Y0 + H + 0.8, -4]}><cylinderGeometry args={[2.4, 2.4, 1.6, 16]} /><meshStandardMaterial color="#39d98a" emissive="#39d98a" emissiveIntensity={0.6} /></mesh>
    {/* USB-C slot on the front (z+) */}
    <mesh position={[X - 25, Y0 + 20, 37.6]}><boxGeometry args={[12, 6, 1.2]} />{dark}</mesh>
    <mesh position={[X - 25, Y0 + 20, 38.1]}><boxGeometry args={[9, 3.2, 0.8]} />{steel}</mesh>
    {/* cable gland on the motor side (x+) */}
    <mesh position={[X + 53, Y0 + 22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[7, 7, 6, 24]} />{dark}</mesh>
    {/* 4 screws in the lid corners */}
    {[[-46, -33], [-46, 33], [46, -33], [46, 33]].map(([dx, dz], i) => <mesh key={i} position={[X + dx, Y0 + H + 0.6, dz]}><cylinderGeometry args={[2, 2, 1.2, 12]} />{steel}</mesh>)}
  </group>);
};

const Wires: React.FC = () => {
  const cols = ["#111111", "#2e9d4f", "#d33", "#2a6fdb"];
  return (<group>{cols.map((c, i) => {
    const dz = (i - 1.5) * 3.2, curve = new THREE.CatmullRomCurve3([[-152, TOP + 22, 0], [-146, TOP + 14, dz], [-128, TOP + 12, dz * 1.3], [-118, YC, dz]].map((p) => new THREE.Vector3(...p)));
    return <mesh key={i}><tubeGeometry args={[curve, 24, 1.2, 8, false]} /><meshStandardMaterial color={c} roughness={0.6} /></mesh>; })}</group>);
};

const HoseClamp: React.FC = () => (<group position={[82, -66, 0]}>
  <mesh><cylinderGeometry args={[15.6, 15.6, 5, 40]} />{steel}</mesh>
  <mesh position={[15, 0, 0]}><boxGeometry args={[7, 6, 8]} />{dark}</mesh>
  <mesh position={[15, 3.6, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[2.2, 2.2, 5, 12]} />{steel}</mesh>
</group>);

const Slab: React.FC<{ seeds: boolean }> = ({ seeds }) => (<group>
  <Plate clamps={false} /><Hopper3 seeds={seeds} /><Auger3 angle={0.6} /><Motor /><Box /><Wires /><Hose curve={HOSE2} /><HoseClamp />
</group>);

const CAMS = [
  { p: [650, 300, 1000] as [number, number, number], l: [-75, -75, 0] as [number, number, number], fov: 34 },
  { p: [-30, 90, 340] as [number, number, number], l: [-150, -30, 0] as [number, number, number], fov: 36 },
  { p: [260, 20, 260] as [number, number, number], l: [88, -62, 0] as [number, number, number], fov: 30 },
];
export const Layout3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 8000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 450]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-450} shadow-camera-right={450} shadow-camera-top={400} shadow-camera-bottom={-500} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -340, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.2} /></mesh>
        <Slab seeds={f === 0} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
