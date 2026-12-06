import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Cam, Env, H3 } from "./Hopper3";
import { woodTex } from "../feeder_auger/Auger";
import { Hose } from "./Tube3";

/* DESIGN V3, REALISM PASS. Same layout as Layout3 (mm, y up). Slab top y=-52, auger axis y=-33. */
const TOP = -52, YC = -33, T = 6, X0 = -265, X1 = 112, PW = 130;
const rngf = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
type V3 = [number, number, number];

const RB: React.FC<{ p: V3; s: V3; r?: number; c?: string; m?: number; rough?: number; op?: number }> = ({ p, s, r = 1, c = "#ddd", m = 0, rough = 0.5, op }) => {
  const g = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.max(0.05, Math.min(r, Math.min(...s) / 2 - 0.02))), [s[0], s[1], s[2], r]);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial color={c} metalness={m} roughness={rough} transparent={op !== undefined} opacity={op ?? 1} /></mesh>;
};
const Screw: React.FC<{ p: V3; rot?: V3; r?: number; c?: string }> = ({ p, rot = [0, 0, 0], r = 2, c = "#b9bec4" }) => (
  <group position={p} rotation={rot}>
    <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[r, r * 1.05, 1, 20]} /><meshStandardMaterial color={c} metalness={1} roughness={0.3} /></mesh>
    <mesh position={[0, 1.05, 0]}><boxGeometry args={[r * 1.5, 0.2, r * 0.3]} /><meshStandardMaterial color="#222" /></mesh>
    <mesh position={[0, 1.05, 0]}><boxGeometry args={[r * 0.3, 0.2, r * 1.5]} /><meshStandardMaterial color="#222" /></mesh>
  </group>
);
const ALU = "#a9b0b7";
const alu = { c: ALU, m: 1, rough: 0.32 } as const;
const abs = { c: "#2b2f33", rough: 0.55 } as const;
const aluM = { color: ALU, metalness: 1, roughness: 0.32 } as const;
const absM = { color: "#2b2f33", roughness: 0.55 } as const;

/* ---------- slab (birch plywood, bevelled, hole for the spout) ---------- */
export const Slab: React.FC = () => {
  const tex = useMemo(() => { const t = woodTex(); t.repeat.set(1 / 190, 1 / 190); return t; }, []);
  const geo = useMemo(() => {
    const L = X1 - X0, s = new THREE.Shape();
    s.moveTo(0, -PW / 2); s.lineTo(L, -PW / 2); s.lineTo(L, PW / 2); s.lineTo(0, PW / 2); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: T - 2, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 2, curveSegments: 40 });
    g.rotateX(-Math.PI / 2); g.translate(X0, TOP - T + 1, 0); return g;
  }, []);
  return (<group>
    <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial map={tex} color="#e3ae72" roughness={0.55} /></mesh>
    {[[-250, -50], [-250, 50], [95, -50], [95, 50]].map(([x, z], i) => (
      <group key={i} position={[x, TOP - T - 4, z]}><mesh castShadow><cylinderGeometry args={[7, 8.2, 8, 24]} /><meshStandardMaterial color="#17181a" roughness={0.95} /></mesh></group>))}
  </group>);
};

