import React from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { WPal } from "../wr/palettes";
import { NOZ, NOZ_X } from "../wr/WeedRobot";

/* Field v2: soil + rows of young cereal crop (grass-like blades) + dandelion-type broadleaf weeds with yellow flowers.
   Scale: robot is ~4.4 units wide (about 1.5 m), so 1 unit is about 34 cm. */
export const ROW = 30, ARC = Math.PI * 1.5, NR = 6, RX0 = -7.5, RSP = 3, ZE = 15;
export const PATH_LEN = NR * ROW + (NR - 1) * ARC;
export const FIELD = { soil: "#5C4430", soilRow: "#6E5338", crop: "#4F9A31", weed: "#86C43F", flower: "#FFD21F", dead: "#7A5226", sky: "#BFD8E6" };
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function pathAt(d: number) {
  const dd = Math.min(Math.max(d, 0), PATH_LEN - 1e-6);
  const r = Math.min(NR - 1, Math.floor(dd / (ROW + ARC))); const p = dd - r * (ROW + ARC); const xk = RX0 + RSP * r; const even = r % 2 === 0;
  if (p < ROW) return { x: xk, z: even ? -ZE + p : ZE - p, h: even ? 0 : Math.PI, row: r, turn: false };
  const th = (p - ROW) / 1.5; const cz = even ? ZE : -ZE;
  return { x: xk + 1.5 - 1.5 * Math.cos(th), z: cz + (even ? 1 : -1) * 1.5 * Math.sin(th), h: even ? th : Math.PI - th, row: r, turn: true };
}

export type Weed = { x: number; z: number; row: number; s: number; sc: number; rot: number; flower: boolean };
export function makeWeeds(seed: number, n = 150, nearStart = 0): Weed[] {
  const a: Weed[] = [];
  for (let i = 0; i < n; i++) {
    let x = -9 + 18 * rnd(i * 3 + seed * 101), z = -14.4 + 28.8 * rnd(i * 3 + 1 + seed * 101);
    if (i < nearStart) { x = RX0 + (rnd(i + 7) - 0.5) * 2.2; z = -9 + i * 2.2 + rnd(i) * 0.8; }
    x = Math.round((x + 9) / 0.5) * 0.5 - 9 + 0.25;                 // weeds grow between the crop rows
    const row = Math.min(NR - 1, Math.max(0, Math.round((x - RX0) / RSP))); const even = row % 2 === 0;
    a.push({ x, z, row, s: row * (ROW + ARC) + (even ? z + ZE : ZE - z), sc: 0.8 + 0.55 * rnd(i * 5 + 2 + seed), rot: rnd(i + 11 + seed) * 6.28, flower: rnd(i * 13 + seed) > 0.68 });
  }
  return a.sort((p, q) => p.s - q.s);
}

const toLocal = (P: { x: number; z: number; h: number }, wx: number, wz: number) => {
  const dx = wx - P.x, dz = wz - P.z, c = Math.cos(P.h), s = Math.sin(P.h);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
};

/** each nozzle owns the weeds nearest to it. It turns smoothly towards its next weed, fires one short jet when the
    weed is right under it, then swings smoothly on to the following weed. Pure function of the robot position. */
