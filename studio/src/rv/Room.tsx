import React from "react";
import * as THREE from "three";
import { Pal } from "./palettes";
import { Robot } from "./Robot";

export const ROOM = 6; // room spans -6..6 in x and z
export const RS = 0.34; // robot scale inside the room (robot radius = 1.7*RS = 0.58)
export const RR = 1.7 * RS;
type Rect = { x0: number; x1: number; z0: number; z1: number };
export const OBST: Record<string, Rect> = {
  sofa: { x0: -3.4, x1: 0.8, z0: -6, z1: -4.6 },
  shelf: { x0: -6, x1: -5.2, z0: 0.4, z1: 3.4 },
  table: { x0: 3.0, x1: 5.0, z0: -3.0, z1: -1.4 },
  plant: { x0: 4.8, x1: 5.8, z0: 4.8, z1: 5.8 },
  dock: { x0: -6, x1: -5.05, z0: -4.2, z1: -3.0 },
};

/* ---- cleaning path: snake rows, ends clipped by furniture ---- */
const ROW_Z0 = -3.6, ROW_DZ = 1.0, ROWS = 9;
function rowInterval(z: number): [number, number] {
  let a = -5.2, b = 5.2;
  for (const r of Object.values(OBST)) {
    const zr0 = r.z0 - RR, zr1 = r.z1 + RR;
    if (z > zr0 && z < zr1) {
      if (r.x1 < 0) a = Math.max(a, r.x1 + RR); else b = Math.min(b, r.x0 - RR);
    }
  }
  return [a, b];
}
export type PathPt = { x: number; z: number; h: number; d: number };
export const PATH: PathPt[] = (() => {
  const pts: { x: number; z: number }[] = [{ x: -4.6, z: -3.6 }];
  for (let k = 0; k < ROWS; k++) {
    const z = ROW_Z0 + k * ROW_DZ;
    const [a, b] = rowInterval(z);
    const dir = k % 2 === 0 ? 1 : -1;
    const from = dir > 0 ? a : b, to = dir > 0 ? b : a;
    pts.push({ x: from, z }, { x: to, z });
  }
  // densify
  const out: PathPt[] = []; let dist = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1]; const len = Math.hypot(q.x - p.x, q.z - p.z); const n = Math.max(1, Math.ceil(len / 0.1));
    const h = Math.atan2(q.x - p.x, q.z - p.z);
    for (let s = 0; s < n; s++) { out.push({ x: p.x + (q.x - p.x) * (s / n), z: p.z + (q.z - p.z) * (s / n), h, d: dist + len * (s / n) }); }
    dist += len;
  }
  const l = pts[pts.length - 1]; out.push({ x: l.x, z: l.z, h: out[out.length - 1].h, d: dist });
  return out;
})();
export const PATH_LEN = PATH[PATH.length - 1].d;
export function pathAt(u: number): PathPt {
  const d = Math.min(1, Math.max(0, u)) * PATH_LEN; let lo = 0, hi = PATH.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (PATH[m].d < d) lo = m + 1; else hi = m; }
  const b = PATH[lo], a = PATH[Math.max(0, lo - 1)]; const f = b.d === a.d ? 0 : (d - a.d) / (b.d - a.d);
  // smooth heading
  let dh = b.h - a.h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + dh * f, d };
}
const rnd = (i: number) => { const x = Math.sin(i * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); };

/* dirt: random crumbs; cleaned when the path passes within 0.6 */
type Dirt = { x: number; z: number; s: number; c: number; u: number };
export const DIRT: Dirt[] = (() => {
  const d: Dirt[] = [];
  let i = 0;
  while (d.length < 520 && i < 4000) {
    const x = (rnd(i) * 2 - 1) * 5.4, z = (rnd(i + 7000) * 2 - 1) * 5.4; i++;
    if (Object.values(OBST).some((r) => x > r.x0 - 0.1 && x < r.x1 + 0.1 && z > r.z0 - 0.1 && z < r.z1 + 0.1)) continue;
    let uu = 2;
    for (let k = 0; k < PATH.length; k++) { if (Math.hypot(PATH[k].x - x, PATH[k].z - z) < 0.62) { uu = PATH[k].d / PATH_LEN; break; } }
    d.push({ x, z, s: 0.03 + rnd(i + 3) * 0.045, c: Math.floor(rnd(i + 11) * 4), u: uu });
  }
  return d;
})();