/* ---------- hopper: clear acrylic with thickness, aluminium band + brackets, smoked lid ---------- */
const frustum = (w0: number, d0: number, w1: number, d1: number, y0: number, h: number) => {
  const c = (w: number, d: number, y: number) => [[-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2]];
  const b = c(w0, d0, y0), t = c(w1, d1, y0 + h), pos: number[] = [], idx: number[] = [];
  [...b, ...t].forEach((v) => pos.push(...v));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(i, j, 4 + j, i, 4 + j, 4 + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const Glass: React.FC<{ g: THREE.BufferGeometry; gi: THREE.BufferGeometry }> = ({ g, gi }) => {
  const e = useMemo(() => new THREE.EdgesGeometry(g, 20), [g]);
  return (<group>
    <mesh geometry={g}><meshPhysicalMaterial color="#e2eef4" transparent opacity={0.16} roughness={0.02} envMapIntensity={2.4} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh geometry={gi}><meshPhysicalMaterial color="#cfe3ee" transparent opacity={0.10} roughness={0.02} envMapIntensity={1.5} side={THREE.BackSide} depthWrite={false} /></mesh>
    <lineSegments geometry={e}><lineBasicMaterial color="#79b3cf" transparent opacity={0.95} /></lineSegments>
  </group>);
};
const Seeds: React.FC = () => {
  const { W, D, FUN, OUT, FILL } = H3;
  const data = useMemo(() => {
    const r = rngf(21), mil: THREE.Matrix4[] = [], milC: THREE.Color[] = [], sun: THREE.Matrix4[] = [], sunC: THREE.Color[] = [];
    const place = (big: boolean) => {
      const y = 2 + r() * (FILL - 2), k = Math.min(1, y / FUN);
      const hw = OUT / 2 + (W / 2 - OUT / 2) * k - 2.6, hd = OUT / 2 + (D / 2 - OUT / 2) * k - 2.6;
      return new THREE.Vector3((r() * 2 - 1) * hw, y, (r() * 2 - 1) * hd);
    };
    const q = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
    const pal = ["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"], sp = ["#2a2a28", "#3b3a36", "#6b6a63", "#1f1f1e"];
    for (let i = 0; i < 17000; i++) { const s = 1.6 + r() * 0.45; mil.push(new THREE.Matrix4().compose(place(false), q(), new THREE.Vector3(s, s * 0.92, s))); milC.push(new THREE.Color(pal[Math.floor(r() * pal.length)])); }
    for (let i = 0; i < 1500; i++) { const s = 0.9 + r() * 0.25; sun.push(new THREE.Matrix4().compose(place(true), q(), new THREE.Vector3(3.6 * s, 1.5 * s, 1.1 * s))); sunC.push(new THREE.Color(sp[Math.floor(r() * sp.length)])); }
    return { mil, milC, sun, sunC };
  }, []);
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    data.mil.forEach((m, i) => { a.current!.setMatrixAt(i, m); a.current!.setColorAt(i, data.milC[i]); });
    data.sun.forEach((m, i) => { b.current!.setMatrixAt(i, m); b.current!.setColorAt(i, data.sunC[i]); });
    [a.current!, b.current!].forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }, [data]);
  return (<group>
    <instancedMesh ref={a} args={[undefined, undefined, 17000]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>
    <instancedMesh ref={b} args={[undefined, undefined, 1500]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.5} /></instancedMesh>
  </group>);
};
export const Hopper: React.FC<{ seeds: boolean }> = ({ seeds }) => {
  const { W, D, H, FUN, OUT, STUB } = H3;
  const fun = useMemo(() => frustum(OUT, OUT, W, D, 0, FUN), []), funI = useMemo(() => frustum(OUT - 4, OUT - 4, W - 6, D - 6, 0.5, FUN - 0.5), []);
  const box = useMemo(() => frustum(W, D, W, D, FUN, H - FUN), []), boxI = useMemo(() => frustum(W - 6, D - 6, W - 6, D - 6, FUN, H - FUN), []);
  const stub = useMemo(() => frustum(OUT, OUT, OUT, OUT, -STUB, STUB), []), stubI = useMemo(() => frustum(OUT - 4, OUT - 4, OUT - 4, OUT - 4, -STUB, STUB), []);
  return (<group>
    <Glass g={fun} gi={funI} /><Glass g={box} gi={boxI} /><Glass g={stub} gi={stubI} />
    {seeds && <Seeds />}
    {/* aluminium band at the funnel / box joint */}
    <RB p={[0, H3.FUN, -D / 2 - 1]} s={[W + 4, 8, 2.2]} r={0.8} {...alu} /><RB p={[0, H3.FUN, D / 2 + 1]} s={[W + 4, 8, 2.2]} r={0.8} {...alu} />
    <RB p={[-W / 2 - 1, H3.FUN, 0]} s={[2.2, 8, D + 4]} r={0.8} {...alu} /><RB p={[W / 2 + 1, H3.FUN, 0]} s={[2.2, 8, D + 4]} r={0.8} {...alu} />
    {/* aluminium top rim */}
    <RB p={[0, H - 3, -D / 2 - 1.5]} s={[W + 7, 7, 3]} r={1} {...alu} /><RB p={[0, H - 3, D / 2 + 1.5]} s={[W + 7, 7, 3]} r={1} {...alu} />
    <RB p={[-W / 2 - 1.5, H - 3, 0]} s={[3, 7, D]} r={1} {...alu} /><RB p={[W / 2 + 1.5, H - 3, 0]} s={[3, 7, D]} r={1} {...alu} />
    {/* smoked lid, metal knob */}
    <RB p={[0, H + 3, 0]} s={[W + 10, 5, D + 10]} r={2} c="#1d2227" rough={0.2} op={0.88} />
    <mesh position={[0, H + 9, 0]} castShadow><cylinderGeometry args={[2.5, 2.5, 8, 20]} /><meshStandardMaterial {...aluM} /></mesh>
    <mesh position={[0, H + 15, 0]} castShadow><cylinderGeometry args={[9, 8, 7, 32]} /><meshStandardMaterial color="#d7dbdf" metalness={1} roughness={0.25} /></mesh>
    {/* outlet flange, black ABS with 4 screws */}
    <RB p={[0, -STUB - 1.5, 0]} s={[OUT + 18, 3, OUT + 18]} r={1.2} {...abs} />
    {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b], i) => <Screw key={i} p={[a * 20, -STUB - 3, b * 20]} rot={[Math.PI, 0, 0]} r={1.8} />)}
  </group>);
};
export const Brackets: React.FC = () => (<group>
  {[-40, 40].map((x) => [-1, 1].map((s) => (<group key={x + "_" + s}>
    <RB p={[x, (TOP + 70) / 2, s * (H3.D / 2 + 3)]} s={[16, 70 - TOP, 3]} r={0.8} {...alu} />
    <RB p={[x, TOP + 1.5, s * (H3.D / 2 + 10)]} s={[16, 3, 17]} r={0.8} {...alu} />
    <Screw p={[x, TOP + 3, s * (H3.D / 2 + 12)]} r={2} />
    <Screw p={[x, 56, s * (H3.D / 2 + 4.5)]} rot={[s * Math.PI / 2, 0, 0]} r={2} />
    <Screw p={[x, 24, s * (H3.D / 2 + 4.5)]} rot={[s * Math.PI / 2, 0, 0]} r={2} />
  </group>)))}
</group>);

