import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Cam, Env } from "./Auger";
import { B } from "./Electronics";

/* ESP32 DevKit V1 (DOIT, 30-pin), mm, y UP. Built from a clean top-view picture of the real board (espboards.dev, 3 Dec 2026).
   Positions below come from that picture. USB end at -z (TOP of the frame, same as the photo, so printed text reads upright), antenna at +z.
   Only the board's OWN printed labels are drawn (white text on the black PCB). Pin headers point DOWN (under the board), like the real board.
   Board 28.5 x 51.5, pin rows 25.4 apart, pitch 2.54, first pad 10.0 from the USB edge. */
const W = 28.5, L = 51.5, K = 40;
const U = (u: number, v: number): [number, number] => [u - 14.25, v - 25.75];       // picture (u from left, v from top) -> x, z
const LEFT_COL = ["3V3", "GND", "D15", "D2", "D4", "RX2", "TX2", "D5", "D18", "D19", "D21", "RX0", "TX0", "D22", "D23"];     // picture left column, USB end first
const RIGHT_COL = ["VIN", "GND", "D13", "D12", "D14", "D27", "D26", "D25", "D33", "D32", "D35", "D34", "VN", "VP", "EN"];   // picture right column
const HOLES: [number, number][] = [[2.25, 2.2], [26.25, 2.2], [2.25, 49.2], [26.25, 49.2]];
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const Silk: React.FC = () => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = W * K; c.height = L * K; const g = c.getContext("2d")!;
    g.textAlign = "center"; g.textBaseline = "middle";
    // mounting hole rings
    HOLES.forEach(([u, v]) => { g.fillStyle = "#c9ccd0"; g.beginPath(); g.arc(u * K, v * K, 1.9 * K, 0, 7); g.moveTo((u + 1.2) * K, v * K); g.arc(u * K, v * K, 1.2 * K, 0, 7, true); g.fill("evenodd"); });
    // printed pin names
    g.fillStyle = "#e6e8ea"; g.font = `bold ${1.1 * K}px Arial, sans-serif`;
    const lab = (s: string, u: number, v: number, rot = Math.PI / 2) => { g.save(); g.translate(u * K, v * K); g.rotate(rot); g.fillText(s, 0, 0); g.restore(); };
    LEFT_COL.forEach((s, k) => lab(s, 3.7, 10 + 2.54 * k));
    RIGHT_COL.forEach((s, k) => lab(s, 24.8, 10 + 2.54 * k));
    g.font = `bold ${1.2 * K}px Arial, sans-serif`; lab("BOOT", 9.2, 2.7); lab("EN", 19.3, 2.7);
    // antenna keep-out with meander trace
    g.fillStyle = "#3f4348"; g.fillRect(5.3 * K, 45.0 * K, 17.9 * K, 6.0 * K);
    g.strokeStyle = "#bdbfc2"; g.lineWidth = 0.38 * K; g.lineJoin = "miter"; g.beginPath();
    g.moveTo(6.2 * K, 50.4 * K); g.lineTo(6.2 * K, 47.0 * K); g.lineTo(8.6 * K, 47.0 * K); g.lineTo(8.6 * K, 49.8 * K);
    for (let i = 0; i < 4; i++) { const x0 = 8.6 + i * 3.4; g.lineTo((x0 + 1.7) * K, 49.8 * K); g.lineTo((x0 + 1.7) * K, 46.4 * K); g.lineTo((x0 + 3.4) * K, 46.4 * K); g.lineTo((x0 + 3.4) * K, 49.8 * K); }
    g.stroke();
    return tex(c);
  }, []);
  return (<mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, L]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>);
};

