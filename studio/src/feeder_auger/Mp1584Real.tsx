import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";
import { B } from "./Electronics";

/* MP1584EN mini buck module, 22 x 17 mm. Built from the clean top photo (protosupplies.com, 3 Dec 2026).
   Landscape, as in the photo. u from left, v from top (mm) -> x = u - 11, z = v - 8.5. PCB 1.0 thick, inductor ~3 mm.
   Pads (2 holes each): top-left OUT+, bottom-left OUT-, top-right IN+, bottom-right IN-. Board prints: "+" "-" rings, "MH". Parts print: 4R7, SS34, MP1584EN. */
const W = 22, L = 17, K = 60, T = 1.0;
const U = (u: number, v: number): [number, number] => [u - W / 2, v - L / 2];
const HOLES: [number, number][] = [[1.45, 1.6], [1.45, 4.3], [1.45, 13.1], [1.45, 15.5], [19.9, 1.6], [19.9, 4.1], [19.9, 13.1], [19.9, 15.5]];
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const Top: React.FC = () => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = W * K; c.height = L * K; const g = c.getContext("2d")!;
    g.fillStyle = "#d3d6da";
    ([[1.45, 1.6, 4.3], [1.45, 13.1, 15.5], [19.9, 1.6, 4.1], [19.9, 13.1, 15.5]] as number[][]).forEach(([u, v1, v2]) => {
      g.beginPath(); g.rect((u - 1.1) * K, (v1 - 1.1) * K, 2.2 * K, (v2 - v1 + 2.2) * K);
      [v1, v2].forEach((v) => { g.moveTo((u + 0.5) * K, v * K); g.arc(u * K, v * K, 0.5 * K, 0, 7, true); }); g.fill("evenodd"); });
    g.strokeStyle = "#eceef0"; g.fillStyle = "#eceef0"; g.lineWidth = 0.12 * K; g.textAlign = "center"; g.textBaseline = "middle";
    const sym = (u: number, v: number, s: string) => { g.beginPath(); g.arc(u * K, v * K, 0.62 * K, 0, 7); g.stroke(); g.font = `bold ${0.95 * K}px Arial`; g.fillText(s, u * K, (v + 0.05) * K); };
    sym(3.4, 1.9, "+"); sym(3.9, 15.2, "−");
    g.font = `bold ${0.9 * K}px Arial`; g.save(); g.translate(8.9 * K, 15.7 * K); g.fillText("MH", 0, 0); g.restore();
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
    const hw = W / 2, hl = L / 2, r = 0.5, s = new THREE.Shape();
    s.moveTo(-hw + r, -hl); s.lineTo(hw - r, -hl); s.quadraticCurveTo(hw, -hl, hw, -hl + r); s.lineTo(hw, hl - r); s.quadraticCurveTo(hw, hl, hw - r, hl);
    s.lineTo(-hw + r, hl); s.quadraticCurveTo(-hw, hl, -hw, hl - r); s.lineTo(-hw, -hl + r); s.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
    HOLES.forEach(([u, v]) => { const [x, z] = U(u, v); const h = new THREE.Path(); h.absarc(x, -z, 0.5, 0, Math.PI * 2, true); s.holes.push(h); });
    return new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 20 });
  }, []);
  return <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#146a38" roughness={0.35} /></mesh>;
};
const P: React.FC<{ u: number; v: number; w: number; d: number; h: number; c: string; m?: number; rad?: number }> = ({ u, v, w, d, h, c, m = 0, rad = 0 }) => {
  const [x, z] = U(u, v); return <B p={[x, T, z]} s={[w, h, d]} c={c} m={m} r={0.45} rad={rad} />;
};
const Smd: React.FC<{ u: number; v: number; len: number; wid: number; h: number; body: string; vert?: boolean; cap?: number }> = ({ u, v, len, wid, h, body, vert, cap = 0.6 }) => {
  const [x, z] = U(u, v), mid = len - 2 * cap, off = (len - cap) / 2;
  return (<group><B p={[x, T, z]} s={vert ? [wid, h, mid] : [mid, h, wid]} c={body} r={0.5} />
    {[-1, 1].map((s) => <B key={s} p={[x + (vert ? 0 : s * off), T, z + (vert ? s * off : 0)]} s={vert ? [wid, h * 0.8, cap] : [cap, h * 0.8, wid]} c="#c8ccd1" m={1} r={0.35} />)}</group>);
};