/* ---------- auger: steel wire spring on a 5 mm shaft, clear housing, end caps with screws, ABS spout ---------- */
const helixGeometry = (rIn: number, rOut: number, pitch: number, length: number, thick: number) => {
  const turns = length / pitch, steps = Math.round(turns * 96), pos: number[] = [], idx: number[] = [];
  const corner = (u: number, r: number, dz: number) => { const a = u * turns * Math.PI * 2; return [u * length + dz, r * Math.cos(a), r * Math.sin(a)]; };
  for (let i = 0; i <= steps; i++) { const u = i / steps; for (const [r, dz] of [[rIn, -thick / 2], [rIn, thick / 2], [rOut, thick / 2], [rOut, -thick / 2]] as const) pos.push(...corner(u, r, dz)); }
  for (let i = 0; i < steps; i++) { const a = i * 4, b = (i + 1) * 4; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; idx.push(a + k, b + k, b + k2, a + k, b + k2, a + k2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
export const Auger: React.FC<{ angle: number }> = ({ angle }) => {
  const R_OUT = 14, R_IN = 12, X_A = -12, X_B = 100, L = X_B - X_A, XM = (X_A + X_B) / 2;
  const spring = useMemo(() => helixGeometry(2.3, 10.5, 20, 105, 1.6), []);
  const NX = 88, NY = -66;   // outlet neck x, elbow y
  return (<group>
    <group position={[XM, YC, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh><cylinderGeometry args={[R_OUT, R_OUT, L, 64, 1, true]} /><meshPhysicalMaterial color="#e2eef4" transparent opacity={0.2} roughness={0.02} envMapIntensity={2.4} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh><cylinderGeometry args={[R_IN, R_IN, L, 64, 1, true]} /><meshPhysicalMaterial color="#cfe3ee" transparent opacity={0.12} roughness={0.02} side={THREE.BackSide} depthWrite={false} /></mesh>
    </group>
    {/* top adapter plate under the hopper flange */}
    <RB p={[0, YC + R_OUT + 1.5, 0]} s={[H3.OUT + 18, 3, H3.OUT + 18]} r={1.2} {...abs} />
    {/* end caps, both solid, each with a bearing boss that holds the shaft */}
    {[X_A - 3, X_B + 3].map((x, i) => (<group key={i}>
      <mesh position={[x, YC, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[R_OUT + 1.6, R_OUT + 1.6, 6, 48]} /><meshStandardMaterial {...absM} /></mesh>
      <mesh position={[x + (i ? 5 : -5), YC, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[5.5, 5.5, 5, 32]} /><meshStandardMaterial {...aluM} roughness={0.28} /></mesh>
      {[0, 1, 2, 3].map((k) => { const a = k * Math.PI / 2 + Math.PI / 4; return <Screw key={k} p={[x + (i ? 3 : -3), YC + Math.cos(a) * 12.4, Math.sin(a) * 12.4]} rot={[0, 0, i ? -Math.PI / 2 : Math.PI / 2]} r={1.5} />; })}
    </group>))}
    {/* rotating: shaft (ends sit in the two bearings) + dense flight */}
    <group position={[0, YC, 0]} rotation={[angle, 0, 0]}>
      <mesh position={[(-52 + 103) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[2.5, 2.5, 155, 32]} /><meshStandardMaterial {...aluM} roughness={0.22} /></mesh>
      <mesh geometry={spring} position={[-9, 0, 0]} castShadow><meshStandardMaterial color="#8fd4cc" metalness={0.9} roughness={0.3} side={THREE.DoubleSide} /></mesh>
    </group>
    {/* coupler: aluminium, slotted, two grub screws */}
    <group position={[-48, YC, 0]} rotation={[angle, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[7, 7, 26, 40]} /><meshStandardMaterial {...aluM} /></mesh>
      {[-4, -1.3, 1.4, 4.1].map((dx, i) => <mesh key={i} position={[dx + 3, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[7.08, 7.08, 0.7, 40]} /><meshStandardMaterial color="#6d7378" metalness={1} roughness={0.5} /></mesh>)}
      {[-8, 8].map((dx, i) => <mesh key={"g" + i} position={[dx, 7.3, 0]}><cylinderGeometry args={[2.2, 2.2, 1.2, 6]} /><meshStandardMaterial color="#2a2d30" metalness={0.6} roughness={0.5} /></mesh>)}
    </group>
    {/* front outlet head: extra black housing on the tube end. The rod end sits in a bearing inside it (above); seeds leave below it and go straight out the front nozzle. */}
    <RB p={[118, -37, 0]} s={[26, 30, 30]} r={5} {...abs} />
    {[[-1, 1], [1, 1]].map(([a, b], i) => <Screw key={i} p={[118 + a * 7, -22.2, b * 9 * (i ? 1 : -1)]} r={1.8} />)}
    <mesh position={[143, -42, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[8.5, 8.5, 28, 32]} /><meshStandardMaterial {...absM} /></mesh>
    {[137, 143, 149].map((x, i) => <mesh key={i} position={[x, -42, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[9.9, 9.3, 2.2, 32]} /><meshStandardMaterial {...absM} /></mesh>)}
  </group>);
};

/* ---------- electronics box: ABS enclosure, lid seam, screws, vents, USB-C, panel button, cable gland ---------- */
export const Box: React.FC<{ ledOn?: boolean; press?: number }> = ({ ledOn = false, press = 0 }) => {
  const X = -205, Y0 = TOP;
  return (<group>
    <RB p={[X, Y0 + 20.5, 0]} s={[100, 41, 75]} r={4} c="#3e444b" rough={0.55} />
    <RB p={[X, Y0 + 41.2, 0]} s={[100.8, 0.9, 75.8]} r={0.4} c="#0e0f10" rough={0.8} />
    <RB p={[X, Y0 + 44, 0]} s={[102, 5, 77]} r={2.4} c="#343a40" rough={0.45} />
    {[[-44, -31], [-44, 31], [44, -31], [44, 31]].map(([dx, dz], i) => (<group key={i}>
      <mesh position={[X + dx, Y0 + 46.45, dz]}><cylinderGeometry args={[4.3, 4.3, 0.2, 24]} /><meshStandardMaterial color="#9fa5ab" roughness={0.6} /></mesh>
      <Screw p={[X + dx, Y0 + 46.5, dz]} r={2.6} c="#aeb4ba" />
    </group>))}
    {/* mounting ears on the slab */}
    {[-1, 1].map((s) => (<group key={s}>
      <RB p={[X + s * 56, Y0 + 1.5, 0]} s={[12, 3, 26]} r={1} c="#3e444b" />
      <Screw p={[X + s * 57, Y0 + 3, 0]} r={2.2} />
    </group>))}
    {/* panel push button: chrome bezel + red cap */}
    <mesh position={[X + 22, Y0 + 47.5, -4]}><cylinderGeometry args={[10, 10, 3, 40]} /><meshStandardMaterial color="#d9dde1" metalness={1} roughness={0.2} /></mesh>
    <mesh position={[X + 22, Y0 + 49.8 - press * 2.2, -4]}><cylinderGeometry args={[7.4, 7.4, 3.5, 40]} /><meshStandardMaterial color="#c8342a" roughness={0.3} /></mesh>
    <mesh position={[X + 22, Y0 + 51.5 - press * 2.2, -4]} scale={[1, 0.28, 1]}><sphereGeometry args={[7.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c8342a" roughness={0.3} /></mesh>
    {/* LED in a bezel */}
    <mesh position={[X - 22, Y0 + 46.8, -4]}><cylinderGeometry args={[3.6, 3.6, 1.2, 24]} /><meshStandardMaterial color="#d9dde1" metalness={1} roughness={0.25} /></mesh>
    <mesh position={[X - 22, Y0 + 47.6, -4]}><cylinderGeometry args={[2.3, 2.3, 1.2, 24]} /><meshStandardMaterial color={ledOn ? "#39ff9a" : "#1d3a2b"} emissive="#39d98a" emissiveIntensity={ledOn ? 2.2 : 0.02} /></mesh>
    {/* USB-C (front, +z): stadium opening, metal shell, tongue */}
    <RB p={[X - 25, Y0 + 20, 37.4]} s={[11.4, 5.4, 1.6]} r={2.6} c="#9ea4aa" m={1} rough={0.3} />
    <RB p={[X - 25, Y0 + 20, 37.9]} s={[9.2, 3.3, 1.2]} r={1.6} c="#0b0c0d" rough={0.9} />
    <RB p={[X - 25, Y0 + 20, 37.2]} s={[6.4, 0.7, 1.4]} r={0.2} c="#26292c" rough={0.7} />
    {/* vent slots on the far end (-x) */}
    {[-15, -9, -3, 3, 9, 15].map((z, i) => <RB key={i} p={[X - 50.1, Y0 + 20.5, z]} s={[0.8, 22, 2]} r={0.3} c="#16181a" rough={0.9} />)}
    {/* cable gland (+x): body, hex nut, strain boot */}
    <mesh position={[X + 51.5, Y0 + 22, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[6.4, 6.4, 7, 28]} /><meshStandardMaterial {...absM} /></mesh>
    <mesh position={[X + 50.8, Y0 + 22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[8.2, 8.2, 2.6, 6]} /><meshStandardMaterial color="#1c1f22" roughness={0.6} /></mesh>
    <mesh position={[X + 57, Y0 + 22, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[4.2, 5.2, 6, 24]} /><meshStandardMaterial color="#1a1c1e" roughness={0.85} /></mesh>
  </group>);
};

/* ---------- NEMA17 17HS4401: chamfered body, laminations, aluminium flanges with holes, boss, shaft, bracket ---------- */
const chamfer = (w: number, c: number, holes: boolean) => {
  const h = w / 2, s = new THREE.Shape();
  s.moveTo(-h + c, -h); s.lineTo(h - c, -h); s.lineTo(h, -h + c); s.lineTo(h, h - c); s.lineTo(h - c, h); s.lineTo(-h + c, h); s.lineTo(-h, h - c); s.lineTo(-h, -h + c); s.closePath();
  if (holes) for (const [a, b] of [[-15.5, -15.5], [-15.5, 15.5], [15.5, -15.5], [15.5, 15.5]]) { const p = new THREE.Path(); p.absarc(a, b, 1.7, 0, Math.PI * 2, true); s.holes.push(p); }
  return s;
};
export const Motor: React.FC<{ angle?: number }> = ({ angle = 0 }) => {
  const plate = useMemo(() => { const g = new THREE.ExtrudeGeometry(chamfer(42.3, 3, true), { depth: 7, bevelEnabled: false }); g.rotateY(Math.PI / 2); return g; }, []);
  const body = useMemo(() => { const g = new THREE.ExtrudeGeometry(chamfer(42.3, 4.6, false), { depth: 26, bevelEnabled: false }); g.rotateY(Math.PI / 2); return g; }, []);
  const lam = useMemo(() => { const g = new THREE.ExtrudeGeometry(chamfer(42.3, 4.6, false), { depth: 0.8, bevelEnabled: false }); g.rotateY(Math.PI / 2); return g; }, []);
  return (<group position={[0, YC, 0]}>
    <mesh geometry={plate} position={[-76 - 7 + 0, 0, 0]} castShadow><meshStandardMaterial {...aluM} roughness={0.4} /></mesh>
    <mesh geometry={plate} position={[-116 + 0, 0, 0]} castShadow><meshStandardMaterial {...aluM} roughness={0.4} /></mesh>
    <mesh geometry={body} position={[-109, 0, 0]} castShadow><meshStandardMaterial color="#3a3f44" metalness={0.55} roughness={0.5} /></mesh>
    {Array.from({ length: 8 }, (_, i) => <mesh key={i} geometry={lam} position={[-108.2 + i * 3.2, 0, 0]}><meshStandardMaterial color="#1b1e21" metalness={0.4} roughness={0.7} /></mesh>)}
    <mesh position={[-75.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[11, 11, 2.6, 48]} /><meshStandardMaterial {...aluM} roughness={0.3} /></mesh>
    <group rotation={[angle, 0, 0]}><mesh position={[-64, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[2.5, 2.5, 24, 32]} /><meshStandardMaterial {...aluM} roughness={0.2} /></mesh><mesh position={[-64, 2.4, 0]}><boxGeometry args={[18, 0.5, 1.2]} /><meshStandardMaterial color="#222" /></mesh></group>
    {/* strain relief at the back, where the 4 wires leave */}
    <RB p={[-118.5, 0, 0]} s={[4, 7, 14]} r={1.2} c="#141618" rough={0.85} />
    {/* U-bracket: strap over the top + two legs + foot flanges with screws */}
    <RB p={[-96, 21.15 + 1.6, 0]} s={[16, 3.2, 48]} r={0.8} {...alu} />
    {[-1, 1].map((s) => (<group key={s}>
      <RB p={[-96, -9, s * 23.2]} s={[16, 49, 3]} r={0.8} {...alu} />
      <RB p={[-96, -19, s * 31]} s={[16, 3, 14]} r={0.8} {...alu} />
      <Screw p={[-96, -17.4, s * 32]} r={2} />
    </group>))}
  </group>);
};
export const Wires: React.FC = () => {
  const cols = ["#111111", "#2e9d4f", "#d33a30", "#2a6fdb"];
  const curves = useMemo(() => cols.map((_, i) => { const dz = (i - 1.5) * 3.1; return new THREE.CatmullRomCurve3([[-147, TOP + 22, 0], [-140, TOP + 14, dz], [-128, TOP + 11, dz * 1.3], [-120, YC - 1, dz]].map((p) => new THREE.Vector3(...p))); }), []);
  return (<group>{curves.map((c, i) => <mesh key={i} castShadow><tubeGeometry args={[c, 28, 1.25, 10, false]} /><meshStandardMaterial color={cols[i]} roughness={0.5} /></mesh>)}</group>);
};

/* ---------- hose + worm-gear clamp ---------- */
export const HOSE2 = new THREE.CatmullRomCurve3([[137, -42, 0], [160, -42, 0], [174, -54, 0], [180, -92, 0], [184, -142, 0], [192, -198, 0], [202, -254, 0]].map((p) => new THREE.Vector3(...p)));
export const Clamp: React.FC = () => (<group position={[146, -42, 0]} rotation={[0, 0, Math.PI / 2]}>
  <mesh castShadow><cylinderGeometry args={[12.8, 12.8, 6, 48]} /><meshStandardMaterial {...aluM} roughness={0.25} /></mesh>
  {Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 12.85, 0, Math.sin(a) * 12.85]} rotation={[0, -a, 0]}><boxGeometry args={[0.5, 0.9, 2.4]} /><meshStandardMaterial color="#5a6066" metalness={1} roughness={0.5} /></mesh>; })}
  <RB p={[14.5, 0, 0]} s={[8, 7, 9]} r={1.2} {...alu} rough={0.3} />
  <mesh position={[14.5, 4.0, 0]}><cylinderGeometry args={[2.6, 2.6, 2.2, 6]} /><meshStandardMaterial color="#2a2d30" metalness={0.7} roughness={0.4} /></mesh>
</group>);

const Scene: React.FC<{ seeds: boolean }> = ({ seeds }) => (<group>
  <Slab /><Hopper seeds={seeds} /><Brackets /><Auger angle={0.6} /><Motor /><Box /><Wires /><Hose curve={HOSE2} ro={11} ri={9.4} /><Clamp />
</group>);

const CAMS = [
  { p: [720, 300, 1150] as V3, l: [-30, -105, 0] as V3, fov: 36 },
  { p: [220, 150, 340] as V3, l: [0, 55, 0] as V3, fov: 38 },
  { p: [-10, 55, 250] as V3, l: [-100, -35, 0] as V3, fov: 34 },
  { p: [-110, 105, 300] as V3, l: [-200, -15, 0] as V3, fov: 36 },
  { p: [340, 20, 300] as V3, l: [130, -45, 0] as V3, fov: 34 },
  { p: [370, -90, 330] as V3, l: [170, -150, 0] as V3, fov: 36 },
  { p: [-30, 2000, 6] as V3, l: [-30, -52, 0] as V3, fov: 31 },
  { p: [-40, -45, 1700] as V3, l: [-40, -45, 0] as V3, fov: 26 },
  { p: [1700, -45, 0] as V3, l: [0, -45, 0] as V3, fov: 26 },
  { p: [-40, -45, -1700] as V3, l: [-40, -45, 0] as V3, fov: 26 },
];
export const Real3Still: React.FC = () => {
  const f = useCurrentFrame(); const c = CAMS[Math.min(f, CAMS.length - 1)];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: c.fov, near: 1, far: 8000, position: c.p }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 } as any}>
        <Cam p={c.p} l={c.l} fov={c.fov} /><Env /><ambientLight intensity={0.2} /><hemisphereLight args={["#ffffff", "#9aa3ad", 0.35]} />
        <directionalLight position={[400, 700, 450]} intensity={2.3} castShadow shadow-mapSize={[3072, 3072]} shadow-camera-left={-450} shadow-camera-right={450} shadow-camera-top={400} shadow-camera-bottom={-500} shadow-bias={-0.0003} />
        <directionalLight position={[-500, 200, 300]} intensity={0.6} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -340, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.2} /></mesh>
        <Scene seeds={f <= 1 || f >= 6} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