const sm = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
export function nozzleWork(weeds: Weed[], dist: number, boomY: number, on = true) {
  const P = pathAt(dist);
  const aim: [number, number][] = Array.from({ length: NOZ }, () => [0, 0]); const spray = new Array(NOZ).fill(0); const jetL = new Array(NOZ).fill(0.5); const tgt: number[] = new Array(NOZ).fill(-1);
  if (!on || P.turn) return { aim, spray, jetL, tgt };
  const tipY = boomY - 0.43, h = Math.max(0.2, tipY - 0.04);
  const own: { wi: number; lx: number; lz: number; s: number }[][] = Array.from({ length: NOZ }, () => []);
  weeds.forEach((w, wi) => {
    if (w.row !== P.row) return; const { lx, lz } = toLocal(P, w.x, w.z); if (Math.abs(lx) > 1.5 || lz < -3 || lz > 4) return;
    let ni = 0, bd = 9; NOZ_X.forEach((nx, k) => { const dd = Math.abs(nx - lx); if (dd < bd) { bd = dd; ni = k; } }); own[ni].push({ wi, lx, lz, s: w.s });
  });
  for (let i = 0; i < NOZ; i++) {
    const L = own[i].sort((a, b) => a.s - b.s); const k = L.findIndex((q) => q.lz + 0.1 > -0.3);
    const next = k >= 0 ? L[k] : null, prev = k > 0 ? L[k - 1] : k < 0 && L.length ? L[L.length - 1] : null;
    const rest = { lx: NOZ_X[i], lz: -0.1 };
    let px = rest.lx, pz = rest.lz;
    if (next) {
      const zc = next.lz + 0.1;
      const from = prev && dist - prev.s < 1.6 ? prev : rest;
      const b = from === rest ? sm((2.4 - zc) / 0.9) : sm((dist - (prev!.s + 0.35)) / 0.8);
      px = from.lx + (next.lx - from.lx) * b; pz = from.lz + (next.lz - from.lz) * b;
      spray[i] = Math.max(0, 1 - Math.abs(zc) / 0.25); tgt[i] = next.wi;
    } else if (prev) { const b = sm((dist - (prev.s + 0.35)) / 0.8); px = prev.lx + (rest.lx - prev.lx) * b; pz = prev.lz + (rest.lz - prev.lz) * b; }
    const dx = px - NOZ_X[i], dz = pz + 0.1, r = Math.hypot(dx, dz);
    aim[i] = r < 1e-4 ? [0, 0] : [Math.atan2(-dx, -dz), Math.atan2(r, h)];
    jetL[i] = Math.hypot(r, h) - 0.02;
  }
  return { aim, spray, jetL, tgt };
}

export function weedState(dist: number, w: Weed) {
  const d = dist - w.s;
  return { w1: Math.min(1, Math.max(0, (d - 0.4) / 1.6)), w2: Math.min(1, Math.max(0, (d - 2.2) / 2.4)), d };
}

/* ---------- geometry ---------- */
const blade = (h: number, w: number, lean: number, yaw: number, ox: number, oz: number) => {
  const g = new THREE.PlaneGeometry(w, h, 1, 4); g.translate(0, h / 2, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) * (1 - 0.85 * y)); p.setZ(i, lean * y * y * h); }
  g.computeVertexNormals(); g.rotateY(yaw); g.translate(ox, 0, oz); return g;
};
export const cropTuft = (seed: number) => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) gs.push(blade(0.18 + 0.16 * rnd(i + seed), 0.022, 0.25 + 0.35 * rnd(i * 3 + seed), (i / 6) * Math.PI * 2 + rnd(i + 9), (rnd(i + 2) - 0.5) * 0.04, (rnd(i + 4) - 0.5) * 0.04));
  return mergeGeometries(gs)!;
};
/** toothed dandelion leaf, lying almost flat, pointing out along +x */
const leaf = (len: number, wid: number) => {
  const s = new THREE.Shape(); s.moveTo(0, 0); const n = 6;
  for (let i = 1; i <= n; i++) { const x = (i / n) * len; const wv = wid * Math.sin((i / n) * Math.PI) * (i === n ? 0 : 1); s.lineTo(x - len / n * 0.55, wv * 0.55); s.lineTo(x, wv); }
  for (let i = n; i >= 1; i--) { const x = (i / n) * len; const wv = -wid * Math.sin((i / n) * Math.PI) * (i === n ? 0 : 1); s.lineTo(x, wv); s.lineTo(x - len / n * 0.55, wv * 0.55); }
  const g = new THREE.ShapeGeometry(s, 3); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / len; p.setY(i, p.getY(i) + 0.35 * len * x * x - 0.15 * len * x * x * x); } g.computeVertexNormals(); return g;
};
export const weedRosette = () => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) { const g = leaf(0.2 + 0.07 * rnd(i), 0.045); g.rotateZ(0.12 + 0.12 * rnd(i + 5)); g.rotateY((i / 9) * Math.PI * 2 + rnd(i) * 0.3); g.translate(0, 0.03, 0); gs.push(g); }
  const c = new THREE.SphereGeometry(0.025, 8, 6); c.translate(0, 0.02, 0); gs.push(c);
  return mergeGeometries(gs)!;
};
const stalkGeo = () => { const g = new THREE.CylinderGeometry(0.007, 0.008, 0.16, 6); g.translate(0, 0.08, 0); return g; };
const headGeo = () => {
  const gs: THREE.BufferGeometry[] = []; const c = new THREE.SphereGeometry(0.02, 10, 6); c.scale(1, 0.6, 1); gs.push(c);
  for (let i = 0; i < 18; i++) { const p = new THREE.BoxGeometry(0.032, 0.004, 0.008); p.translate(0.022, 0, 0); p.rotateZ(0.3); p.rotateY((i / 18) * Math.PI * 2); gs.push(p); }
  const g = mergeGeometries(gs)!; g.translate(0, 0.16, 0); return g;
};

