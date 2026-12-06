import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";

export const W = 1280, H = 720, N = 300; // 10 s @30fps, seamless loop
const LIME = "#D0FF00";
const TAU = Math.PI * 2;

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const Ribbon: React.FC<{ p: number; q: number; r: number; tube: number; rot: number; color: string; opacity: number; speed: number; pulses: number }> = ({ p, q, r, tube, rot, color, opacity, speed, pulses }) => {
  const f = useCurrentFrame();
  const t = f / N;
  const curve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const M = 400;
    for (let i = 0; i < M; i++) {
      const u = (i / M) * TAU;
      const rr = r * (2 + Math.cos(q * u)) * 0.5;
      pts.push(new THREE.Vector3(rr * Math.cos(p * u), rr * Math.sin(p * u), r * 0.55 * Math.sin(q * u)));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, [p, q, r]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 420, tube, 8, true), [curve, tube]);
  const glow = useMemo(() => new THREE.TubeGeometry(curve, 420, tube * 5, 8, true), [curve, tube]);
  const dots = Array.from({ length: pulses }, (_, i) => curve.getPointAt((((t * speed) + i / pulses) % 1 + 1) % 1));
  return (
    <group rotation={[rot, t * TAU * 1, rot * 0.5]}>
      <mesh geometry={glow}><meshBasicMaterial color={color} transparent opacity={opacity * 0.1} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <mesh geometry={geo}><meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} /></mesh>
      {dots.map((d, i) => (
        <group key={i} position={d}>
          <mesh><sphereGeometry args={[tube * 4.2, 20, 20]} /><meshBasicMaterial color="#F4FFB0" /></mesh>
          <mesh><sphereGeometry args={[tube * 14, 20, 20]} /><meshBasicMaterial color={LIME} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
        </group>
      ))}
    </group>
  );
};

const Dust: React.FC = () => {
  const f = useCurrentFrame(); const t = f / N;
  const pos = useMemo(() => {
    const r = rng(7); const a = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) { a[i * 3] = (r() - 0.5) * 14; a[i * 3 + 1] = (r() - 0.5) * 8; a[i * 3 + 2] = (r() - 0.5) * 8; }
    return a;
  }, []);
  return (
    <points rotation={[0, -t * TAU, 0]}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry>
      <pointsMaterial color={LIME} size={0.045} transparent opacity={0.55} sizeAttenuation />
    </points>
  );
};

export const HeroFlow: React.FC = () => {
  const f = useCurrentFrame(); const t = f / N;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={W} height={H} camera={{ position: [0, 0, 11], fov: 42 }} gl={{ antialias: true }}>
        <group position={[2.6, 0, 0]} rotation={[0.35 * Math.sin(t * TAU), 0, 0.12 * Math.cos(t * TAU)]}>
          <Ribbon p={2} q={3} r={2.5} tube={0.028} rot={0.25} color={LIME} opacity={0.95} speed={1} pulses={3} />
          <Ribbon p={3} q={2} r={1.7} tube={0.016} rot={1.1} color="#7A9900" opacity={0.7} speed={2} pulses={2} />
          <Ribbon p={2} q={5} r={3.1} tube={0.01} rot={2.0} color="#FFFFFF" opacity={0.28} speed={1} pulses={1} />
          <Dust />
        </group>
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 62% 50%, transparent 25%, rgba(0,0,0,0.75) 85%)" }} />
    </AbsoluteFill>
  );
};
