import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";
import { B } from "./Electronics";

/* Pololu DRV8825 carrier (#2133), mm, y UP. 15.24 x 20.32 (0.6 x 0.8 in, from Pololu bottom photo with size arrows).
   Parts positions come from the clean top photo (a.pololu-files.com 0J4225) and the labelled bottom photo (0J4231), 3 Dec 2026.
   TOP view (as photo): trimmer top-left, chip in the middle. The pin names are printed on the BOTTOM side only (like the real board).
   Top coords (u from left, v from top, mm) -> x = u - 7.62, z = v - 10.16.  Header pins point DOWN (like a breadboard module). */
const W = 15.24, L = 20.32, K = 60;
const U = (u: number, v: number): [number, number] => [u - W / 2, v - L / 2];
const PV = (k: number) => 1.05 + 2.54 * k;
const PADS: { u: number; v: number; sq: boolean }[] = [];
for (let k = 0; k < 8; k++) { PADS.push({ u: 1.0, v: PV(k), sq: false }); PADS.push({ u: 14.15, v: PV(k), sq: k === 1 || k === 7 }); }
const TOPLEFT = ["EN", "M0", "M1", "M2", "RST", "SLP", "STEP", "DIR"];                // top view, left column = bottom view right column
const BOTLEFT = ["VMOT", "GND", "B2", "B1", "A1", "A2", "FLT", "GND"];                // bottom view left column = top view right column
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const padPath = (g: CanvasRenderingContext2D, x: number, y: number, sq: boolean) => {
  g.beginPath(); if (sq) g.rect(x - 0.95 * K, y - 0.95 * K, 1.9 * K, 1.9 * K); else g.arc(x, y, 0.95 * K, 0, 7);
  g.moveTo(x + 0.5 * K, y); g.arc(x, y, 0.5 * K, 0, 7, true); g.fill("evenodd");
};

const SideTex: React.FC<{ bottom?: boolean }> = ({ bottom }) => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = W * K; c.height = L * K; const g = c.getContext("2d")!;
    g.fillStyle = "#d9dce0";
    PADS.forEach((p) => padPath(g, (bottom ? W - p.u : p.u) * K, p.v * K, p.sq));
    if (!bottom) { g.strokeStyle = "#d9b24a"; g.lineWidth = 0.18 * K; g.beginPath(); g.arc(3.8 * K, 8.9 * K, 0.5 * K, 0, 7); g.stroke(); return tex(c); }
    // ---- bottom side: printed pin names (as on the real board) ----
    g.fillStyle = "#f4f1fa"; g.textBaseline = "middle"; g.font = `bold ${0.95 * K}px Arial, sans-serif`;
    const over = (s: string, x: number, y: number, align: CanvasTextAlign) => { g.textAlign = align; g.fillText(s, x, y); const w = g.measureText(s).width; const x0 = align === "left" ? x : x - w; g.fillRect(x0, y - 0.95 * K, w, 0.12 * K); };
    BOTLEFT.forEach((s, k) => { const y = PV(k) * K; if (s === "FLT") over(s, 2.45 * K, y, "left"); else { g.textAlign = "left"; g.fillText(s, 2.45 * K, y); } });
    TOPLEFT.forEach((s, k) => { const y = PV(k) * K, x = 12.95 * K;
      if (s === "M2") { g.save(); g.translate(12.3 * K, y); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillText("M2", 0, 0); g.restore(); }
      else if (s === "EN" || s === "RST" || s === "SLP") over(s, x, y, "right"); else { g.textAlign = "right"; g.fillText(s, x, y); } });
    g.textAlign = "center"; g.font = `bold ${1.5 * K}px Arial, sans-serif`; g.fillText("Pololu", 7.3 * K, 6.2 * K);
    g.font = `${0.95 * K}px Arial, sans-serif`; g.fillText("©2012", 6.6 * K, 7.9 * K); g.fillText("md20b", 6.6 * K, 9.1 * K);
    g.fillStyle = "#4f545b"; g.fillRect(4.4 * K, 10.3 * K, 6.4 * K, 5.1 * K);
    g.fillStyle = "#1e2124"; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc((5.3 + i * 1.6) * K, (11.2 + j * 1.6) * K, 0.22 * K, 0, 7); g.fill(); }
    g.fillStyle = "#f4f1fa"; g.fillRect(5.6 * K, 16.2 * K, 3.6 * K, 3.9 * K);
    g.fillStyle = "#9aa0a6"; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc((6.4 + i * 1.0) * K, 18.1 * K, 0.18 * K, 0, 7); g.fill(); }
    return tex(c);
  }, [bottom]);
  return bottom
    ? <mesh position={[0, -0.006, 0]} rotation={[Math.PI / 2, 0, Math.PI]}><planeGeometry args={[W, L]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>
    : <mesh position={[0, 1.606, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, L]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};

const Pcb: React.FC = () => {
  const g = useMemo(() => {
    const hw = W / 2, hl = L / 2, r = 0.5, s = new THREE.Shape();
    s.moveTo(-hw + r, -hl); s.lineTo(hw - r, -hl); s.quadraticCurveTo(hw, -hl, hw, -hl + r); s.lineTo(hw, hl - r); s.quadraticCurveTo(hw, hl, hw - r, hl);
    s.lineTo(-hw + r, hl); s.quadraticCurveTo(-hw, hl, -hw, hl - r); s.lineTo(-hw, -hl + r); s.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
    PADS.forEach((p) => { const [x, z] = U(p.u, p.v); const h = new THREE.Path(); h.absarc(x, -z, 0.5, 0, Math.PI * 2, true); s.holes.push(h); });
    return new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 20 });
  }, []);
  return <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#4a1f7e" roughness={0.38} /></mesh>;
};