export type FieldProps = {
  pal: WPal; seed: number; weeds: Weed[]; dist: number; t: number;
  mark?: (i: number) => number; markCol?: (i: number) => string; showPath?: number; wash?: number; boundary?: number;
};

export const Field: React.FC<FieldProps> = ({ pal, seed, weeds, dist, t, mark, markCol, showPath = 0, wash = 0, boundary = 0 }) => {
  const tuft = React.useMemo(() => cropTuft(seed), [seed]);
  const ros = React.useMemo(() => weedRosette(), []);
  const stalk = React.useMemo(() => stalkGeo(), []), head = React.useMemo(() => headGeo(), []);
  const box = React.useMemo(() => new THREE.RingGeometry(0.55, 0.6, 4, 1, Math.PI / 4), []);
  const dot = React.useMemo(() => new THREE.CircleGeometry(0.09, 10), []);
  const ridge = React.useMemo(() => new THREE.BoxGeometry(0.22, 0.05, 31), []);
  const crops = React.useMemo(() => { const a: { x: number; z: number; s: number; r: number }[] = []; let i = 0; for (let r = 0; r < 36; r++) for (let z = -15; z <= 15; z += 0.32) { a.push({ x: -8.75 + r * 0.5 + (rnd(i) - 0.5) * 0.06, z: z + (rnd(i + 3) - 0.5) * 0.12, s: 0.8 + 0.45 * rnd(i + 9), r: rnd(i + 1) * 6.28 }); i++; } return a; }, []);
  const fl = React.useMemo(() => weeds.map((w, i) => ({ w, i })).filter((q) => q.w.flower), [weeds]);
  const pts = React.useMemo(() => { const a: { x: number; z: number }[] = []; for (let d = 0; d < PATH_LEN; d += 0.55) { const p = pathAt(d); a.push({ x: p.x, z: p.z }); } return a; }, []);
  const cR = React.useRef<THREE.InstancedMesh>(null), wR = React.useRef<THREE.InstancedMesh>(null), sR = React.useRef<THREE.InstancedMesh>(null), hR = React.useRef<THREE.InstancedMesh>(null);
  const mR = React.useRef<THREE.InstancedMesh>(null), dR = React.useRef<THREE.InstancedMesh>(null), gR = React.useRef<THREE.InstancedMesh>(null);
  const col = React.useMemo(() => ({ wet: new THREE.Color("#2F6E66"), crop: new THREE.Color(FIELD.crop), weed: new THREE.Color(FIELD.weed), dead: new THREE.Color(FIELD.dead), flower: new THREE.Color(FIELD.flower), grey: new THREE.Color("#8a8070"), tmp: new THREE.Color() }), []);

  React.useLayoutEffect(() => {
    const o = new THREE.Object3D();
    if (gR.current) { for (let r = 0; r < 36; r++) { o.position.set(-8.75 + r * 0.5, 0.0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); gR.current.setMatrixAt(r, o.matrix); } gR.current.instanceMatrix.needsUpdate = true; }
    if (cR.current) {
      crops.forEach((c, i) => { o.position.set(c.x, 0.02, c.z); o.rotation.set(0, c.r, 0); o.scale.set(c.s, c.s * (0.9 + 0.3 * rnd(i + 4)), c.s); o.updateMatrix(); cR.current!.setMatrixAt(i, o.matrix); col.tmp.copy(col.crop).offsetHSL((rnd(i + 7) - 0.5) * 0.03, 0, (rnd(i + 5) - 0.5) * 0.1); cR.current!.setColorAt(i, col.tmp); });
      cR.current.instanceMatrix.needsUpdate = true; if (cR.current.instanceColor) cR.current.instanceColor.needsUpdate = true;
    }
  }, [crops, col]);

  React.useLayoutEffect(() => {
    const o = new THREE.Object3D();
    if (wR.current) {
      weeds.forEach((w, i) => {
        const { w1, w2 } = weedState(dist, w); const sway = Math.sin(t * 2.0 + i) * 0.03 * (1 - w1);
        const curl = 1 - 0.45 * w1 - 0.35 * w2; const sc = w.sc * curl;
        o.position.set(w.x, 0.02, w.z); o.rotation.set(sway, w.rot + w1 * 0.4, 0); o.scale.set(sc, Math.max(0.05, w.sc * (1 + 1.6 * w1 - 2.2 * w2)), sc); o.updateMatrix(); wR.current!.setMatrixAt(i, o.matrix);
        const dd = dist - w.s; const wet = dd > -0.12 && dd < 0.9 ? Math.min(1, (dd + 0.12) / 0.15) * (1 - Math.max(0, (dd - 0.5) / 0.4)) : 0; col.tmp.copy(col.weed).offsetHSL((rnd(i * 3) - 0.5) * 0.04, 0, (rnd(i * 7) - 0.5) * 0.08).lerp(col.wet, wet * 0.6).lerp(col.dead, Math.min(1, w1 * 1.4)); wR.current!.setColorAt(i, col.tmp);
      });
      wR.current.instanceMatrix.needsUpdate = true; if (wR.current.instanceColor) wR.current.instanceColor.needsUpdate = true;
    }
    if (sR.current && hR.current) {
      fl.forEach(({ w }, k) => {
        const { w1, w2 } = weedState(dist, w); const s = w.sc * (1 - 0.6 * w2);
        o.position.set(w.x + 0.03, 0.02, w.z); o.rotation.set(w1 * 1.3, w.rot, 0.1); o.scale.set(s, s * (1 - 0.3 * w1), s); o.updateMatrix(); sR.current!.setMatrixAt(k, o.matrix); hR.current!.setMatrixAt(k, o.matrix);
        col.tmp.copy(col.weed).lerp(col.dead, Math.min(1, w1 * 1.4)); sR.current!.setColorAt(k, col.tmp);
        col.tmp.copy(col.flower).lerp(col.grey, Math.min(1, w1 * 1.2)); hR.current!.setColorAt(k, col.tmp);
      });
      sR.current.instanceMatrix.needsUpdate = true; hR.current.instanceMatrix.needsUpdate = true;
      if (sR.current.instanceColor) sR.current.instanceColor.needsUpdate = true; if (hR.current.instanceColor) hR.current.instanceColor.needsUpdate = true;
    }
    if (mR.current) {
      weeds.forEach((w, i) => {
        const m = mark ? mark(i) : 0; const s = m * w.sc * (1 + 0.05 * Math.sin(t * 6 + i)) * (1 - Math.min(1, weedState(dist, w).w1 * 2));
        o.position.set(w.x, 0.12, w.z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(Math.max(0.0001, s)); o.updateMatrix(); mR.current!.setMatrixAt(i, o.matrix);
        col.tmp.set(markCol ? markCol(i) : pal.accent); mR.current!.setColorAt(i, col.tmp);
      });
      mR.current.instanceMatrix.needsUpdate = true; if (mR.current.instanceColor) mR.current.instanceColor.needsUpdate = true;
    }
    if (dR.current) {
      pts.forEach((p, i) => { const pop = Math.min(1, Math.max(0, (showPath - i * 0.55) / 2)); o.position.set(p.x, 0.5, p.z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.setScalar(Math.max(0.0001, pop)); o.updateMatrix(); dR.current!.setMatrixAt(i, o.matrix); });
      dR.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[200, 200]} /><meshStandardMaterial color={FIELD.soil} roughness={1} /></mesh>
      <instancedMesh ref={gR} args={[ridge, undefined, 36]} frustumCulled={false}><meshStandardMaterial color={FIELD.soilRow} roughness={1} /></instancedMesh>
      <instancedMesh ref={cR} args={[tuft, undefined, crops.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.75} side={THREE.DoubleSide} /></instancedMesh>
      <instancedMesh ref={wR} args={[ros, undefined, weeds.length]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.6} side={THREE.DoubleSide} /></instancedMesh>
      <instancedMesh ref={sR} args={[stalk, undefined, Math.max(1, fl.length)]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.6} /></instancedMesh>
      <instancedMesh ref={hR} args={[head, undefined, Math.max(1, fl.length)]} frustumCulled={false}><meshStandardMaterial color="#ffffff" roughness={0.5} emissive="#5a4400" emissiveIntensity={0.25} /></instancedMesh>
      <instancedMesh ref={mR} args={[box, undefined, weeds.length]} frustumCulled={false}><meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} side={THREE.DoubleSide} /></instancedMesh>
      <instancedMesh ref={dR} args={[dot, undefined, pts.length]} frustumCulled={false}><meshBasicMaterial color={pal.glow} transparent opacity={0.95} depthWrite={false} side={THREE.DoubleSide} /></instancedMesh>
      {boundary > 0.001 && (() => {
        const X = 9.6, Z = 17.6; const C: [number, number][] = [[-X, -Z], [X, -Z], [X, Z], [-X, Z], [-X, -Z]];
        return (
          <group position={[0, 0.65, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2 * X, 2 * Z]} /><meshBasicMaterial color={pal.accent} transparent opacity={0.1 * Math.min(1, boundary * 1.2)} depthWrite={false} /></mesh>
            {[0, 1, 2, 3].map((i) => {
              const f = Math.min(1, Math.max(0, boundary * 4 - i)); if (f <= 0) return null;
              const A = C[i], B = C[i + 1]; const len = Math.hypot(B[0] - A[0], B[1] - A[1]); const horiz = Math.abs(B[1] - A[1]) < 1e-6;
              const cx = A[0] + (B[0] - A[0]) * f / 2, cz = A[1] + (B[1] - A[1]) * f / 2;
              return <mesh key={i} position={[cx, 0, cz]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={horiz ? [len * f, 0.5] : [0.5, len * f]} /><meshBasicMaterial color={pal.accent} depthWrite={false} /></mesh>;
            })}
            {C.slice(0, 4).map(([x, z], i) => { const f = Math.min(1, Math.max(0, boundary * 4 - i + 0.1)); return f > 0 ? <group key={i} position={[x, 0, z]} scale={f}><mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.45, 14, 10]} /><meshBasicMaterial color="#FFFFFF" /></mesh><mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.07, 0.07, 0.7, 8]} /><meshBasicMaterial color="#FFFFFF" /></mesh></group> : null; })}
          </group>
        );
      })()}
      {wash > 0.01 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.7, 0]}><planeGeometry args={[19, 31]} /><meshBasicMaterial color="#59B8FF" transparent opacity={0.4 * wash} depthWrite={false} /></mesh>}
    </group>
  );
};