export function castRay(ox: number, oz: number, ang: number, maxD = 11): number {
  const dx = Math.sin(ang), dz = Math.cos(ang); let best = maxD;
  const box = (x0: number, x1: number, z0: number, z1: number, inside = false) => {
    let tmin = -Infinity, tmax = Infinity;
    for (const [o, d, a, b] of [[ox, dx, x0, x1], [oz, dz, z0, z1]] as const) {
      if (Math.abs(d) < 1e-9) { if (o < a || o > b) return; } else { let t1 = (a - o) / d, t2 = (b - o) / d; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); }
    }
    if (tmax < Math.max(tmin, 0)) return;
    const t = inside ? tmax : tmin; if (t > 0 && t < best) best = t;
  };
  box(-ROOM, ROOM, -ROOM, ROOM, true);
  for (const r of Object.values(OBST)) box(r.x0, r.x1, r.z0, r.z1);
  return best;
}

export type RoomPos = { x: number; z: number; h: number };
export const MAPPTS: { x: number; z: number; d: number }[] = (() => {
  const a: { x: number; z: number; d: number }[] = [];
  for (let i = 0; i < PATH.length; i += 6) for (let r = 0; r < 24; r++) { const ang = (r / 24) * Math.PI * 2 + i * 0.37; const t = castRay(PATH[i].x, PATH[i].z, ang); if (t < 10.5) a.push({ x: PATH[i].x + Math.sin(ang) * t, z: PATH[i].z + Math.cos(ang) * t, d: PATH[i].d / PATH_LEN }); }
  return a;
})();
export const Room: React.FC<{ pal: Pal; u: number; sweep: number; showRays: boolean; mapReveal: number; showClean?: boolean; pos?: RoomPos; ringT?: number; trail?: boolean; robot: React.ReactNode }> = ({ pal, u, sweep, showRays, mapReveal, showClean = true, pos, ringT = -1, trail = false, robot }) => {
  const p = pos ?? pathAt(u);
  const showMap = mapReveal > 0;
  const dirtRef = React.useRef<THREE.InstancedMesh>(null);
  const cleanRef = React.useRef<THREE.InstancedMesh>(null);
  const mapRef = React.useRef<THREE.InstancedMesh>(null);
  const tmp = React.useMemo(() => new THREE.Object3D(), []);
  const col = React.useMemo(() => new THREE.Color(), []);
  const idx = Math.max(0, PATH.findIndex((q) => q.d / PATH_LEN >= u)) || 0;

  React.useLayoutEffect(() => {
    const m = dirtRef.current; if (!m) return;
    DIRT.forEach((d, i) => {
      const k = u <= d.u ? 1 : Math.max(0, 1 - (u - d.u) * 60);
      tmp.position.set(d.x, 0.03, d.z); tmp.rotation.set(0, i, 0); tmp.scale.setScalar(Math.max(0.0001, k * d.s * 1.0)); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
      m.setColorAt(i, col.set(pal.dirt[d.c]));
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [u, pal]);

  const cleanPts = React.useMemo(() => PATH.filter((_, i) => i % 3 === 0), []);
  React.useLayoutEffect(() => {
    const m = cleanRef.current; if (!m) return;
    cleanPts.forEach((q, i) => { const on = showClean && q.d / PATH_LEN <= u; tmp.position.set(q.x, 0.012, q.z); tmp.rotation.set(-Math.PI / 2, 0, 0); tmp.scale.setScalar(on ? 1 : 0.0001); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, [u, showClean]);

  const mapPts = MAPPTS;
  React.useLayoutEffect(() => {
    const m = mapRef.current; if (!m) return;
    mapPts.forEach((q, i) => { const on = showMap && Math.hypot(q.x + 3.9, q.z + 3.6) <= mapReveal * 16; tmp.position.set(q.x, 0.9, q.z); tmp.scale.setScalar(on ? 1 : 0.0001); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }, [mapReveal, showMap, mapPts]);

  /* live lidar rays */
  const rayGeo = React.useMemo(() => {
    if (!showRays) return null;
    const v: number[] = []; const N = 90;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2; const t = castRay(p.x, p.z, ang);
      const fade = ((sweep - ang) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); // 0 right behind the sweeping head
      if (fade > Math.PI * 1.35) continue;
      v.push(p.x, 0.62, p.z, p.x + Math.sin(ang) * t, 0.62, p.z + Math.cos(ang) * t);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3)); return g;
  }, [p.x, p.z, sweep, showRays]);
  const hitGeo = React.useMemo(() => {
    if (!showRays) return null;
    const v: number[] = []; const N = 90;
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2; const t = castRay(p.x, p.z, ang);
      const fade = ((sweep - ang) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); if (fade > Math.PI * 1.35) continue;
      v.push(p.x + Math.sin(ang) * t, 0.62, p.z + Math.cos(ang) * t);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3)); return g;
  }, [p.x, p.z, sweep, showRays]);

  const wall = (x: number, z: number, w: number, d: number) => (
    <mesh position={[x, 0.45, z]}><boxGeometry args={[w, 0.9, d]} /><meshStandardMaterial color={pal.wall} transparent opacity={0.55} roughness={0.8} /></mesh>
  );
  const std = (c: string, r = 0.8) => <meshStandardMaterial color={c} roughness={r} />;

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[ROOM * 2, ROOM * 2]} /><meshStandardMaterial color={pal.floor} roughness={0.7} /></mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, -5.5 + i]}><planeGeometry args={[ROOM * 2, 0.04]} /><meshBasicMaterial color={pal.floorLine} /></mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, 0.006, 1.0]}><planeGeometry args={[5.2, 3.4]} /><meshStandardMaterial color={pal.rug} roughness={1} /></mesh>
      {/* cleaned strips + dirt + map */}
      <instancedMesh ref={cleanRef} args={[undefined as any, undefined as any, cleanPts.length]}><planeGeometry args={[1.12, 0.36]} /><meshBasicMaterial color={pal.clean} /></instancedMesh>
      <instancedMesh ref={dirtRef} args={[undefined as any, undefined as any, DIRT.length]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={0.9} /></instancedMesh>
      <instancedMesh ref={mapRef} args={[undefined as any, undefined as any, mapPts.length]}><sphereGeometry args={[0.07, 8, 6]} /><meshBasicMaterial color={pal.hi} /></instancedMesh>
      {/* walls */}
      {wall(0, -ROOM - 0.15, ROOM * 2 + 0.6, 0.3)}{wall(0, ROOM + 0.15, ROOM * 2 + 0.6, 0.3)}{wall(-ROOM - 0.15, 0, 0.3, ROOM * 2)}{wall(ROOM + 0.15, 0, 0.3, ROOM * 2)}
      {/* sofa */}
      <group position={[(OBST.sofa.x0 + OBST.sofa.x1) / 2, 0, (OBST.sofa.z0 + OBST.sofa.z1) / 2]}>
        <mesh position={[0, 0.35, 0.25]}><boxGeometry args={[4.2, 0.7, 0.9]} />{std(pal.sofa)}</mesh>
        <mesh position={[0, 0.8, -0.45]}><boxGeometry args={[4.2, 1.0, 0.5]} />{std(pal.sofa)}</mesh>
        <mesh position={[-2.0, 0.55, 0]}><boxGeometry args={[0.35, 0.9, 1.4]} />{std(pal.sofa)}</mesh>
        <mesh position={[2.0, 0.55, 0]}><boxGeometry args={[0.35, 0.9, 1.4]} />{std(pal.sofa)}</mesh>
      </group>
      {/* shelf */}
      <mesh position={[-5.6, 1.1, 1.9]}><boxGeometry args={[0.8, 2.2, 3.0]} />{std(pal.shelf, 0.7)}</mesh>
      {[0.5, 1.1, 1.7].map((y, i) => <mesh key={i} position={[-5.18, y, 1.9]}><boxGeometry args={[0.04, 0.05, 2.8]} /><meshStandardMaterial color="#00000033" /></mesh>)}
      {/* table */}
      <group position={[4, 0, -2.2]}>
        <mesh position={[0, 0.85, 0]}><boxGeometry args={[2, 0.1, 1.6]} />{std(pal.shelf, 0.6)}</mesh>
        {[[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]].map(([x, z], i) => <mesh key={i} position={[x, 0.4, z]}><boxGeometry args={[0.1, 0.8, 0.1]} />{std(pal.shelf, 0.6)}</mesh>)}
      </group>
      {/* plant */}
      <group position={[5.3, 0, 5.3]}>
        <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.38, 0.28, 0.7, 20]} />{std(pal.pot)}</mesh>
        {[[0, 1.0, 0, 0.5], [0.2, 1.4, 0.1, 0.38], [-0.2, 1.3, -0.1, 0.4]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 16, 12]} />{std(pal.plant)}</mesh>)}
      </group>
      {/* dock */}
      <group position={[-5.55, 0, -3.6]}>
        <mesh position={[0, 0.12, 0]}><boxGeometry args={[1.0, 0.24, 1.1]} /><meshStandardMaterial color="#2a2d33" roughness={0.4} /></mesh>
        <mesh position={[-0.35, 0.55, 0]}><boxGeometry args={[0.3, 0.9, 1.0]} /><meshStandardMaterial color="#1b1d21" roughness={0.3} /></mesh>
        <mesh position={[-0.19, 0.62, 0]}><boxGeometry args={[0.02, 0.18, 0.5]} /><meshBasicMaterial color={pal.hi} /></mesh>
        {[-0.18, 0.18].map((z) => <mesh key={z} position={[0.4, 0.26, z]}><boxGeometry args={[0.04, 0.05, 0.22]} /><meshStandardMaterial color="#E3B243" metalness={1} roughness={0.2} /></mesh>)}
      </group>
      {/* lidar rays */}
      {rayGeo && <lineSegments geometry={rayGeo}><lineBasicMaterial color={pal.accent} transparent opacity={0.55} /></lineSegments>}
      {hitGeo && <points geometry={hitGeo}><pointsMaterial color={pal.hi} size={0.16} sizeAttenuation /></points>}
      {trail && (() => { const n = PATH.findIndex((q) => q.d / PATH_LEN >= u); const k = n < 0 ? PATH.length : n; const v: number[] = []; for (let i = 0; i + 4 < k; i += 4) v.push(PATH[i].x, 0.05, PATH[i].z, PATH[i + 4].x, 0.05, PATH[i + 4].z); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(v), 3)); return <lineSegments geometry={g}><lineBasicMaterial color={pal.accent} /></lineSegments>; })()}
      {ringT >= 0 && [0, 1, 2, 3].map((k) => { const ph = ((ringT * 0.6 + k / 4) % 1); return (
        <mesh key={k} position={[-4.9, 0.05, -3.6]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[ph * 9, ph * 9 + 0.09, 64, 1, -0.9, 1.8]} /><meshBasicMaterial color={pal.hi} transparent opacity={0.9 * (1 - ph)} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      ); })}
      {/* robot */}
      <mesh position={[p.x, 0.02, p.z]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.78, 32]} /><meshBasicMaterial color="#000000" transparent opacity={0.45} depthWrite={false} /></mesh>
      <group position={[p.x, 0, p.z]} rotation={[0, p.h, 0]}>{robot}</group>
    </group>
  );
};
