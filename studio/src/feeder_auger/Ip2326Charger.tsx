import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";
import { B } from "./Electronics";

/* 2S/3S USB-C charging module with IP2326 (charge only, NO discharge protection). Built from the clean seller photo (3 Dec 2026).
   Size is SCALED from the USB-C connector width (8.94 mm): about 29.6 x 17.3 mm (not from a datasheet, check on a real board).
   Printed labels copied from the board: B+ B- VSET NTC ROT ISET RUV ROV G NTC D GND VIN. The Chinese note on the bottom edge is left out (font).
   u from left, v from top (mm) -> x = u - W/2, z = v - L/2. USB-C on the right edge. */
const W = 29.6, L = 17.3, K = 60, T = 1.0;
const U = (u: number, v: number): [number, number] => [u - W / 2, v - L / 2];
const ROUND: [number, number][] = [[1.0, 3.3], [1.0, 5.8], [1.0, 8.3], [1.0, 11.0], [13.3, 0.9], [15.7, 0.9], [18.3, 0.9], [24.0, 1.9], [24.0, 15.4]];
const SQUARE: [number, number][] = [[1.4, 1.1], [1.4, 15.8], [28.4, 1.25], [28.4, 15.8]];
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const Silk: React.FC = () => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = W * K; c.height = L * K; const g = c.getContext("2d")!;
    g.fillStyle = "#d7dadd";
    ROUND.forEach(([u, v]) => { g.beginPath(); g.arc(u * K, v * K, 0.95 * K, 0, 7); g.moveTo((u + 0.55) * K, v * K); g.arc(u * K, v * K, 0.55 * K, 0, 7, true); g.fill("evenodd"); });
    SQUARE.forEach(([u, v]) => { g.beginPath(); g.rect((u - 1.0) * K, (v - 1.0) * K, 2.0 * K, 2.0 * K); g.moveTo((u + 0.55) * K, v * K); g.arc(u * K, v * K, 0.55 * K, 0, 7, true); g.fill("evenodd"); });
    g.beginPath(); g.arc(6.3 * K, 15.5 * K, 0.9 * K, 0, 7); g.fill(); g.fillStyle = "#6b7077"; g.beginPath(); g.arc(6.3 * K, 15.5 * K, 0.45 * K, 0, 7); g.fill();
    g.fillStyle = "#f2f2f2"; g.textAlign = "center"; g.textBaseline = "middle";
    const lab = (s: string, u: number, v: number, rot = 0, size = 1.0) => { g.font = `bold ${size * K}px Arial, sans-serif`; g.save(); g.translate(u * K, v * K); g.rotate(rot); g.fillText(s, 0, 0); g.restore(); };
    lab("B+", 3.4, 3.4, 0, 1.15); lab("B−", 3.1, 12.4, 0, 1.15); lab("VSET", 4.1, 7.8, 0, 0.9); lab("NTC", 6.2, 10.0, 0, 0.85); lab("ROT", 6.2, 11.0, 0, 0.85);
    lab("ISET", 8.1, 11.6, Math.PI / 2, 0.85); lab("RUV", 3.6, 15.7, Math.PI / 2, 0.8); lab("ROV", 4.6, 15.9, Math.PI / 2, 0.8);
    lab("G", 11.8, 0.9, 0, 1.0); lab("NTC", 15.8, 2.4, 0, 0.9); lab("D", 19.7, 0.9, 0, 1.0);
    lab("GND", 26.9, 1.9, Math.PI / 2, 0.9); lab("VIN", 26.9, 15.4, Math.PI / 2, 0.9);
    return tex(c);
  }, []);
  return <mesh position={[0, T + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, L]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};
const Txt: React.FC<{ u: number; v: number; y: number; w: number; d: number; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void }> = ({ u, v, y, w, d, draw }) => {
  const t = useMemo(() => { const c = document.createElement("canvas"); c.width = Math.round(w * K); c.height = Math.round(d * K); const g = c.getContext("2d")!; g.textAlign = "center"; g.textBaseline = "middle"; draw(g, c.width, c.height); return tex(c); }, []);
  const [x, z] = U(u, v); return <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};