const LidTxt: React.FC = () => {
  const t = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 17.9 * K; c.height = 18.9 * K; const g = c.getContext("2d")!;
    g.fillStyle = "#23262a"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `${0.95 * K}px Arial, sans-serif`; g.fillText("FCC ID:2AC7Z-ESPWROOM32", 8.95 * K, 2.2 * K);
    g.strokeStyle = "#23262a"; g.lineWidth = 0.1 * K; g.strokeRect(8.6 * K, 3.6 * K, 1.6 * K, 1.6 * K); g.font = `bold ${1.2 * K}px Arial`; g.fillText("R", 9.4 * K, 4.45 * K);
    g.beginPath(); g.arc(12.4 * K, 4.4 * K, 0.85 * K, 0, 7); g.stroke();
    g.font = `${0.95 * K}px Arial`; g.fillText("211-161007", 5.4 * K, 4.4 * K);
    g.font = `bold ${1.9 * K}px Arial`; g.fillText("CE", 12.0 * K, 9.0 * K);
    g.beginPath(); g.arc(7.0 * K, 9.0 * K, 1.5 * K, 0, 7); g.lineWidth = 0.18 * K; g.stroke(); g.beginPath(); g.arc(7.0 * K, 9.0 * K, 0.8 * K, 0, 5.5); g.stroke();
    g.fillStyle = "#16181b"; g.beginPath(); g.roundRect(14.0 * K, 15.0 * K, 3.3 * K, 1.5 * K, 0.5 * K); g.fill();
    g.fillStyle = "#e8e8e8"; g.font = `bold ${1.0 * K}px Arial`; g.fillText("W", 15.65 * K, 15.8 * K);
    g.fillStyle = "#23262a"; g.font = `bold ${1.55 * K}px Arial`; g.textAlign = "right"; g.fillText("ESP-WROOM-32", 13.6 * K, 15.8 * K);
    return tex(c);
  }, []);
  const [x, z] = U(14.25, 35.05);
  return (<mesh position={[x, 4.73, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[17.9, 18.9]} /><meshBasicMaterial map={t} transparent toneMapped={false} /></mesh>);
};

const Pcb: React.FC = () => {
  const g = useMemo(() => {
    const r = 1.6, s = new THREE.Shape(); const hw = W / 2, hl = L / 2;
    s.moveTo(-hw + r, -hl); s.lineTo(hw - r, -hl); s.quadraticCurveTo(hw, -hl, hw, -hl + r); s.lineTo(hw, hl - r); s.quadraticCurveTo(hw, hl, hw - r, hl);
    s.lineTo(-hw + r, hl); s.quadraticCurveTo(-hw, hl, -hw, hl - r); s.lineTo(-hw, -hl + r); s.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
    HOLES.forEach(([u, v]) => { const [x, z] = U(u, v); const h = new THREE.Path(); h.absarc(x, -z, 1.2, 0, Math.PI * 2, true); s.holes.push(h); });
    return new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false, curveSegments: 24 });
  }, []);
  return <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#15171b" roughness={0.5} /></mesh>;
};

const Part: React.FC<{ u: number; v: number; w: number; d: number; h: number; c: string; y?: number; m?: number; rad?: number }> = ({ u, v, w, d, h, c, y = 1.6, m = 0, rad = 0 }) => {
  const [x, z] = U(u, v); return <B p={[x, y, z]} s={[w, h, d]} c={c} m={m} r={0.45} rad={rad} />;
};