export const Mp1584Real: React.FC = () => {
  const [cx, cz] = U(14.3, 7.1);
  return (
    <group position={[0, 0, 0]}>
      <Pcb /><Top />
      {/* 4.7 uH inductor (marked 4R7) */}
      <P u={6.55} v={11.0} w={7.1} d={7.0} h={3.0} c="#9a9ca0" m={0.9} rad={0.3} />
      <Txt u={6.55} v={11.0} y={T + 3.01} w={7.1} d={7.0} draw={(g, w, h) => { g.fillStyle = "#3a3c40"; g.font = `bold ${1.9 * K}px Arial`; g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.fillText("4R7", 0, 0); g.restore(); }} />
      {/* SS34 Schottky diode */}
      <Smd u={14.3} v={14.3} len={6.1} wid={2.6} h={1.9} body="#151618" cap={0.9} />
      <Txt u={14.3} v={14.3} y={T + 1.92} w={4.0} d={2.6} draw={(g, w, h) => { g.fillStyle = "#e6e6e6"; g.font = `bold ${1.15 * K}px Arial`; g.fillText("SS34", w / 2, h / 2); }} />
      {/* MP1584EN chip, SOIC-8 */}
      <B p={[cx, T, cz]} s={[4.9, 1.5, 3.9]} c="#121316" r={0.4} />
      {[-1, 1].map((s) => [0, 1, 2, 3].map((k) => <B key={`${s}${k}`} p={[cx + (k - 1.5) * 1.27, T, cz + s * 2.45]} s={[0.45, 0.3, 1.1]} c="#c8ccd1" m={1} r={0.3} />))}
      <Txt u={14.3} v={7.1} y={T + 1.51} w={4.9} d={3.9} draw={(g, w, h) => { g.fillStyle = "#b8bbc0"; g.font = `${0.62 * K}px Arial`; g.fillText("MP1584EN", w / 2, h * 0.3); g.fillText("13828629", w / 2, h * 0.52); g.fillText("MPSJ18", w / 2, h * 0.74); }} />
      {/* V-adjust trimmer */}
      <P u={6.2} v={2.5} w={2.8} d={2.8} h={1.4} c="#d9dadc" m={0.6} />
      <mesh position={[U(6.2, 2.5)[0], T + 1.5, U(6.2, 2.5)[1]]}><cylinderGeometry args={[0.8, 0.8, 0.25, 28]} /><meshStandardMaterial color="#c9a66b" metalness={1} roughness={0.3} /></mesh>
      {/* tantalum-style caps on both sides, small R and C parts */}
      <Smd u={1.1} v={8.5} len={4.6} wid={1.6} h={1.6} body="#d8d4c8" vert cap={0.8} /><Smd u={20.4} v={8.4} len={4.6} wid={1.6} h={1.6} body="#d8d4c8" vert cap={0.8} />
      <Smd u={11.1} v={2.3} len={1.8} wid={0.9} h={0.5} body="#17181a" cap={0.4} /><Smd u={11.1} v={4.0} len={1.8} wid={0.9} h={0.5} body="#17181a" cap={0.4} />
      <Smd u={14.4} v={2.5} len={1.8} wid={0.9} h={0.5} body="#c9a56a" cap={0.4} /><Smd u={18.1} v={6.4} len={0.9} wid={1.8} h={0.5} body="#17181a" vert cap={0.4} />
      <Smd u={18.1} v={9.4} len={0.9} wid={1.8} h={0.5} body="#17181a" vert cap={0.4} /><Smd u={17.4} v={11.0} len={1.8} wid={0.9} h={0.5} body="#c9a56a" vert cap={0.4} />
      <Smd u={3.6} v={5.6} len={1.8} wid={0.9} h={0.5} body="#c9a56a" cap={0.4} /><Smd u={8.4} v={5.6} len={1.8} wid={0.9} h={0.5} body="#c9a56a" cap={0.4} />
    </group>
  );
};

export const MCAMS = [
  { p: [0, 128, 6] as [number, number, number], l: [0, 1, 0] as [number, number, number], fov: 24 },
  { p: [-36, 42, 60] as [number, number, number], l: [0, 1.5, 0] as [number, number, number], fov: 36 },
];
export const MpStill: React.FC = () => {
  const f = useCurrentFrame(); const c = MCAMS[Math.min(f, MCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[60, 200, 120]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        <Mp1584Real />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