/* two-end SMD part: body + silver end caps. long axis along x (horiz) or z (vert) */
const Smd: React.FC<{ u: number; v: number; len: number; wid: number; h: number; body: string; vert?: boolean; cap?: number }> = ({ u, v, len, wid, h, body, vert, cap = 0.6 }) => {
  const [x, z] = U(u, v); const sx = vert ? wid : len, sz = vert ? len : wid, mid = len - 2 * cap;
  const off = (len - cap) / 2;
  return (<group>
    <B p={[x, 1.6, z]} s={vert ? [wid, h, mid] : [mid, h, wid]} c={body} r={0.5} />
    {[-1, 1].map((s) => <B key={s} p={[x + (vert ? 0 : s * off), 1.6, z + (vert ? s * off : 0)]} s={vert ? [wid, h * 0.8, cap] : [cap, h * 0.8, wid]} c="#c8ccd1" m={1} r={0.35} />)}
  </group>);
};

const R100: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const t = useMemo(() => { const c = document.createElement("canvas"); c.width = 2.0 * K; c.height = 2.5 * K; const g = c.getContext("2d")!;
    g.fillStyle = "#f2f2f2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `bold ${0.78 * K}px Arial`; g.save(); g.translate(1.0 * K, 1.25 * K); g.rotate(Math.PI / 2); g.fillText("R100", 0, 0); g.restore(); return tex(c); }, []);
  return <mesh position={[x, 2.52, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.0, 2.5]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};
const ChipTxt: React.FC = () => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 9.7 * K; c.height = 4.4 * K; const g = c.getContext("2d")!;
    g.fillStyle = "#a9adb3"; g.textBaseline = "middle"; g.textAlign = "left";
    g.font = `${0.8 * K}px Arial`; g.fillText("AJLV", 0.7 * K, 1.2 * K); g.fillText("29TC", 0.7 * K, 2.2 * K);
    g.font = `bold ${1.15 * K}px Arial`; g.fillText("DRV8825", 0.7 * K, 3.35 * K);
    g.font = `bold ${0.9 * K}px Arial`; g.fillText("ti", 8.2 * K, 2.6 * K);
    g.fillStyle = "#050505"; g.beginPath(); g.arc(8.7 * K, 0.8 * K, 0.35 * K, 0, 7); g.fill();
    return tex(c);
  }, []);
  const [x, z] = U(7.6, 13.45);
  return <mesh position={[x, 2.72, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[9.7, 4.4]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>;
};

export const Drv8825: React.FC<{ flip?: boolean }> = ({ flip }) => {
  const [cx, cz] = U(7.6, 13.45);
  const [tx, tz] = U(4.0, 2.7);
  return (
    <group position={[0, flip ? 1.6 : 6.2, 0]} rotation={[0, 0, flip ? Math.PI : 0]}>
      <Pcb /><SideTex /><SideTex bottom />
      {/* header strips, pins DOWN */}
      {[-6.62 + 0.0, 6.53].map((x, i) => (<group key={i}>
        <B p={[i === 0 ? U(1.0, 0)[0] : U(14.15, 0)[0], -2.5, U(0, PV(3.5))[1]]} s={[2.54, 2.5, 20.32]} c="#17181a" r={0.5} />
        {Array.from({ length: 8 }).map((_, k) => <B key={k} p={[i === 0 ? U(1.0, 0)[0] : U(14.15, 0)[0], -5.7, U(0, PV(k))[1]]} s={[0.64, 7.4, 0.64]} c="#d4af37" m={1} r={0.3} />)}
      </group>))}
      {/* DRV8825 chip (HTSSOP-28): body + 14 leads each side */}
      <B p={[cx, 1.6, cz]} s={[9.7, 1.1, 4.4]} c="#0e0f11" r={0.4} /><ChipTxt />
      {Array.from({ length: 14 }).map((_, k) => [-1, 1].map((s) => <B key={`${k}${s}`} p={[cx + (k - 6.5) * 0.65, 1.6, cz + s * 2.55]} s={[0.3, 0.3, 1.3]} c="#c8ccd1" m={1} r={0.3} />))}
      {/* current-limit trimmer (VREF) */}
      <B p={[tx, 1.6, tz]} s={[3.2, 1.6, 3.4]} c="#ebe8e0" r={0.5} />
      <mesh position={[tx, 3.3, tz]}><cylinderGeometry args={[1.05, 1.05, 0.35, 32]} /><meshStandardMaterial color="#c9a66b" metalness={1} roughness={0.3} /></mesh>
      <B p={[tx, 3.62, tz]} s={[1.6, 0.1, 0.3]} c="#3a2f22" />
      {/* two R100 current-sense resistors */}
      {[7.0, 9.1].map((u, i) => { const [x, z] = U(u, 2.5); return (<group key={i}>
        <B p={[x, 1.6, z]} s={[2.0, 0.9, 2.5]} c="#17181a" r={0.5} /><R100 x={x} z={z} />
        {[-1, 1].map((s) => <B key={s} p={[x, 1.6, z + s * 1.6]} s={[2.0, 0.5, 0.75]} c="#c8ccd1" m={1} r={0.35} />)}
      </group>); })}
      <Smd u={11.4} v={2.5} len={3.9} wid={2.0} h={1.4} body="#a0714f" vert cap={0.7} />
      <Smd u={4.0} v={6.25} len={2.0} wid={1.2} h={0.7} body="#c9a56a" /><Smd u={4.0} v={7.65} len={2.0} wid={1.2} h={0.7} body="#c9a56a" />
      <Smd u={10.2} v={6.7} len={2.2} wid={1.0} h={0.7} body="#c9a56a" vert cap={0.5} /><Smd u={11.85} v={6.9} len={2.2} wid={1.0} h={0.7} body="#c9a56a" vert cap={0.5} />
      <Smd u={4.0} v={19.2} len={2.0} wid={1.1} h={0.7} body="#c9a56a" /><Smd u={7.0} v={19.2} len={2.0} wid={1.0} h={0.6} body="#17181a" /><Smd u={10.8} v={19.2} len={2.0} wid={1.0} h={0.6} body="#17181a" />
    </group>
  );
};

export const DCAMS = [
  { p: [0, 112, 6] as [number, number, number], l: [0, 6.5, 0] as [number, number, number], fov: 20 },
  { p: [0, 112, 6] as [number, number, number], l: [0, 2, 0] as [number, number, number], fov: 20 },
  { p: [-40, 36, 38] as [number, number, number], l: [0, 4, 0] as [number, number, number], fov: 34 },
];
export const DrvStill: React.FC = () => {
  const f = useCurrentFrame(); const c = DCAMS[Math.min(f, DCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[60, 200, 120]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        <Drv8825 flip={f === 1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
