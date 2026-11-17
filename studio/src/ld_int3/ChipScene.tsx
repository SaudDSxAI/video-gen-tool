import React, { useMemo } from "react";
import * as THREE from "three";
import { Cam, Env } from "../ha/CamEnv";
import { useMmCanvas } from "../ha/kit";
import { prog, eo, clamp, V } from "./common";

/* chip scene: units = 0.1 mm.  module 180 x 255 (x right, z down on screen).  Die 38 x 38 units.            */
export const ORANGE = "#FF6A13", YEL = "#F2C230", BLU = "#5AA9FF";
export type BlockDef = { id: string; x0: number; z0: number; x1: number; z1: number; col: string; label: string; sub?: string };
export const DIE = 38;
export const BLOCKS: BlockDef[] = [
  { id: "cpu0", x0: -17.5, z0: -17.5, x1: -1.5, z1: -6, col: "#5B7DB1", label: "CORE 1", sub: "" },
  { id: "cpu1", x0: 1.5, z0: -17.5, x1: 17.5, z1: -6, col: "#4E6E9E", label: "CORE 2", sub: "" },
  { id: "mat", x0: -17.5, z0: -3.5, x1: 17.5, z1: 2.0, col: "#C9621F", label: "INTERRUPT MATRIX" },
  { id: "sram", x0: -17.5, z0: 5, x1: -4, z1: 17.5, col: "#4C8A7B", label: "SRAM" },
  { id: "gpio", x0: -1.5, z0: 5, x1: 17.5, z1: 10.5, col: "#8E7A3E", label: "GPIO · IO MUX" },
  { id: "tim", x0: -1.5, z0: 12.5, x1: 5.5, z1: 17.5, col: "#6C5B94", label: "TIMERS" },
  { id: "rad", x0: 7.5, z0: 12.5, x1: 17.5, z1: 17.5, col: "#7B6A5E", label: "Wi-Fi · BT" },
];
export const PAD = { x: 12, z: 19.6 };                 // GPIO 19 bond pad (bottom edge of the die)
export const TIM_PAD = { x: 2, z: 19.6 };
const Y = 1.9;
export const PATH_ENC: V[] = [[PAD.x, Y, PAD.z], [PAD.x, Y, 10.5], [PAD.x, Y, 5], [PAD.x, Y, 2.0], [PAD.x, Y, 0.9], [-9, Y, 0.9], [-9, Y, -6], [-9, Y, -9.5]];
export const PATH_TIM: V[] = [[TIM_PAD.x, Y, TIM_PAD.z], [TIM_PAD.x, Y, 17.5], [TIM_PAD.x, Y, 12.5], [TIM_PAD.x, Y, 2.0], [TIM_PAD.x, Y, -2.4], [-5, Y, -2.4], [-5, Y, -6], [-5, Y, -9.5]];
const lens = (P: V[]) => { const l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return l; };
export const atPath = (P: V[], p: number): V => {
  const L = lens(P); const d = clamp(p) * L[L.length - 1]; let i = 1; while (i < P.length - 1 && d > L[i]) i++;
  const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [0, 1, 2].map((k) => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * clamp(f)) as V;
};
const trail = (P: V[], p: number): V[] => {
  const L = lens(P); const d = clamp(p) * L[L.length - 1]; const out: V[] = [P[0]];
  for (let i = 1; i < P.length; i++) { if (d >= L[i]) out.push(P[i]); else { const f = (d - L[i - 1]) / (L[i] - L[i - 1]); out.push([0, 1, 2].map((k) => P[i - 1][k] + (P[i][k] - P[i - 1][k]) * f) as V); break; } }
  return out;
};
const TrailMesh: React.FC<{ P: V[]; p: number; col: string; r?: number }> = ({ P, p, col, r = 0.22 }) => {
  const pts = trail(P, p); if (pts.length < 2 || p <= 0) return null;
  const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)), false, "catmullrom", 0.02);
  return <mesh><tubeGeometry args={[curve, Math.max(16, pts.length * 14), r, 8, false]} /><meshBasicMaterial color={col} /></mesh>;
};