const Pcb: React.FC = () => {
  const g = useMemo(() => {
    const hw = W / 2, hl = L / 2, r = 0.6, s = new THREE.Shape();
    s.moveTo(-hw + r, -hl); s.lineTo(hw - r, -hl); s.quadraticCurveTo(hw, -hl, hw, -hl + r); s.lineTo(hw, hl - r); s.quadraticCurveTo(hw, hl, hw - r, hl);
    s.lineTo(-hw + r, hl); s.quadraticCurveTo(-hw, hl, -hw, hl - r); s.lineTo(-hw, -hl + r); s.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
    [...ROUND, ...SQUARE].forEach(([u, v]) => { const [x, z] = U(u, v); const h = new THREE.Path(); h.absarc(x, -z, 0.55, 0, Math.PI * 2, true); s.holes.push(h); });
    return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 20 });
  }, []);
  return <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#17181b" roughness={0.45} /></mesh>;
};
const P: React.FC<{ u: number; v: number; w: number; d: number; h: number; c: string; m?: number; rad?: number }> = ({ u, v, w, d, h, c, m = 0, rad = 0 }) => {
  const [x, z] = U(u, v); return <B p={[x, T, z]} s={[w, h, d]} c={c} m={m} r={0.45} rad={rad} />;
};

export const Ip2326Charger: React.FC = () => (
  <group>
    <Pcb /><Silk />
    {/* USB-C receptacle (8.94 x 7.35 x 3.26), sticks out a little at the right edge */}
    <P u={26.9} v={8.2} w={7.35} d={8.94} h={3.26} c="#b9bec5" m={1} rad={1.2} />
    <P u={30.0} v={8.2} w={0.5} d={7.4} h={1.2} c="#25272a" />
    {/* 2R2 inductor */}
    <P u={15.7} v={11.9} w={7.0} d={7.4} h={3.0} c="#9a9ca0" m={0.9} rad={0.3} />
    <Txt u={15.7} v={11.9} y={T + 3.01} w={7.0} d={7.4} draw={(g, w, h) => { g.fillStyle = "#3a3c40"; g.font = `bold ${1.9 * K}px Arial`; g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.fillText("2R2", 0, 0); g.restore(); }} />
    {/* IP2326 charge chip (QFN) */}
    <P u={8.3} v={6.5} w={4.2} d={4.2} h={0.8} c="#16171a" />
    <Txt u={8.3} v={6.5} y={T + 0.81} w={4.2} d={4.2} draw={(g, w, h) => { g.fillStyle = "#b8bbc0"; g.font = `${0.62 * K}px Arial`; g.fillText("IP2326", w / 2, h * 0.5); }} />
    {/* LED and small parts */}
    <P u={20.5} v={3.2} w={1.6} d={0.9} h={0.5} c="#f4f1dc" />
    {[5.8, 7.3, 8.8, 10.3, 11.8].map((v, i) => <P key={i} u={20.2} v={v} w={1.8} d={0.9} h={0.45} c="#1d1e21" />)}
    {[4.3, 5.8, 7.3, 8.8, 10.3].map((u, i) => <P key={i} u={u} v={14.2} w={0.9} d={1.8} h={0.45} c="#1d1e21" />)}
    <P u={9.4} v={1.7} w={2.0} d={1.2} h={0.6} c="#c9a56a" /><P u={11.6} v={3.3} w={2.0} d={1.2} h={0.6} c="#c9a56a" /><P u={5.2} v={3.3} w={2.0} d={1.2} h={0.6} c="#17181a" />
    <P u={4.3} v={5.4} w={2.0} d={1.1} h={0.6} c="#c9a56a" /><P u={4.3} v={6.7} w={2.0} d={1.1} h={0.6} c="#c9a56a" /><P u={12.9} v={7.2} w={2.0} d={1.1} h={0.6} c="#c9a56a" />
    <P u={21.4} v={13.9} w={1.1} d={2.0} h={0.6} c="#c9a56a" /><P u={5.9} v={11.6} w={2.0} d={1.1} h={0.6} c="#c9a56a" /><P u={5.9} v={12.9} w={2.0} d={1.1} h={0.6} c="#c9a56a" />
  </group>
);

export const CCAMS = [
  { p: [0, 170, 8] as [number, number, number], l: [0, 1, 0] as [number, number, number], fov: 24 },
  { p: [-38, 46, 60] as [number, number, number], l: [2, 1.5, 0] as [number, number, number], fov: 38 },
];
export const ChgStill: React.FC = () => {
  const f = useCurrentFrame(); const c = CCAMS[Math.min(f, CCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[60, 200, 120]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        <Ip2326Charger />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
