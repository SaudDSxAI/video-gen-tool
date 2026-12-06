import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";

/* ===== Electronics parts, mm, y UP, each part sits on y=0, lying in the x-z plane =====
   Sizes from sources: ESP32 DevKit V1 ~51.5 x 28.5; A4988 15.5 x 20.5; MP1584 22 x 17 x 4; 18650 18 x 65 (protected ~69.5);
   3S BMS ~59 x 20 x 3.4. Chip, button, port, header and holder details are my own approximations (not from a datasheet). */

export const B: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; m?: number; r?: number; rad?: number }> = ({ p, s, c, m = 0, r = 0.6, rad = 0 }) => {
  const g = useMemo(() => rad ? new RoundedBoxGeometry(s[0], s[1], s[2], 3, rad) : new THREE.BoxGeometry(...s), [s[0], s[1], s[2], rad]);
  return <mesh geometry={g} position={[p[0], p[1] + s[1] / 2, p[2]]} castShadow receiveShadow><meshStandardMaterial color={c} metalness={m} roughness={r} /></mesh>;
};
/* row of 2.54 mm pin header: n pins along x */
const Header: React.FC<{ n: number; p: [number, number, number]; rows?: number; rowGap?: number }> = ({ n, p, rows = 1, rowGap = 2.54 }) => (
  <group position={p}>
    {Array.from({ length: n * rows }).map((_, i) => {
      const a = i % n, b = Math.floor(i / n);
      return (<group key={i} position={[(a - (n - 1) / 2) * 2.54, 0, (b - (rows - 1) / 2) * rowGap]}>
        <B p={[0, 0, 0]} s={[2.54, 2.5, 2.54]} c="#17181a" r={0.5} />
        <B p={[0, 2.5, 0]} s={[0.64, 3.2, 0.64]} c="#d4af37" m={1} r={0.3} /></group>);
    })}
  </group>
);

/* ESP32 DevKit V1 30-pin: x = length 51.5, z = width 28.5. USB at -x end, antenna at +x end */
export const Esp32: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[51.5, 1.6, 28.5]} c="#121316" r={0.5} />
    <B p={[10, 1.6, 0]} s={[25.5, 3.1, 18]} c="#c3c8ce" m={1} r={0.35} />                       {/* WROOM shield can */}
    <B p={[19.5, 1.6, 0]} s={[6.5, 0.1, 18]} c="#2a2f2a" r={0.7} />                             {/* antenna keep-out (gold trace area) */}
    {[-6, -3, 0, 3, 6].map((z, i) => <B key={i} p={[23, 1.7, z]} s={[2.4, 0.05, 0.6]} c="#c9a24a" m={1} />)}
    <B p={[-24.5, 1.6, 0]} s={[6, 2.6, 7.8]} c="#b9bec5" m={1} r={0.35} />                       {/* micro-USB */}
    <B p={[-14, 1.6, -4]} s={[3.2, 1.6, 3.2]} c="#e6e6e6" r={0.5} rad={0.4} />                   {/* BOOT */}
    <B p={[-14, 1.6, 6]} s={[3.2, 1.6, 3.2]} c="#e6e6e6" r={0.5} rad={0.4} />                    {/* EN */}
    <B p={[-17, 1.6, 0]} s={[4, 1, 4]} c="#222" r={0.5} />                                       {/* UART chip */}
    <B p={[-10, 1.6, 10]} s={[1.6, 0.6, 1.2]} c="#2fbf5b" r={0.3} />                             {/* LED */}
    <Header n={15} p={[0, 0, -11.4]} /><Header n={15} p={[0, 0, 11.4]} />
  </group>
);

/* A4988 driver: 15.5 x 20.5, header rows 12.7 apart (pin 2x8) */
export const A4988: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[20.5, 1.6, 15.5]} c="#c4262e" r={0.45} />
    <B p={[1, 1.6, 0]} s={[5, 1, 5]} c="#17181a" r={0.4} />
    <B p={[-4.5, 1.6, 0]} s={[4.2, 3.4, 4.2]} c="#2a64c8" r={0.4} rad={0.4} />                   {/* current-set trimmer */}
    <B p={[6, 1.6, 4.5]} s={[3, 1.2, 2]} c="#2b2b2b" r={0.5} /><B p={[6, 1.6, -4.5]} s={[3, 1.2, 2]} c="#2b2b2b" r={0.5} />
    <B p={[7.5, 1.6, 0]} s={[3.5, 2, 3.5]} c="#88898c" m={0.8} r={0.4} />                        {/* VMOT cap */}
    <Header n={8} p={[0, 0, -6.35]} /><Header n={8} p={[0, 0, 6.35]} />
  </group>
);

/* MP1584 mini buck: 22 x 17 x 4 */
export const Mp1584: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[22, 1.6, 17]} c="#1f4fa8" r={0.45} />
    <B p={[-1, 1.6, 0]} s={[8, 2.4, 8]} c="#1b1b1d" r={0.4} rad={0.5} />                          {/* inductor */}
    <B p={[6, 1.6, -3]} s={[4.5, 1, 4.5]} c="#17181a" r={0.4} />
    <B p={[5, 1.6, 4.5]} s={[3.6, 3.2, 3.6]} c="#2a64c8" r={0.4} rad={0.4} />
    {[-6.5, 6.5].map((z, i) => [-9, 9].map((x, j) => <B key={`${i}${j}`} p={[x, 1.6, z]} s={[2.4, 0.15, 2.4]} c="#d4af37" m={1} r={0.3} />))}
  </group>
);

