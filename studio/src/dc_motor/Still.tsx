import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Motor, Studio, Cam, YS, SLAB_CX, CommMode } from "./Motor3D";

export type CamDef = { n: string; p: [number, number, number]; l: [number, number, number]; a: number; sw?: number; coils?: number; mode?: CommMode; fov?: number };
export const ROT = Math.PI / 2;   // the model is turned 90 deg so the long slab fills the tall frame
export const rotY = (q: [number, number, number]): [number, number, number] => [q[0] * Math.cos(ROT) + q[2] * Math.sin(ROT), q[1], -q[0] * Math.sin(ROT) + q[2] * Math.cos(ROT)];
const C = SLAB_CX;
export const CAMS: CamDef[] = [
  { n: "hero", p: [C + 430, 700, 720], l: [C, 0, 0], a: -0.5, coils: 1, mode: "split" },
  { n: "top", p: [C, 900, 1], l: [C, 0, 0], a: -0.6, coils: 1, mode: "split" },
  { n: "armature", p: [-25, 215, 75], l: [0, YS - 10, 0], a: -0.5, coils: 1, mode: "split" },
  { n: "split ring + brush", p: [100, 135, 75], l: [84, YS, 0], a: -0.5, coils: 1, mode: "split" },
  { n: "2 coils, 4 segments", p: [0, 225, 70], l: [0, YS - 10, 0], a: -0.3, coils: 2, mode: "split" },
  { n: "bearing + rod", p: [-125, 74, 62], l: [-88, YS, 0], a: 0.4, coils: 1, mode: "split" },
  { n: "split ring 1 coil", p: [60, 110, 8], l: [84, YS, 0], a: 0.0, coils: 1, mode: "split" },
  { n: "switch + battery", p: [C + 40, 150, 210], l: [C + 60, 6, 0], a: 0.2, sw: 0, coils: 1, mode: "split" },
  { n: "bearing chrome", p: [-130, 80, 70], l: [-88, YS - 6, 0], a: 0.4, coils: 1, mode: "split" },
];
export const Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #2A2F38 0%, #0F1217 72%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov ?? 34, near: 1, far: 6000, position: rotY(c.p) }} gl={{ antialias: true, toneMapping: 4 as any } as any}>
        <Cam p={rotY(c.p)} l={rotY(c.l)} fov={c.fov} />
        <Studio />
        <group rotation={[0, ROT, 0]}><Motor angle={c.a} closed={c.sw ?? 1} coils={c.coils ?? 1} mode={c.mode ?? "split"} /></group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
