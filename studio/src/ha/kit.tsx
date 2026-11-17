import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const T = 1.6;   // pcb thickness (mm)
export type BoxItem = { x: number; z: number; w: number; d: number; h: number; y?: number; c: string; rot?: number };
const COL = new THREE.Color();

/** many coloured boxes merged into one mesh. y = base height above pcb top. */
export const Boxes: React.FC<{ items: BoxItem[]; metal?: number; rough?: number; top?: number }> = ({ items, metal = 0.2, rough = 0.5 }) => {
  const geo = useMemo(() => {
    const gs = items.map((it) => {
      const g = new THREE.BoxGeometry(it.w, it.h, it.d);
      if (it.rot) g.rotateY(it.rot);
      g.translate(it.x, T + (it.y ?? 0) + it.h / 2, it.z);
      const n = g.getAttribute("position").count; const col = new Float32Array(n * 3); COL.set(it.c);
      for (let i = 0; i < n; i++) { col[i * 3] = COL.r; col[i * 3 + 1] = COL.g; col[i * 3 + 2] = COL.b; }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return g;
    });
    return mergeGeometries(gs, false)!;
  }, [items]);
  return <mesh geometry={geo}><meshStandardMaterial vertexColors metalness={metal} roughness={rough} /></mesh>;
};

type Ctx2 = CanvasRenderingContext2D;
/** a canvas drawn in millimetres (origin = board centre, x right, z down) */
export const useMmCanvas = (W: number, H: number, ppm: number, draw: (g: Ctx2, mm: (v: number) => number) => void, deps: any[] = []) =>
  useMemo(() => {
    const c = document.createElement("canvas"); c.width = Math.round(W * ppm); c.height = Math.round(H * ppm);
    const g = c.getContext("2d")!; g.translate(c.width / 2, c.height / 2); g.scale(ppm, ppm);
    draw(g, (v) => v);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, deps); // eslint-disable-line

/** PCB body: rounded outline (or custom pts) with holes; top face coloured by mask colour, silk overlay plane on top */
export const Pcb: React.FC<{ W: number; H: number; mask: string; silk?: THREE.Texture; backSilk?: THREE.Texture; pts?: [number, number][]; holes?: [number, number, number][]; r?: number }> = ({ W, H, mask, silk, backSilk, pts, holes = [], r = 1.2 }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    if (pts) pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
    else { const x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); }
    holes.forEach(([x, z, rr]) => { const h = new THREE.Path(); h.absarc(x, -z, rr, 0, Math.PI * 2, true); s.holes.push(h); });
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 16 }); g.rotateX(-Math.PI / 2); return g;
  }, [W, H, r, pts, holes]);
  return (
    <>
      <mesh geometry={geo}><meshStandardMaterial color={mask} roughness={0.42} metalness={0.05} /></mesh>
      {backSilk && <group position={[0, -0.02, 0]} rotation={[0, 0, Math.PI]}><mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, H]} /><meshStandardMaterial map={backSilk} transparent side={THREE.DoubleSide} roughness={0.45} metalness={0.03} polygonOffset polygonOffsetFactor={-2} /></mesh></group>}
      {silk && <mesh position={[0, T + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W, H]} /><meshStandardMaterial map={silk} transparent roughness={0.45} metalness={0.03} polygonOffset polygonOffsetFactor={-2} /></mesh>}
    </>
  );
};

/** shaded rounded/plain box component with its own material colour */
export const Part: React.FC<{ x: number; z: number; w: number; d: number; h: number; y?: number; c: string; metal?: number; rough?: number; rot?: number; map?: THREE.Texture | null; r?: number }> = ({ x, z, w, d, h, y = 0, c, metal = 0.2, rough = 0.5, rot = 0, map }) => (
  <mesh position={[x, T + y + h / 2, z]} rotation={[0, rot, 0]}>
    <boxGeometry args={[w, h, d]} />
    {map ? ([0, 1, 3, 4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color={c} metalness={metal} roughness={rough} />)) : null}
    {map ? <meshStandardMaterial attach="material-2" map={map} color="#ffffff" metalness={metal * 0.5} roughness={rough} /> : <meshStandardMaterial color={c} metalness={metal} roughness={rough} />}
  </mesh>
);

export const Cyl: React.FC<{ x: number; z: number; r: number; h: number; y?: number; c: string; metal?: number; rough?: number; seg?: number; rt?: number; topMap?: THREE.Texture | null }> = ({ x, z, r, h, y = 0, c, metal = 0.3, rough = 0.5, seg = 40, rt, topMap }) => (
  <mesh position={[x, T + y + h / 2, z]}>
    <cylinderGeometry args={[rt ?? r, r, h, seg]} />
    <meshStandardMaterial attach="material-0" color={c} metalness={metal} roughness={rough} />
    {topMap ? <meshStandardMaterial attach="material-1" map={topMap} color="#fff" metalness={metal} roughness={rough} /> : <meshStandardMaterial attach="material-1" color={c} metalness={metal} roughness={rough} />}
    <meshStandardMaterial attach="material-2" color={c} metalness={metal} roughness={rough} />
  </mesh>
);

/** a row of n square pins (gold), pitch 2.54 */
export const pinRow = (n: number, x0: number, z: number, axis: "x" | "z" = "x", pitch = 2.54, len = 6, base = 0, w = 0.64, c = "#D8B24A"): BoxItem[] =>
  Array.from({ length: n }, (_, i) => ({ x: axis === "x" ? x0 + i * pitch : x0, z: axis === "x" ? z : z + i * pitch, w, d: w, h: len, y: base, c }));
