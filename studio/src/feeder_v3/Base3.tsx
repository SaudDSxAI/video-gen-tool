import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Hopper3, H3, Cam, Env } from "./Hopper3";
import { Auger3 } from "./Auger3";
import { Tube3 } from "./Tube3";

/* DESIGN V3 part 4: base plate 360 x 130 x 6 (top at y=-52), 4 rubber feet, 2 clamps on the cage roof bars, 4 hopper posts, tube cradles. */
export const PLATE = { X0: -265, X1: 115, W: 130, T: 6, TOP: -52 };
const dark = <meshStandardMaterial color="#2b2f33" roughness={0.5} />;
const rubber = <meshStandardMaterial color="#1a1a1a" roughness={0.9} />;
const steel = <meshStandardMaterial color="#b9bec4" metalness={1} roughness={0.3} />;

export const Plate: React.FC<{ clamps?: boolean }> = ({ clamps = true }) => {
  const geo = useMemo(() => {
    const L = PLATE.X1 - PLATE.X0, s = new THREE.Shape();
    s.moveTo(0, -PLATE.W / 2); s.lineTo(L, -PLATE.W / 2); s.lineTo(L, PLATE.W / 2); s.lineTo(0, PLATE.W / 2); s.closePath();
    const h = new THREE.Path(); h.absarc(82 - PLATE.X0, 0, 15.5, 0, Math.PI * 2, true); s.holes.push(h);       // hole for the spout
    const g = new THREE.ExtrudeGeometry(s, { depth: PLATE.T, bevelEnabled: false, curveSegments: 40 });
    g.rotateX(-Math.PI / 2); g.translate(PLATE.X0, PLATE.TOP - PLATE.T, 0); return g;     // shape y -> world -z, extrude up
  }, []);
  const Foot = ({ x, z }: { x: number; z: number }) => <mesh position={[x, PLATE.TOP - PLATE.T - 4, z]}><cylinderGeometry args={[7, 8, 8, 20]} />{rubber}</mesh>;
  const Clamp = ({ x, s }: { x: number; s: number }) => (
    <group position={[x, 0, 0]}>
      <mesh position={[0, PLATE.TOP + 3, s * 63]}><boxGeometry args={[26, 6, 20]} />{dark}</mesh>                       {/* top jaw on the plate */}
      <mesh position={[0, PLATE.TOP - 10, s * 72]}><boxGeometry args={[26, 40, 6]} />{dark}</mesh>                      {/* vertical arm */}
      <mesh position={[0, -73, s * 76]}><boxGeometry args={[26, 5, 16]} />{dark}</mesh>                                 {/* lower jaw under roof bar */}
      <mesh position={[0, PLATE.TOP + 14, s * 62]}><cylinderGeometry args={[3, 3, 20, 16]} />{steel}</mesh>               {/* screw */}
      <mesh position={[0, PLATE.TOP + 26, s * 62]}><cylinderGeometry args={[9, 9, 6, 24]} />{dark}</mesh>                {/* knob */}
    </group>
  );
  return (<group>
    <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color="#d9dde1" roughness={0.45} /></mesh>
    {[[-250, -50], [-250, 50], [100, -50], [100, 50]].map(([x, z], i) => <Foot key={i} x={x} z={z} />)}
    {clamps && [-200, 60].map((x) => [-1, 1].map((s) => <Clamp key={x + "" + s} x={x} s={s} />))}
    {/* 4 hopper posts, hug the lower hopper walls */}
    {[-40, 40].map((x) => [-1, 1].map((s) => <mesh key={"p" + x + s} position={[x, (PLATE.TOP + 66) / 2, s * (H3.D / 2 + 3.5)]}><boxGeometry args={[14, 66 - PLATE.TOP, 6]} />{dark}</mesh>))}
    {/* tube cradles */}
    {[-8, 96].map((x) => <mesh key={"c" + x} position={[x, PLATE.TOP + 3, 0]}><boxGeometry args={[10, 6, 34]} />{dark}</mesh>)}
  </group>);
};

const CAMS = [
  { p: [820, 330, 1250] as [number, number, number], l: [20, -130, 0] as [number, number, number], fov: 30 },
  { p: [250, 260, 520] as [number, number, number], l: [-60, -55, 0] as [number, number, number], fov: 40 },
  { p: [260, -125, 280] as [number, number, number], l: [20, -65, 30] as [number, number, number], fov: 32 },
];
export const Base3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 8000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 450]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-450} shadow-camera-right={450} shadow-camera-top={400} shadow-camera-bottom={-500} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -480, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Hopper3 seeds={f === 0} /><Auger3 angle={0.6} /><Tube3 /><Plate />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
