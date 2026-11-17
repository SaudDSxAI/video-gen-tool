import React from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { PALS } from "./palettes";
import { Robot } from "./Robot";
import { CamRig, Env } from "./Stage";
import { FONT, loadRvFonts } from "./fonts";

/* vertical thumbnail (1080x1920) for the reel */
const pal = PALS.B;
const ORIGIN = new THREE.Vector3(0, 1.12, 2.8);   // laser head
const WALLZ = -6.5;

export const Thumb: React.FC = () => {
  loadRvFonts();
  const beams = React.useMemo(() => {
    const out: { a: number; len: number; main: boolean }[] = [];
    for (let i = -11; i <= 11; i++) { const a = (i / 11) * 0.62; out.push({ a, len: (ORIGIN.z - WALLZ) / Math.cos(a), main: i === 0 }); }
    return out;
  }, []);
  return (
    <AbsoluteFill style={{ background: pal.bg }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 50, position: [0, 5, 12], near: 0.1, far: 200 }} gl={{ antialias: true }}>
        <Env i={pal.envI} bg={pal.bg} />
        <CamRig cam={{ pos: [0.6, 5.6, 11.4], look: [0, 0.5, -1.2], fov: 50 }} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[4, 10, 8]} intensity={2.2} />
        <pointLight position={[-5, 3, 6]} intensity={26} color={pal.hi} />
        <pointLight position={[0, 2.4, 0]} intensity={40} color={pal.accent} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}><circleGeometry args={[40, 64]} /><meshStandardMaterial color={pal.floor} roughness={0.45} /></mesh>
        {Array.from({ length: 26 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 6 - i]}><planeGeometry args={[60, 0.05]} /><meshBasicMaterial color={pal.floorLine} /></mesh>)}
        <mesh position={[0, 1.8, WALLZ - 0.4]}><boxGeometry args={[30, 3.6, 0.8]} /><meshStandardMaterial color={pal.wall} roughness={0.7} /></mesh>
        <mesh position={[-3.3, 0.55, WALLZ + 0.9]}><boxGeometry args={[3.2, 1.1, 1.3]} /><meshStandardMaterial color={pal.sofa} roughness={0.7} /></mesh>
        <mesh position={[3.4, 0.6, WALLZ + 1.4]}><boxGeometry args={[1.6, 1.2, 1.6]} /><meshStandardMaterial color={pal.shelf} roughness={0.7} /></mesh>
        {beams.map((b, i) => {
          const L = b.len; const dx = Math.sin(b.a), dz = -Math.cos(b.a);
          return (
            <group key={i}>
              <mesh position={[ORIGIN.x + (dx * L) / 2, ORIGIN.y, ORIGIN.z + (dz * L) / 2]} rotation={[Math.PI / 2, 0, -b.a]}><cylinderGeometry args={[b.main ? 0.05 : 0.02, b.main ? 0.05 : 0.02, L, 8]} /><meshBasicMaterial color={pal.accent} transparent opacity={b.main ? 1 : 0.75} /></mesh>
              <mesh position={[ORIGIN.x + dx * L, ORIGIN.y, ORIGIN.z + dz * L]}><sphereGeometry args={[b.main ? 0.2 : 0.11, 12, 10]} /><meshBasicMaterial color={b.main ? "#ffffff" : pal.accent} /></mesh>
            </group>
          );
        })}
        <group position={[0, 0, 2.6]} rotation={[0, 0.5, 0]}>
          <Robot xray={0} focus={null} accent={pal.accent} hi={pal.hi} board={pal.board} spin={0} wheelRot={0} pulse={0} />
        </group>
      </ThreeCanvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", fontFamily: FONT, fontWeight: 800, lineHeight: 1.0, textShadow: "0 6px 30px rgba(0,0,0,0.7)" }}>
        <div style={{ fontSize: 142, color: "#F2F5F7" }}>HOW IT SEES</div>
        <div style={{ fontSize: 142, color: pal.accent }}>YOUR HOME</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 84, color: "#F2F5F7", background: "rgba(11,15,21,0.88)", padding: "10px 40px", borderRadius: 16, borderLeft: `12px solid ${pal.accent}` }}>ROBOT VACUUM</div>
      </div>
    </AbsoluteFill>
  );
};
