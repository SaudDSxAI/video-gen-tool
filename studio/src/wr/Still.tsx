import React from "react";
import { useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { WPALS } from "./palettes";
import { WeedRobot, NOZ } from "./WeedRobot";
import { CamRig, Env } from "../rv/Stage";

type V3 = [number, number, number];
type View = { pos: V3; look: V3; fov: number; focus: string | null; ghost?: number; xray?: number; spray?: boolean; led?: number; beam?: number };
export const VIEWS: View[] = [
  { pos: [9, 5, 10], look: [0, 1.6, 0], fov: 38, focus: null },
  { pos: [2.2, 4.6, 4.4], look: [0, 3.3, 1.92], fov: 24, focus: "lidar", ghost: 1 },
  { pos: [1.8, 2.5, 4.4], look: [0.85, 2.22, 1.95], fov: 20, focus: "thermal", ghost: 1 },
  { pos: [-0.9, 1.9, 4.2], look: [0, 1.72, 2.0], fov: 20, focus: "radar", ghost: 1 },
  { pos: [2.0, 4.6, -4.4], look: [0, 3.55, -1.65], fov: 22, focus: "gps", ghost: 1 },
  { pos: [1.7, 0.9, 4.6], look: [0, 0.72, 2.05], fov: 24, focus: "camera", ghost: 1, led: 1, beam: 1 },
  { pos: [3.8, 1.3, 3.8], look: [1.4, 0.62, 1.55], fov: 22, focus: "motors", ghost: 1 },
  { pos: [0.4, 1.3, 3.4], look: [1.12, 0.75, 1.55], fov: 24, focus: "encoders", ghost: 1 },
  { pos: [3.4, 3.8, 3.8], look: [0, 1.8, 0.95], fov: 28, focus: "battery", ghost: 1 },
  { pos: [2.8, 3.4, 1.8], look: [0.7, 2.25, -0.1], fov: 24, focus: "computer", ghost: 1 },
  { pos: [-3.6, 3.0, -3.2], look: [-0.4, 1.9, -0.7], fov: 30, focus: "tank", ghost: 1 },
  { pos: [0.9, 0.75, 2.6], look: [0, 0.5, -0.1], fov: 30, focus: null, spray: true },
  { pos: [2.4, 3.0, 2.8], look: [0, 1.7, 0.1], fov: 26, focus: "imu", ghost: 1 },
  { pos: [3.6, 1.2, 3.4], look: [0.85, 1.0, 1.55], fov: 28, focus: "suspension", ghost: 1 },
  { pos: [-3.4, 1.1, 2.2], look: [-0.6, 1.0, -0.2], fov: 30, focus: "pump", ghost: 1 },
  { pos: [0.6, 1.0, 3.6], look: [0.3, 0.75, -0.1], fov: 26, focus: "nozzleMotors", ghost: 1 },
];
export const WRStill: React.FC = () => {
  const f = useCurrentFrame(); const V = VIEWS[f % VIEWS.length]; const pal = WPALS.B; const t = 1.3;
  const spray = Array.from({ length: NOZ }, (_, i) => (V.spray ? (i % 3 === 1 ? 0 : 1) : 0));
  const aim: [number, number][] = Array.from({ length: NOZ }, (_, i) => (V.spray ? [i * 0.8, 0.35 + 0.1 * (i % 2)] : [0, 0]));
  return (
    <ThreeCanvas width={1080} height={1920} camera={{ fov: 40, position: [4, 3, 5], near: 0.02, far: 200 }} gl={{ antialias: true }}>
      <Env i={0.7} bg="#0B120E" />
      <CamRig cam={{ pos: V.pos, look: V.look, fov: V.fov }} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 12, 6]} intensity={2.2} />
      <pointLight position={[-6, 4, -4]} intensity={30} color={pal.glow} />
      <pointLight position={[7, 3, 5]} intensity={22} color={pal.accent} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#4A3826" roughness={1} /></mesh>
      <WeedRobot pal={pal} xray={V.xray ?? 0} focus={V.focus} ghost={V.ghost ?? 0} t={t} wheelRot={t * 3} lidarSpin={t * 9} boomY={0.95} ledFlash={V.led ?? 0} camBeam={V.beam ?? 0} aim={aim} spray={spray} />
    </ThreeCanvas>
  );
};
