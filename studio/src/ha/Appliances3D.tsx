import React, { useMemo } from "react";
import * as THREE from "three";
import { useMmCanvas } from "./kit";

function rng(seed: number) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ------------------------------------------------ wooden slab (top face y = TH) */
export const WOOD_T = 16;
export const WoodBoard: React.FC<{ w?: number; d?: number }> = ({ w = 440, d = 210 }) => {
  const tex = useMmCanvas(w, d, 5, (g) => {
    g.fillStyle = "#DDBB86"; g.fillRect(-w / 2, -d / 2, w, d);
    const r = rng(9);
    for (let i = 0; i < 260; i++) {
      const y0 = -d / 2 + r() * d; const amp = 1 + r() * 4; const ph = r() * 6; const fr = 0.006 + r() * 0.01;
      g.strokeStyle = `rgba(${150 + r() * 30},${100 + r() * 30},${50 + r() * 20},${0.12 + r() * 0.25})`; g.lineWidth = 0.2 + r() * 0.9;
      g.beginPath(); for (let x = -w / 2; x <= w / 2; x += 6) { const y = y0 + Math.sin(x * fr + ph) * amp; x === -w / 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    }
    for (let k = 0; k < 3; k++) { const cx = (r() - 0.5) * w * 0.8, cy = (r() - 0.5) * d * 0.7; for (let j = 1; j < 7; j++) { g.strokeStyle = `rgba(120,80,40,${0.35 - j * 0.04})`; g.lineWidth = 0.4; g.beginPath(); g.ellipse(cx, cy, 5 + j * 4, 2.5 + j * 1.6, 0, 0, 7); g.stroke(); } g.fillStyle = "rgba(95,60,30,0.7)"; g.beginPath(); g.ellipse(cx, cy, 4, 2, 0, 0, 7); g.fill(); }
  }, [w, d]);
  return (
    <mesh position={[0, -WOOD_T / 2, 0]}>
      <boxGeometry args={[w, WOOD_T, d]} />
      <meshStandardMaterial attach="material-0" color="#C79F69" roughness={0.7} />
      <meshStandardMaterial attach="material-1" color="#C79F69" roughness={0.7} />
      <meshStandardMaterial attach="material-2" map={tex} roughness={0.62} />
      <meshStandardMaterial attach="material-3" color="#B58B55" roughness={0.8} />
      <meshStandardMaterial attach="material-4" color="#C79F69" roughness={0.7} />
      <meshStandardMaterial attach="material-5" color="#C79F69" roughness={0.7} />
    </mesh>
  );
};

/* ------------------------------------------------ white ceramic round lamp holder (top at y = 34) */
export const HOLDER_H = 34;
export const Holder: React.FC = () => {
  const geo = useMemo(() => {
    const p = [[0, 0], [41, 0], [42.5, 1.2], [42.5, 4], [40, 6.5], [30, 8], [25, 12], [23.5, 20], [23.5, 30], [22.5, 33], [19, 34], [15.5, 34], [15.5, 33.2], [0, 33.2]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(p, 64);
  }, []);
  return (
    <group>
      <mesh geometry={geo}><meshStandardMaterial color="#F5F3EC" roughness={0.18} metalness={0.02} /></mesh>
      {[-1, 1].map((s) => <group key={s} position={[s * 33, 6.5, 0]}><mesh><cylinderGeometry args={[3.4, 3.4, 1.6, 20]} /><meshStandardMaterial color="#B9BDC4" metalness={0.85} roughness={0.3} /></mesh><mesh position={[0, 0.85, 0]}><boxGeometry args={[4.8, 0.5, 0.8]} /><meshStandardMaterial color="#4a4d52" metalness={0.5} roughness={0.5} /></mesh></group>)}
      {/* socket interior dark */}
      <mesh position={[0, 33.3, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[15.4, 40]} /><meshStandardMaterial color="#1a1612" roughness={0.9} /></mesh>
    </group>
  );
};

let _glow: THREE.Texture | null = null;
const glowTex = () => { if (_glow) return _glow; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,0.65)"); gr.addColorStop(0.45, "rgba(255,255,255,0.2)"); gr.addColorStop(0.75, "rgba(255,255,255,0.05)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); _glow = new THREE.CanvasTexture(c); return _glow; };

/* ------------------------------------------------ E27 bulb (A60), base bottom at y = 0, tip at y = 74 */
export const Bulb: React.FC<{ color?: string; tint?: number; on?: number; lum?: number }> = ({ color = "#ffffff", tint = 0.07, on = 0, lum = 1 }) => {
  const glass = useMemo(() => { const c = new THREE.SplineCurve([[13.3, 18], [14, 24], [17, 32], [24, 43], [29, 55], [30.2, 66], [27.5, 77], [19.5, 86], [9, 91], [0, 92]].map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.LatheGeometry(c.getPoints(60), 72); }, []);
  const base = useMemo(() => {
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(9, 0), new THREE.Vector2(10.5, 1.5)];
    for (let i = 0; i <= 12; i++) { const y = 3 + i * 1.2; pts.push(new THREE.Vector2(13.5, y), new THREE.Vector2(12.2, y + 0.6)); }
    pts.push(new THREE.Vector2(13.5, 18.2), new THREE.Vector2(0, 18.2));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  const fil = useMemo(() => {
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 24; i++) pts.push(new THREE.Vector3(Math.sin(i * 0.9) * 0.9 + (i / 24 - 0.5) * 17, 56 + Math.cos(i * 0.9) * 0.9, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.35, 6);
  }, []);
  const hot = new THREE.Color("#FFB04A");
  const tintCol = new THREE.Color(color);
  return (
    <group>
      <mesh geometry={base}><meshStandardMaterial color="#B7BAC0" metalness={0.9} roughness={0.32} /></mesh>
      <mesh position={[0, 2, 0]}><cylinderGeometry args={[4.5, 4.5, 1.2, 24]} /><meshStandardMaterial color="#222" roughness={0.5} /></mesh>
      <mesh position={[0, 18.3, 0]}><cylinderGeometry args={[13.6, 13.6, 2.4, 40]} /><meshStandardMaterial color="#181818" roughness={0.6} /></mesh>
      <mesh geometry={glass}><meshPhysicalMaterial color={tintCol} transparent opacity={tint + on * 0.1} roughness={0.02} metalness={0.0} clearcoat={1} clearcoatRoughness={0.03} reflectivity={0.9} side={THREE.DoubleSide} emissive={tintCol} emissiveIntensity={on * 0.25} depthWrite={false} /></mesh>
      <mesh position={[0, 31, 0]}><cylinderGeometry args={[2.6, 3.4, 26, 16]} /><meshStandardMaterial color="#cfd6d8" transparent opacity={0.55} roughness={0.15} /></mesh>
      {[-8.5, 8.5].map((x) => <mesh key={x} position={[x * 0.55, 46, 0]} rotation={[0, 0, x * 0.012]}><cylinderGeometry args={[0.22, 0.22, 20, 6]} /><meshStandardMaterial color="#8a8d92" metalness={0.8} roughness={0.35} /></mesh>)}
      <mesh geometry={fil}><meshStandardMaterial color="#c98b3a" emissive={hot} emissiveIntensity={0.25 + on * 6.0} roughness={0.4} /></mesh>
      {on > 0.01 && <>
        <pointLight position={[0, 58, 0]} color={color === "#ffffff" ? "#FFD9A0" : color} intensity={on * 4500 * lum} distance={420} decay={1.6} />
        <sprite position={[0, 58, 0]} scale={[170, 170, 1]}><spriteMaterial map={glowTex()} color={color === "#ffffff" ? "#FFD79A" : color} transparent opacity={0.5 * on * Math.min(1, lum * 2.2)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
        <sprite position={[0, 58, 0]} scale={[48, 48, 1]}><spriteMaterial map={glowTex()} color="#FFF3D6" transparent opacity={0.7 * on * Math.min(1, lum * 2.2)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      </>}
    </group>
  );
};

/* a bulb screwed into its holder, standing on y = 0 */
export const BulbOnHolder: React.FC<{ color?: string; tint?: number; on?: number; lum?: number }> = (p) => (
  <group><Holder /><group position={[0, HOLDER_H - 12, 0]}><Bulb {...p} /></group></group>
);

/* ------------------------------------------------ 120 mm black fan (axis = y, 25 mm thick, bottom at y = 0) */
export const Fan: React.FC<{ angle?: number; cable?: boolean }> = ({ angle = 0, cable: showCable = true }) => {
  const frame = useMemo(() => {
    const s = new THREE.Shape(); const h = 60, r = 8;
    s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h);
    const hole = new THREE.Path(); hole.absarc(0, 0, 55.5, 0, Math.PI * 2, true); s.holes.push(hole);
    [[-52.5, -52.5], [52.5, -52.5], [-52.5, 52.5], [52.5, 52.5]].forEach(([x, y]) => { const c = new THREE.Path(); c.absarc(x, y, 2.6, 0, Math.PI * 2, true); s.holes.push(c); });
    const g = new THREE.ExtrudeGeometry(s, { depth: 25, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 3, curveSegments: 48 }); g.rotateX(-Math.PI / 2); return g;
  }, []);
  // one curved, swept blade (scimitar shape, twisted pitch)
  const blade = useMemo(() => {
    const NU = 18, NV = 8; const pos: number[] = []; const idx: number[] = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU; const r = 20 + u * 34.5; const chord = 9 + 13 * Math.sin(Math.PI * (0.12 + 0.8 * u)); const pitch = 0.95 - 0.5 * u; const sweep = 0.55 * u * u * 20;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV - 0.5; const camber = 1.6 * (1 - (2 * v) ** 2);
        const t = v * chord + sweep; const yy = Math.sin(pitch) * v * chord + camber;
        pos.push(r, yy, Math.cos(pitch) * t);
      }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, []);
  const label = useMmCanvas(30, 30, 30, (g) => { const gr = g.createRadialGradient(0, 0, 1, 0, 0, 15); gr.addColorStop(0, "#C9CBD1"); gr.addColorStop(1, "#8D9098"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 14.5, 0, 7); g.fill(); g.fillStyle = "#222"; g.font = "700 2.6px sans-serif"; g.textAlign = "center"; g.fillText("DC 12V  0.18A", 0, -1.5); g.font = "600 2.1px sans-serif"; g.fillText("120 x 120 x 25 mm", 0, 2); g.fillText("3-PIN", 0, 5); }, []);
  const cable = useMemo(() => ["#C8221F", "#111111", "#E8C21A"].map((c, i) => ({ c, g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(62, 8 + i * 0.1, -2 + i * 2.1), new THREE.Vector3(80, 6, -2 + i * 2.1 + 3), new THREE.Vector3(105, 1.6, 6 + i * 2.3), new THREE.Vector3(140, 1.6, 14 + i * 2.3)]), 24, 0.9, 8) })), []);
  const blades = useMemo(() => Array.from({ length: 9 }, (_, i) => i), []);
  return (
    <group>
      <mesh geometry={frame}><meshPhysicalMaterial color="#25262A" roughness={0.38} metalness={0.1} clearcoat={0.4} clearcoatRoughness={0.4} /></mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 3, 0]} rotation={[0, k * Math.PI / 2 + Math.PI / 4, 0]}><boxGeometry args={[112, 4, 4.4]} /><meshStandardMaterial color="#1F2023" roughness={0.55} /></mesh>)}
      <mesh position={[0, 25, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[55.5, 57.5, 64]} /><meshStandardMaterial color="#303136" roughness={0.4} /></mesh>
      {showCable && cable.map((o, i) => <mesh key={i} geometry={o.g}><meshStandardMaterial color={o.c} roughness={0.6} /></mesh>)}
      <group position={[0, 12.5, 0]} rotation={[0, angle, 0]}>
        <mesh><cylinderGeometry args={[19, 20.5, 22, 64]} /><meshPhysicalMaterial color="#2E2F34" roughness={0.3} metalness={0.25} clearcoat={0.6} /></mesh>
        <mesh position={[0, 11.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[14.5, 48]} /><meshStandardMaterial map={label} roughness={0.35} metalness={0.5} /></mesh>
        {blades.map((i) => (
          <group key={i} rotation={[0, (i / 9) * Math.PI * 2, 0]}>
            <mesh geometry={blade}><meshPhysicalMaterial color="#33343A" roughness={0.3} metalness={0.15} clearcoat={0.7} clearcoatRoughness={0.25} side={THREE.DoubleSide} /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
