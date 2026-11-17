import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";

/** One solid part drawn in the Ink look: flat toon colour plus a thick black outline (an inverted, slightly bigger copy). */
const InkPart: React.FC<{ geometry: THREE.BufferGeometry; color: string; position?: [number, number, number]; outline?: number }> = ({ geometry, color, position = [0, 0, 0], outline = 0.045 }) => (
  <group position={position}>
    <mesh geometry={geometry}>
      <meshToonMaterial color={color} />
    </mesh>
    <mesh geometry={geometry} scale={1 + outline}>
      <meshBasicMaterial color="#14151a" side={THREE.BackSide} />
    </mesh>
  </group>
);

/** A 3D robot vacuum in Ink style that turns slowly: an example of a real 3D object in the video. */
export const InkVacuum3D: React.FC<{ width: number; height: number; spin?: number; tilt?: number }> = ({ width, height, spin = 0.6, tilt = 0.45 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const body = React.useMemo(() => new THREE.CylinderGeometry(1.6, 1.6, 0.42, 64), []);
  const top = React.useMemo(() => new THREE.CylinderGeometry(0.55, 0.55, 0.16, 48), []);
  const bumper = React.useMemo(() => new THREE.TorusGeometry(1.6, 0.07, 12, 64, Math.PI * 0.9), []);
  return (
    <ThreeCanvas width={width} height={height} camera={{ position: [0, 2.6, 5.2], fov: 38 }} style={{ background: "transparent" }}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 6, 4]} intensity={1.6} />
      <group rotation={[tilt * 0.3, t * spin, 0]} position={[0, -0.2, 0]}>
        <InkPart geometry={body} color="#1f4bd8" />
        <InkPart geometry={top} color="#ff6f61" position={[0, 0.28, 0]} />
        <group rotation={[Math.PI / 2, 0, Math.PI * 0.55]} position={[0, 0.02, 0]}>
          <mesh geometry={bumper}><meshToonMaterial color="#fffdf8" /></mesh>
        </group>
      </group>
    </ThreeCanvas>
  );
};
