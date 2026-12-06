import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Hopper3, Cam, Env } from "./Hopper3";
import { Auger3 } from "./Auger3";

/* DESIGN V3 part 3: flexible clear hose (28 OD / 24 ID), cage roof with a gap, bowl (70 x 25) + perch rod. mm, y up. */
const rngf = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const PTS = [[82, -78, 0], [82, -122, 0], [100, -176, 0], [124, -236, 0], [144, -296, 0], [158, -352, 0], [166, -388, 0]].map((p) => new THREE.Vector3(...p));
export const HOSE = new THREE.CatmullRomCurve3(PTS);
const BOWL = { X: 170, Y: -430, R: 35, D: 25 };
const dark = <meshStandardMaterial color="#2b2f33" roughness={0.5} />;

export const Hose: React.FC<{ curve?: THREE.CatmullRomCurve3; ro?: number; ri?: number; showSeeds?: boolean }> = ({ curve = HOSE, ro = 14, ri = 12, showSeeds = true }) => {
  const o = useMemo(() => new THREE.TubeGeometry(curve, 120, ro, 24, false), [curve]);
  const i = useMemo(() => new THREE.TubeGeometry(curve, 120, ri, 24, false), []);
  const rings = useMemo(() => { const m: THREE.Matrix4[] = []; for (let k = 0; k < 60; k++) { const t = k / 59, p = curve.getPoint(t), tg = curve.getTangent(t); m.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg), new THREE.Vector3(1, 1, 1))); } return m; }, []);
  const seeds = useMemo(() => { const r = rngf(7), m: THREE.Matrix4[] = []; for (let k = 0; k < 520; k++) { const t = 0.02 + 0.96 * (k / 520) + r() * 0.002, p = curve.getPoint(t), tg = curve.getTangent(t);
    const n1 = new THREE.Vector3().crossVectors(tg, new THREE.Vector3(0, 0, 1)).normalize(), n2 = new THREE.Vector3().crossVectors(tg, n1).normalize(), a = r() * 6.28, rr = Math.sqrt(r()) * (ri - 3);
    p.addScaledVector(n1, Math.cos(a) * rr).addScaledVector(n2, Math.sin(a) * rr);
    m.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(2.6, 1.5, 1.5))); } return m; }, []);
  const rRef = React.useRef<THREE.InstancedMesh>(null), sRef = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { rings.forEach((m, i) => rRef.current!.setMatrixAt(i, m)); rRef.current!.instanceMatrix.needsUpdate = true; if (sRef.current) { seeds.forEach((m, i) => sRef.current!.setMatrixAt(i, m)); sRef.current!.instanceMatrix.needsUpdate = true; } }, []);
  return (<group>
    <mesh geometry={o}><meshPhysicalMaterial color="#e3edf2" transparent opacity={0.3} roughness={0.08} envMapIntensity={2} depthWrite={false} /></mesh>
    <mesh geometry={i}><meshPhysicalMaterial color="#e3edf2" transparent opacity={0.12} roughness={0.08} side={THREE.BackSide} depthWrite={false} /></mesh>
    <instancedMesh ref={rRef} args={[undefined, undefined, 60]}><torusGeometry args={[ro, 0.9, 6, 24]} /><meshStandardMaterial color="#c8d6de" transparent opacity={0.55} /></instancedMesh>
    {showSeeds && <instancedMesh ref={sRef} args={[undefined, undefined, 520]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#d9a441" roughness={0.6} /></instancedMesh>}
  </group>);
};

const Cage: React.FC = () => {
  const roof: number[] = []; for (let z = -100; z <= 100; z += 14) if (Math.abs(z) > 24) roof.push(z);
  const wall: number[] = []; for (let x = 60; x <= 270; x += 14) wall.push(x);
  const steel = <meshStandardMaterial color="#8d949b" metalness={0.9} roughness={0.35} />;
  return (<group>
    {roof.map((z) => <mesh key={"r" + z} position={[110, -68, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.6, 1.6, 300, 10]} />{steel}</mesh>)}
    {[-100, 100].map((z) => <mesh key={"f" + z} position={[110, -68, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[2.4, 2.4, 300, 10]} />{steel}</mesh>)}
    {[-24, 24].map((z) => <mesh key={"e" + z} position={[110, -68, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[2.2, 2.2, 300, 10]} />{steel}</mesh>)}
    {wall.map((x) => <mesh key={"w" + x} position={[x, -268, -100]}><cylinderGeometry args={[1.6, 1.6, 400, 10]} />{steel}</mesh>)}
  </group>);
};

const Bowl: React.FC = () => {
  const lathe = useMemo(() => { const pts = [[0, 0], [24, 0], [31, 3], [35, 10], [36, D()], [33.4, D()], [32, 12], [27, 5], [0, 3]].map(([x, y]) => new THREE.Vector2(x, y)); return new THREE.LatheGeometry(pts, 48); }, []);
  const seeds = useMemo(() => { const r = rngf(3), m: THREE.Matrix4[] = []; for (let k = 0; k < 420; k++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 28, h = 4 + (1 - rr / 28) * 10 * r() + 3 * r();
    m.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * rr, h, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), new THREE.Vector3(2.6, 1.5, 1.5))); } return m; }, []);
  const ref = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => { seeds.forEach((m, i) => ref.current!.setMatrixAt(i, m)); ref.current!.instanceMatrix.needsUpdate = true; }, []);
  return (<group position={[BOWL.X, BOWL.Y, 0]}>
    <mesh geometry={lathe} castShadow><meshStandardMaterial color="#e9edf0" roughness={0.35} side={THREE.DoubleSide} /></mesh>
    <instancedMesh ref={ref} args={[undefined, undefined, 420]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#d9a441" roughness={0.6} /></instancedMesh>
    {/* clip: dark band on the back rim, hooked to the wall bar */}
    <mesh position={[0, 18, -37]}><boxGeometry args={[26, 12, 5]} />{dark}</mesh>
    <mesh position={[0, 24, -43]}><boxGeometry args={[26, 3, 12]} />{dark}</mesh>
    {/* perch rod in front: 8 mm wooden dowel, two mounts */}
    <mesh position={[0, 8, 52]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[4, 4, 110, 24]} /><meshStandardMaterial color="#b8864f" roughness={0.65} /></mesh>
    {[-50, 50].map((x) => <mesh key={x} position={[x, 8, 52]}><boxGeometry args={[6, 14, 12]} />{dark}</mesh>)}
    {[-50, 50].map((x) => <mesh key={"s" + x} position={[x, 8, 14]}><boxGeometry args={[4, 4, 80]} />{dark}</mesh>)}
  </group>);
};
function D() { return BOWL.D; }

export const Tube3: React.FC = () => (<group><Hose /><Cage /><Bowl /></group>);

const CAMS = [
  { p: [540, -40, 1300] as [number, number, number], l: [122, -140, 0] as [number, number, number], fov: 30 },
  { p: [346, -330, 330] as [number, number, number], l: [170, -410, 0] as [number, number, number], fov: 28 },
  { p: [330, -60, 380] as [number, number, number], l: [100, -150, 0] as [number, number, number], fov: 30 },
];
export const Tube3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 8000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.9 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.25} />
        <directionalLight position={[400, 700, 450]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-400} shadow-camera-right={400} shadow-camera-top={400} shadow-camera-bottom={-500} shadow-bias={-0.0004} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -480, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.28} /></mesh>
        <Hopper3 seeds={f === 0} /><Auger3 angle={0.6} /><Tube3 />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