const labelTex = (txt: string, sub: string | undefined, w: number, h: number) => {
  const c = document.createElement("canvas"); c.width = Math.round(w * 40); c.height = Math.round(h * 40); const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `700 ${Math.min(h * 0.3, 2.5) * 40}px "ItBarlow", Impact, sans-serif`; g.fillText(txt, c.width / 2, c.height * (sub ? 0.42 : 0.5));
  if (sub) { g.font = `600 ${Math.min(h * 0.16, 1.2) * 40}px "ItPlex", sans-serif`; g.fillStyle = "rgba(255,255,255,0.78)"; g.fillText(sub, c.width / 2, c.height * 0.72); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const Block: React.FC<{ b: BlockDef; glow: number; op: number; pause?: boolean }> = ({ b, glow, op }) => {
  const w = b.x1 - b.x0, d = b.z1 - b.z0; const tex = useMemo(() => labelTex(b.label, b.sub, w, d), [b]);
  return (
    <group position={[(b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2]}>
      <mesh position={[0, 0.6, 0]}><boxGeometry args={[w, 1.2, d]} /><meshStandardMaterial color={b.col} roughness={0.5} metalness={0.15} emissive={ORANGE} emissiveIntensity={glow * 0.75} transparent opacity={op} /></mesh>
      <mesh position={[0, 1.24, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} /></mesh>
    </group>
  );
};

export type ChipState = { t: number; shield: number; pkg: number; glow: Record<string, number>; pulses: { P: V[]; p: number; col: string }[]; padGlow: number; timGlow: number };
export const ChipScene: React.FC<{ s: ChipState; cam: { p: V; l: V } }> = ({ s, cam }) => {
  const pcbTex = useMmCanvas(180, 255, 5, (g) => {
    g.fillStyle = "#15161A"; g.fillRect(-90, -127.5, 180, 255);
    g.strokeStyle = "#C9A24A"; g.lineWidth = 2.2; g.lineJoin = "round"; g.beginPath(); let x = -72, y = -118; g.moveTo(x, y);
    for (let i = 0; i < 9; i++) { const dir = i % 2 ? -1 : 1; g.lineTo(x, y + dir * 46); x += 16; g.lineTo(x, y + dir * 46); }
    g.lineTo(x, -118); g.lineTo(78, -118); g.stroke();
    g.fillStyle = "#C9A24A"; for (let i = 0; i < 16; i++) { g.fillRect(-90 + 3, -110 + i * 15.2 + 40 * 0, 5, 7); g.fillRect(90 - 8, -110 + i * 15.2, 5, 7); }
    for (let i = 0; i < 11; i++) g.fillRect(-72 + i * 14.4, 118, 7, 5);
  }, []);
  const shTex = useMmCanvas(180, 190, 5, (g) => {
    const gr = g.createLinearGradient(-90, -95, 90, 95); gr.addColorStop(0, "#DFE2E7"); gr.addColorStop(0.5, "#BFC4CB"); gr.addColorStop(1, "#D8DBE0"); g.fillStyle = gr; g.fillRect(-90, -95, 180, 190);
  }, []);
  const pkgTex = useMmCanvas(50, 50, 20, (g) => {
    g.fillStyle = "#101114"; g.fillRect(-25, -25, 50, 50); g.beginPath(); g.arc(-18.5, -18.5, 1.3, 0, 7); g.fillStyle = "#6B6F78"; g.fill();
  }, []);
  const dieTex = useMmCanvas(DIE, DIE, 40, (g) => {
    g.fillStyle = "#2B323C"; g.fillRect(-DIE / 2, -DIE / 2, DIE, DIE);
    g.strokeStyle = "rgba(190,200,215,0.22)"; g.lineWidth = 0.05; for (let i = -18; i <= 18; i += 1) { g.beginPath(); g.moveTo(i, -19); g.lineTo(i, 19); g.stroke(); g.beginPath(); g.moveTo(-19, i); g.lineTo(19, i); g.stroke(); }
    g.fillStyle = "#C9A24A"; for (let i = 0; i < 28; i++) { const a = -17 + i * 1.25; g.fillRect(a, 18.0, 0.7, 0.9); g.fillRect(a, -18.9, 0.7, 0.9); g.fillRect(-18.9, a, 0.9, 0.7); g.fillRect(18.0, a, 0.9, 0.7); }
  }, []);
  const so = clamp(s.shield), po = clamp(s.pkg);
  const lift = (1 - so) * 1;      // shield lifts as it fades
  const dieOp = 1;
  return (
    <>
      <Cam p={cam.p} l={cam.l} />
      <Env intensity={0.6} />
      <ambientLight intensity={0.22} />
      <directionalLight position={[-120, 260, 160]} intensity={1.9} />
      <directionalLight position={[160, 160, -140]} intensity={0.7} color="#dfe8ff" />
      {/* module pcb */}
      <mesh position={[0, -2, 0]}><boxGeometry args={[180, 4, 255]} />
        <meshStandardMaterial attach="material-0" color="#14151A" roughness={0.5} /><meshStandardMaterial attach="material-1" color="#14151A" roughness={0.5} />
        <meshStandardMaterial attach="material-2" map={pcbTex} roughness={0.45} metalness={0.1} />
        <meshStandardMaterial attach="material-3" color="#0c0c0e" /><meshStandardMaterial attach="material-4" color="#14151A" /><meshStandardMaterial attach="material-5" color="#14151A" /></mesh>
      {/* things under the shield: flash chip, crystal, caps */}
      <mesh position={[-62, 2, 55]}><boxGeometry args={[40, 4, 52]} /><meshStandardMaterial color="#17181B" roughness={0.5} /></mesh>
      <mesh position={[60, 2, 62]}><boxGeometry args={[34, 4, 28]} /><meshStandardMaterial color="#C8CCD2" metalness={0.9} roughness={0.3} /></mesh>
      {[[-64, 108], [-52, 108], [60, 100], [72, 100], [64, 18], [-70, 100]].map(([x, z], i) => <mesh key={i} position={[x, 1.2, z]}><boxGeometry args={[9, 2.4, 5]} /><meshStandardMaterial color={i % 2 ? "#B38A2F" : "#2A2622"} roughness={0.5} /></mesh>)}
      {/* the ESP32 chip: package (turns transparent) + die with the blocks */}
      <group position={[0, 0, 28]}>
        <mesh position={[0, 1.6, 0]}><boxGeometry args={[50, 3.2, 50]} /><meshStandardMaterial color="#C7CBD1" metalness={0.9} roughness={0.3} transparent opacity={po} /></mesh>
        <mesh position={[0, 3.26, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={po > 0.01}><planeGeometry args={[50, 50]} /><meshStandardMaterial map={pkgTex} roughness={0.55} metalness={0.1} transparent opacity={po} /></mesh>
        {Array.from({ length: 12 }, (_, i) => [[-26.2, -22 + i * 4], [26.2, -22 + i * 4], [-22 + i * 4, -26.2], [-22 + i * 4, 26.2]].map(([x, z], k) => <mesh key={i + "_" + k} position={[x, 0.6, z]}><boxGeometry args={[2.6, 1.0, 2.6]} /><meshStandardMaterial color="#C9CED6" metalness={0.9} roughness={0.3} /></mesh>))}
        <group position={[0, 3.3, 0]} scale={[1, 1, 1]}>
          <mesh position={[0, -0.2, 0]}><boxGeometry args={[DIE + 1.6, 0.5, DIE + 1.6]} /><meshStandardMaterial color="#1B2027" roughness={0.5} metalness={0.3} /></mesh>
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[DIE, DIE]} /><meshStandardMaterial map={dieTex} roughness={0.35} metalness={0.5} transparent opacity={dieOp} /></mesh>
          {BLOCKS.map((b) => <Block key={b.id} b={b} glow={s.glow[b.id] ?? 0} op={1 - po * 0.9} />)}
          {/* pads + pulses */}
          <mesh position={[PAD.x, 0.9, PAD.z - 1]}><boxGeometry args={[1.5, 0.6, 1.8]} /><meshStandardMaterial color={YEL} emissive={YEL} emissiveIntensity={s.padGlow} roughness={0.4} /></mesh>
          <mesh position={[TIM_PAD.x, 0.9, TIM_PAD.z - 1]}><boxGeometry args={[1.5, 0.6, 1.8]} /><meshStandardMaterial color={BLU} emissive={BLU} emissiveIntensity={s.timGlow} roughness={0.4} /></mesh>
          {s.pulses.map((q, i) => { if (q.p <= 0 || q.p >= 1) return null; const at = atPath(q.P, q.p); return (
            <group key={i}><TrailMesh P={q.P} p={q.p} col={q.col} />
              <mesh position={at}><sphereGeometry args={[0.7, 20, 20]} /><meshBasicMaterial color="#ffffff" /></mesh>
              <mesh position={at}><sphereGeometry args={[1.3, 20, 20]} /><meshBasicMaterial color={q.col} transparent opacity={0.45} /></mesh></group>); })}
        </group>
      </group>
      {/* metal shield (lifts off and fades) */}
      {so > 0.01 && <group position={[0, 12 + lift * 90, 32.5]} rotation={[lift * -0.35, 0, lift * 0.12]}>
        <mesh><boxGeometry args={[180, 22, 190]} />
          {[0, 1, 3, 4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#C7CBD1" metalness={0.95} roughness={0.28} transparent opacity={so} />)}
          <meshStandardMaterial attach="material-2" map={shTex} metalness={0.9} roughness={0.3} transparent opacity={so} /></mesh></group>}
    </>
  );
};
