import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Hopper3, H3, Cam, Env } from "./Hopper3";

/* DESIGN V3 part 2: short auger (100 mm) under the hopper + outlet spout with hose barb. mm, y up. */
export const A3 = { ID: 28, WALL: 2, X0: -12, X1: 100, SPRING_END: 66, SHAFT: 5, FLIGHT_D: 25, PITCH: 20, SPOUT_L: 30 };
const YC = -(H3.STUB + 3) - (A3.ID / 2 + A3.WALL);      // tube centre line, just under the hopper flange

const helixGeometry = (rIn: number, rOut: number, pitch: number, length: number, thick: number) => {
  const turns = length / pitch, steps = Math.round(turns * 96), pos: number[] = [], idx: number[] = [];
  const corner = (u: number, r: number, dz: number) => { const a = u * turns * Math.PI * 2; return [u * length + dz, r * Math.cos(a), r * Math.sin(a)]; };
  for (let i = 0; i <= steps; i++) { const u = i / steps; for (const [r, dz] of [[rIn, -thick / 2], [rIn, thick / 2], [rOut, thick / 2], [rOut, -thick / 2]] as const) pos.push(...corner(u, r, dz)); }
  for (let i = 0; i < steps; i++) { const a = i * 4, b = (i + 1) * 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, b + k2, a + k, b + k2, a + k2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

export const Auger3: React.FC<{ angle?: number }> = ({ angle = 0 }) => {
  const R_IN = A3.ID / 2, R_OUT = R_IN + A3.WALL, L = A3.X1 - A3.X0, XM = (A3.X0 + A3.X1) / 2;
  const helix = useMemo(() => helixGeometry(A3.SHAFT / 2 - 0.2, A3.FLIGHT_D / 2, A3.PITCH, A3.SPRING_END - A3.X0 - 3, 1.4), []);
  const dark = <meshStandardMaterial color="#2b2f33" roughness={0.5} />;
  const SX = 82, spoutTop = YC - R_OUT + 1;                 // spout sits near the far end
  return (
    <group>
      {/* clear tube */}
      <group position={[XM, YC, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh><cylinderGeometry args={[R_OUT, R_OUT, L, 56, 1, true]} /><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.26} roughness={0.03} envMapIntensity={2} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <mesh><cylinderGeometry args={[R_IN, R_IN, L, 56, 1, true]} /><meshPhysicalMaterial color="#dbe8f0" transparent opacity={0.14} roughness={0.03} side={THREE.BackSide} depthWrite={false} /></mesh>
      </group>
      {/* top plate (flange adapter) between hopper flange and tube */}
      <mesh position={[0, YC + R_OUT + 1.5, 0]}><boxGeometry args={[H3.OUT + 16, 3, H3.OUT + 16]} />{dark}</mesh>
      {/* end cap + bearing at far end */}
      <mesh position={[A3.X1 + 3, YC, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R_OUT + 1, R_OUT + 1, 6, 40]} />{dark}</mesh>
      {/* motor-side cap with shaft hole */}
      <mesh position={[A3.X0 - 3, YC, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R_OUT + 1, R_OUT + 1, 6, 40]} />{dark}</mesh>
      {/* spinning shaft + flight */}
      <group position={[0, YC, 0]} rotation={[angle, 0, 0]}>
        <mesh position={[(A3.X0 - 40 + A3.SPRING_END) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[A3.SHAFT / 2, A3.SHAFT / 2, A3.SPRING_END - A3.X0 + 40, 32]} /><meshStandardMaterial color="#c9ced4" metalness={1} roughness={0.28} /></mesh>
        <mesh geometry={helix} position={[A3.X0 + 3, 0, 0]} castShadow><meshStandardMaterial color="#8fd4cc" metalness={0.9} roughness={0.3} side={THREE.DoubleSide} /></mesh>
      </group>
      {/* shaft coupler stub (motor side) */}
      <mesh position={[-48, YC, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[7, 7, 26, 32]} /><meshStandardMaterial color="#b9bec4" metalness={1} roughness={0.35} /></mesh>
      {[-4, 4].map((s) => <mesh key={'ss' + s} position={[-48 + s * 3, YC + 7.5, 0]}><cylinderGeometry args={[1.6, 1.6, 3, 12]} /><meshStandardMaterial color='#2b2f33' /></mesh>)}
      {/* outlet spout: round pipe going down + hose barb with 3 ridges */}
      <mesh position={[SX, spoutTop - A3.SPOUT_L / 2, 0]} castShadow><cylinderGeometry args={[11.5, 11.5, A3.SPOUT_L, 32]} />{dark}</mesh>
      {[0, 1, 2].map((i) => <mesh key={i} position={[SX, spoutTop - A3.SPOUT_L + 4 + i * 6, 0]}><cylinderGeometry args={[13, 13, 2.2, 32]} />{dark}</mesh>)}
    </group>
  );
};

const CAMS = [
  { p: [330, 200, 400] as [number, number, number], l: [30, 55, 0] as [number, number, number], fov: 36 },
  { p: [150, -5, 190] as [number, number, number], l: [35, -38, 0] as [number, number, number], fov: 28 },
  { p: [40, -35, 330] as [number, number, number], l: [35, -38, 0] as [number, number, number], fov: 26 },
];
export const Auger3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 350]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-250} shadow-camera-right={250} shadow-camera-top={300} shadow-camera-bottom={-150} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -90, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Hopper3 seeds={f === 0} /><Auger3 angle={0.6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