/* 3-cell 18650 holder + 3 cells in series. cells along x, 20 mm pitch */
export const Holder3S: React.FC = () => {
  const cell = (z: number, key: number) => (
    <group key={key} position={[0, 10.5, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[9.3, 9.3, 65.2, 48]} /><meshStandardMaterial color="#1f6fb8" roughness={0.45} metalness={0.2} /></mesh>
      <mesh position={[0, 32.7, 0]} castShadow><cylinderGeometry args={[9.35, 9.35, 0.9, 48]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0, -32.7, 0]} castShadow><cylinderGeometry args={[9.35, 9.35, 0.9, 48]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0, 33.5, 0]} castShadow><cylinderGeometry args={[3.7, 3.7, 0.8, 32]} /><meshStandardMaterial color="#d6d9dd" metalness={1} roughness={0.3} /></mesh>
    </group>);
  return (
    <group>
      <B p={[0, 0, 0]} s={[76, 3, 62]} c="#17181a" r={0.5} />
      {[-37, 37].map((x, i) => <B key={i} p={[x, 3, 0]} s={[3, 15, 62]} c="#17181a" r={0.5} />)}
      {[-10, 10].map((z, i) => <B key={i} p={[0, 3, z]} s={[70, 6, 1.4]} c="#17181a" r={0.5} />)}
      {[-31, 31].map((z, i) => <B key={i} p={[0, 3, z]} s={[76, 14, 1.6]} c="#17181a" r={0.5} />)}
      {[-20, 0, 20].map((z, i) => cell(z, i))}
      {/* series straps + wires (red +, black -) */}
      <B p={[-35.5, 9, 10]} s={[0.4, 8, 12]} c="#b9bec5" m={1} /><B p={[35.5, 9, -10]} s={[0.4, 8, 12]} c="#b9bec5" m={1} />
      <mesh position={[-39, 12, 20]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.9, 0.9, 16, 12]} /><meshStandardMaterial color="#c8202a" /></mesh>
      <mesh position={[39, 12, -20]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.9, 0.9, 16, 12]} /><meshStandardMaterial color="#111" /></mesh>
    </group>
  );
};

/* 3S BMS protection board 59 x 20 x 3.4 */
export const Bms3S: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[59, 1.6, 20]} c="#1e8a52" r={0.45} />
    {[-18, -9, 0, 9, 18].map((x, i) => <B key={i} p={[x, 1.6, -4.5]} s={[5, 1.8, 4.2]} c="#17181a" r={0.4} />)}
    {[-14, -4, 6, 16].map((x, i) => <B key={i} p={[x, 1.6, 5.5]} s={[3, 0.8, 1.6]} c="#2b2b2b" r={0.5} />)}
    {[-27.5, 27.5].map((x, i) => [-6, 0, 6].map((z, j) => <B key={`${i}${j}`} p={[x, 1.6, z]} s={[2.6, 0.2, 3]} c="#d4af37" m={1} r={0.3} />))}
  </group>
);

/* USB-C 3S charger module (size is an assumption: 40 x 22) */
export const UsbcCharger: React.FC = () => (
  <group>
    <B p={[0, 0, 0]} s={[40, 1.6, 22]} c="#c4262e" r={0.45} />
    <B p={[-17.5, 1.6, 0]} s={[8.9, 3.3, 7.4]} c="#b9bec5" m={1} r={0.3} rad={1} />               {/* USB-C receptacle */}
    <B p={[-4, 1.6, -4]} s={[5, 1, 5]} c="#17181a" r={0.4} /><B p={[6, 1.6, 3]} s={[8, 4, 8]} c="#1b1b1d" r={0.4} rad={0.6} />
    <B p={[14, 1.6, -6]} s={[4, 4.5, 4]} c="#88898c" m={0.8} r={0.4} />
    <B p={[-4, 1.6, 6]} s={[3, 0.8, 1.6]} c="#2fbf5b" r={0.3} />
    {[-6, 6].map((z, i) => <B key={i} p={[19, 1.6, z]} s={[2.6, 0.2, 3]} c="#d4af37" m={1} r={0.3} />)}
  </group>
);

export const ECAMS = [
  { p: [0, 330, 270] as [number, number, number], l: [0, 0, -42] as [number, number, number], fov: 38 },        // all five
  { p: [0, 120, 135] as [number, number, number], l: [0, 0, 0] as [number, number, number], fov: 34 },        // ESP32 close
  { p: [0, 175, 195] as [number, number, number], l: [0, 6, 0] as [number, number, number], fov: 34 },       // 3-cell holder close
];
export const ElectronicsStill: React.FC = () => {
  const f = useCurrentFrame(); const c = ECAMS[Math.min(f, ECAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[200, 500, 250]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-200} shadow-camera-right={200} shadow-camera-top={200} shadow-camera-bottom={-200} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        {f === 1 ? <Esp32 /> : f === 2 ? <Holder3S /> : (
          <group>
            <group position={[0, 0, -130]}><Holder3S /></group>
            <group position={[-36, 0, -60]}><Esp32 /></group>
            <group position={[38, 0, -60]}><A4988 /></group>
            <group position={[-34, 0, 0]}><Mp1584 /></group>
            <group position={[30, 0, 0]}><Bms3S /></group>
            <group position={[0, 0, 50]}><UsbcCharger /></group>
          </group>)}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