export const Esp32Labelled: React.FC = () => {
  const [cx, cz] = U(14.25, 35.05);
  const pads: [number, number][] = [];
  for (let k = 0; k < 15; k++) { pads.push([1.55, 10 + 2.54 * k]); pads.push([26.95, 10 + 2.54 * k]); }
  return (
    <group position={[0, 6.2, 0]}>
      <Pcb /><Silk />
      {/* solder pads on top, header pins go DOWN */}
      {pads.map(([u, v], i) => { const [x, z] = U(u, v); return (<mesh key={i} position={[x, 1.64, z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.5, 1.0, 24]} /><meshStandardMaterial color="#cfd2d6" metalness={0.9} roughness={0.3} /></mesh>); })}
      {[-12.7, 12.7].map((x, i) => (<group key={i}>
        <B p={[x, -2.5, 2.03]} s={[2.54, 2.5, 38.1]} c="#17181a" r={0.5} />
        {Array.from({ length: 15 }).map((_, k) => <B key={k} p={[x, -5.7, -15.75 + 2.54 * k]} s={[0.64, 7.4, 0.64]} c="#d4af37" m={1} r={0.3} />)}
      </group>))}
      {/* WROOM-32 module: shield can + printed lid */}
      <B p={[cx, 1.6, cz]} s={[17.9, 3.1, 18.9]} c="#c3c8ce" m={1} r={0.35} /><LidTxt />
      {/* micro-USB and the two buttons (BOOT and EN as printed on the board) */}
      <Part u={14.25} v={1.4} w={7.5} d={5.6} h={2.8} c="#b9bec5" m={1} />
      <Part u={5.8} v={2.7} w={3.4} d={4.6} h={2.0} c="#202225" /><Part u={22.7} v={2.7} w={3.4} d={4.6} h={2.0} c="#202225" />
      <Part u={5.8} v={2.7} w={2.0} d={2.0} h={2.4} c="#7b8088" rad={0.5} /><Part u={22.7} v={2.7} w={2.0} d={2.0} h={2.4} c="#7b8088" rad={0.5} />
      {/* USB-serial chip (QFN), 3.3 V regulator (SOT-223), diode, transistors, LEDs, small parts */}
      <Part u={8.25} v={12.4} w={5.1} d={5.1} h={0.9} c="#1b1c1f" />
      <Part u={18.4} v={11.8} w={4.6} d={4.8} h={1.6} c="#16171a" /><Part u={22.2} v={11.8} w={2.6} d={4.6} h={0.4} c="#a9adb2" m={1} />
      {[10.1, 11.8, 13.5].map((v, i) => <Part key={i} u={15.4} v={v} w={2.0} d={1.0} h={0.4} c="#a9adb2" m={1} />)}
      <Part u={20.5} v={18.0} w={5.0} d={2.6} h={1.9} c="#17181a" /><Part u={18.6} v={18.0} w={0.8} d={2.6} h={2.0} c="#9aa0a6" m={1} />
      <Part u={8.3} v={17.6} w={2.9} d={1.3} h={1.2} c="#17181a" /><Part u={15.2} v={18.2} w={2.9} d={1.3} h={1.2} c="#17181a" />
      <Part u={9.4} v={21.6} w={1.6} d={0.9} h={0.5} c="#e0262d" /><Part u={19.0} v={21.6} w={1.6} d={0.9} h={0.5} c="#2b6fe0" />
      {[11.7, 13.3, 14.9, 16.5, 17.9].map((u, i) => <Part key={i} u={u} v={21.6} w={1.2} d={1.6} h={0.5} c="#2b2d31" />)}
      {[[5.3, 8.1, "#b7babd"], [8.3, 8.1, "#b7babd"], [13.8, 8.1, "#c9a56a"], [17.7, 8.1, "#b7babd"], [6.3, 20.7, "#2b2d31"], [6.3, 22.6, "#2b2d31"], [21.7, 20.7, "#c9a56a"], [21.8, 22.6, "#c9a56a"]].map(([u, v, c], i) =>
        <Part key={i} u={u as number} v={v as number} w={1.6} d={1.0} h={0.5} c={c as string} />)}
    </group>
  );
};

export const PCAMS = [
  { p: [0, 100, 9] as [number, number, number], l: [0, 6, 0] as [number, number, number], fov: 38 },
  { p: [-62, 52, 58] as [number, number, number], l: [0, 6, -2] as [number, number, number], fov: 36 },
  { p: [0, 42, 84] as [number, number, number], l: [0, 6, 18] as [number, number, number], fov: 34 },
];
export const Esp32Still: React.FC = () => {
  const f = useCurrentFrame(); const c = PCAMS[Math.min(f, PCAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 6000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.3} />
        <directionalLight position={[120, 300, 200]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-100} shadow-camera-right={100} shadow-camera-top={100} shadow-camera-bottom={-100} shadow-bias={-0.0004} />
        <mesh position={[0, -2, 0]} receiveShadow><boxGeometry args={[900, 4, 900]} /><meshStandardMaterial color="#e3e5e8" roughness={0.9} /></mesh>
        <Esp32Labelled />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
