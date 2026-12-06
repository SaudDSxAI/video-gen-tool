import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";
import { B } from "./Electronics";

/* 3-slot 18650 battery holder with wire leads. Size 77 x 62 x 20 mm (Seeed datasheet 106990288). Look from the seller photo (tayda A-5393):
   open black tray, 3 channels, spring contacts + flat contacts on the end walls, terminal screws on the outer end walls, red/black leads.
   x = length (77), z = width (62), y up. Channels at z = -20.2, 0, 20.2. Series: springs and flat contacts alternate end to end.
   Cell: 18 x 65 mm. Cells alternate direction. Spring/flat positions, wall thickness and polarity marks are my approximation. */
const ZS = [-20.2, 0, 20.2];
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const PLASTIC = "#1a1b1e";

const Spring: React.FC<{ x: number; z: number; dir: 1 | -1 }> = ({ x, z, dir }) => {
  const g = useMemo(() => {
    const pts: THREE.Vector3[] = []; const n = 120, turns = 5;
    for (let i = 0; i <= n; i++) { const a = (i / n) * turns * Math.PI * 2, r = 5.5 - 3.3 * (i / n); pts.push(new THREE.Vector3(dir * (i / n) * 6, 11 + r * Math.cos(a) * 0.9, r * Math.sin(a))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.4, 8, false);
  }, [dir]);
  return <mesh geometry={g} position={[x, 0, z]} castShadow><meshStandardMaterial color="#c9ccd1" metalness={1} roughness={0.3} /></mesh>;
};

export const Holder3S18650: React.FC<{ cells?: boolean }> = ({ cells = false }) => {
  const floor = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 77 * 30; c.height = 62 * 30; const g = c.getContext("2d")!;
    g.fillStyle = "#34363b"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 90px Arial";
    ZS.forEach((z, i) => { const y = (z + 31) * 30; const plusLeft = i === 1; g.fillText(plusLeft ? "+" : "−", 5.5 * 30, y); g.fillText(plusLeft ? "−" : "+", (77 - 5.5) * 30, y); });
    return tex(c);
  }, []);
  const cell = (z: number, plusRight: boolean, key: number) => (
    <group key={key} position={[0, 11.4, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[9, 9, 65, 48]} /><meshStandardMaterial color="#1b5fa8" roughness={0.4} metalness={0.15} /></mesh>
      {[1, -1].map((s) => <mesh key={s} position={[0, s * 32.5, 0]}><cylinderGeometry args={[9, 9, 0.5, 48]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>)}
      <mesh position={[0, (plusRight ? -1 : 1) * 33.0, 0]}><cylinderGeometry args={[3.7, 3.7, 0.8, 32]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>
      <CellTxt />
    </group>);
  return (
    <group>
      <B p={[0, 0, 0]} s={[77, 2, 62]} c={PLASTIC} r={0.6} />
      <mesh position={[0, 2.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[77, 62]} /><meshBasicMaterial map={floor} transparent toneMapped={false} /></mesh>
      {[-30.25, 30.25].map((z, i) => <B key={i} p={[0, 2, z]} s={[77, 18, 1.5]} c={PLASTIC} r={0.6} />)}
      {[-1, 1].map((s, i) => <B key={i} p={[s * 37.5, 2, 0]} s={[2, 18, 62]} c={PLASTIC} r={0.6} />)}
      {[-10.1, 10.1].map((z, i) => <B key={i} p={[0, 2, z]} s={[73, 13, 1.2]} c={PLASTIC} r={0.6} />)}
      {ZS.map((z, i) => { const springLeft = i !== 1; return (<group key={i}>
        <Spring x={springLeft ? -36.5 : 36.5} z={z} dir={springLeft ? 1 : -1} />
        <B p={[springLeft ? 36.4 : -36.4, 3, z]} s={[0.5, 16, 12]} c="#c9ccd1" m={1} r={0.3} />
        {[-1, 1].map((s) => <mesh key={s} position={[s * 38.1, 5, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[1.5, 1.5, 0.5, 20]} /><meshStandardMaterial color="#8c9097" metalness={1} roughness={0.35} /></mesh>)}
      </group>); })}
      {/* red (+) and black (-) leads */}
      <mesh position={[-45, 6, -20.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.9, 0.9, 16, 12]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[45, 6, 20.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.9, 0.9, 16, 12]} /><meshStandardMaterial color="#c8202a" /></mesh>
      {cells && [false, true, false].map((p, i) => cell(ZS[i], !p ? true : false, i))}
    </group>
  );
};
const CellTxt: React.FC = () => {
  const t = useMemo(() => { const c = document.createElement("canvas"); c.width = 512; c.height = 1024; const g = c.getContext("2d")!;
    g.fillStyle = "#f2f2f2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 70px Arial"; g.save(); g.translate(128, 512); g.rotate(Math.PI / 2); g.fillText("18650  3.7V  Li-ion", 0, 0); g.restore(); return tex(c); }, []);
  return <mesh rotation={[0, Math.PI, 0]}><cylinderGeometry args={[9.05, 9.05, 64, 48, 1, true]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};

export const HCAMS = [
  { p: [0, 400, 30] as [number, number, number], l: [0, 5, 0] as [number, number, number], fov: 28 },
  { p: [0, 400, 30] as [number, number, number], l: [0, 5, 0] as [number, number, number], fov: 28 },
  { p: [-175, 210, 235] as [number, number, number], l: [0, 6, 0] as [number, number, number], fov: 34 },
];
export const HolderStill: React.FC = () => {
  const f = useCurrentFrame(); const c = HCAMS[Math.min(f, HCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[120, 300, 200]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-100} shadow-camera-right={100} shadow-camera-top={100} shadow-camera-bottom={-100} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        <Holder3S18650 cells={f >= 1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/* one 18650 cell for the drop-in animation (same look as the cells in Holder3S18650 cells=true) */
export const HolderCell: React.FC<{ z: number; plusRight: boolean; dy?: number }> = ({ z, plusRight, dy = 0 }) => (
  <group position={[0, 11.4 + dy, z]} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[9, 9, 65, 48]} /><meshStandardMaterial color="#1b5fa8" roughness={0.4} metalness={0.15} /></mesh>
    {[1, -1].map((s) => <mesh key={s} position={[0, s * 32.5, 0]}><cylinderGeometry args={[9, 9, 0.5, 48]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>)}
    <mesh position={[0, (plusRight ? -1 : 1) * 33.0, 0]}><cylinderGeometry args={[3.7, 3.7, 0.8, 32]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>
    <CellTxt />
  </group>
);
