import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ===== units: millimetres. slab top is y = 0. shaft axis = x. field B = N (z = -) -> S (z = +) ===== */
export const SLAB = { x0: -125, x1: 330, d: 300, t: 16 };
export const SLAB_W = SLAB.x1 - SLAB.x0, SLAB_CX = (SLAB.x0 + SLAB.x1) / 2;
export const YS = 46;                 // shaft height above the slab
export const CU = "#C46F2E";                 // copper
export const cm = (c: string, m = 0, r = 0.5) => <meshStandardMaterial color={c} metalness={m} roughness={r} />;

export const Cam: React.FC<{ p: [number, number, number]; l: [number, number, number]; fov?: number; up?: [number, number, number] }> = ({ p, l, fov, up }) => {
  const { camera } = useThree(); camera.position.set(...p); if (up) camera.up.set(...up); camera.lookAt(...l); if (fov) (camera as THREE.PerspectiveCamera).fov = fov; camera.updateProjectionMatrix(); return null;
};
export const Env: React.FC<{ intensity?: number }> = ({ intensity = 0.8 }) => {
  const { gl, scene } = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; (scene as any).environmentIntensity = intensity; }, [gl, scene, intensity]);
  return null;
};

const rng = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

/* ---------- wooden slab ---------- */
export const Slab: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 2300; c.height = 1500; const g = c.getContext("2d")!;
    const ppm = 5; g.translate(c.width / 2, c.height / 2); g.scale(ppm, ppm);
    const w = SLAB_W, d = SLAB.d;
    g.fillStyle = "#D9B27A"; g.fillRect(-w / 2, -d / 2, w, d);
    const r = rng(9);
    for (let i = 0; i < 300; i++) {
      const y0 = -d / 2 + r() * d, amp = 1 + r() * 4, ph = r() * 6, fr = 0.006 + r() * 0.01;
      g.strokeStyle = `rgba(${140 + r() * 30},${92 + r() * 30},${44 + r() * 20},${0.12 + r() * 0.28})`; g.lineWidth = 0.2 + r() * 0.9;
      g.beginPath(); for (let x = -w / 2; x <= w / 2; x += 6) { const y = y0 + Math.sin(x * fr + ph) * amp; x === -w / 2 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    }
    for (let k = 0; k < 3; k++) { const cx = (r() - 0.5) * w * 0.8, cy = (r() - 0.5) * d * 0.7; for (let j = 1; j < 7; j++) { g.strokeStyle = `rgba(110,70,34,${0.35 - j * 0.04})`; g.lineWidth = 0.4; g.beginPath(); g.ellipse(cx, cy, 5 + j * 4, 2.5 + j * 1.6, 0, 0, 7); g.stroke(); } g.fillStyle = "rgba(90,56,26,0.7)"; g.beginPath(); g.ellipse(cx, cy, 4, 2, 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
  const edge = <meshStandardMaterial color="#B98C54" roughness={0.75} />;
  return (
    <group>
      <mesh position={[SLAB_CX, -SLAB.t / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[SLAB_W, SLAB.t, SLAB.d]} />
        {[0, 1].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#B98C54" roughness={0.75} />)}
        <meshStandardMaterial attach="material-2" map={tex} roughness={0.55} />
        <meshStandardMaterial attach="material-3" color="#A67B46" roughness={0.85} />
        {[4, 5].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#B98C54" roughness={0.75} />)}
      </mesh>
      {edge && null}
    </group>
  );
};

/* ---------- little helpers ---------- */
export const Box: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; m?: number; r?: number; rot?: [number, number, number]; cast?: boolean }> = ({ p, s, c, m = 0, r = 0.5, rot, cast = true }) => (
  <mesh position={p} rotation={rot} castShadow={cast} receiveShadow><boxGeometry args={s} />{cm(c, m, r)}</mesh>
);
export const Cylx: React.FC<{ p: [number, number, number]; r: number; l: number; c: string; m?: number; rough?: number; seg?: number; axis?: "x" | "y" | "z" }> = ({ p, r, l, c, m = 0.2, rough = 0.5, seg = 48, axis = "x" }) => (
  <mesh position={p} rotation={axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[r, r, l, seg]} />{cm(c, m, rough)}</mesh>
);
export const Tube: React.FC<{ pts: [number, number, number][]; r: number; c: string; m?: number; rough?: number; closed?: boolean; seg?: number; clampY?: number }> = ({ pts, r, c, m = 0.1, rough = 0.45, closed = false, seg = 120, clampY }) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), closed, "catmullrom", 0.3);
    if (clampY !== undefined) { const g = new THREE.TubeGeometry(curve, seg, r, 10, closed); const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) if (p.getY(i) < clampY) p.setY(i, clampY); return g; }
    return new THREE.TubeGeometry(curve, seg, r, 10, closed);
  }, [pts, r, closed, seg, clampY]);
  return <mesh geometry={geo} castShadow receiveShadow>{cm(c, m, rough)}</mesh>;
};

/* ---------- rounded rectangle path in (x,z) with a y offset ---------- */
export function rectPts(hx: number, hz: number, rc: number, y: number, n = 7): [number, number, number][] {
  const out: [number, number, number][] = [];
  const cs: [number, number][] = [[hx - rc, hz - rc], [-hx + rc, hz - rc], [-hx + rc, -hz + rc], [hx - rc, -hz + rc]];
  cs.forEach(([cx, cz], k) => { for (let i = 0; i <= n; i++) { const a = (k * Math.PI) / 2 + (i / n) * (Math.PI / 2); out.push([cx + Math.cos(a) * rc, y, cz + Math.sin(a) * rc]); } });
  return out;
}

/* =================================================================== LAYOUT (everything in ONE row along x) */
export const BR_L = -88, BR_R = 108;        // bearing posts
export const COM_X = 84;                     // split ring centre
export const MAG_L = 132;                    // magnet length (x)
export const SW = { x: 170, z: 0 };
export const BAT = { x: 252, z: 0 };
export const HX = 17, HZ = 27;                      // coil half length (x) and radius (z)
export const coilX = (n: number): number[] => (n === 1 ? [0] : n === 2 ? [-23, 23] : [-46, 0, 46]);

/* =================================================================== ARMATURE (everything that spins) */
const Collar: React.FC<{ x: number }> = ({ x }) => (
  <group position={[x, 0, 0]}>
    <Cylx p={[0, 0, 0]} r={5.2} l={5} c="#1B1D20" m={0.6} rough={0.4} seg={32} />
    <Cylx p={[0, 5.4, 0]} r={1.2} l={1.6} c="#C9CED3" m={0.95} rough={0.25} axis="y" />
  </group>
);
const partialLoop = (pts: [number, number, number][], f: number): [number, number, number][] => {
  const n = Math.max(3, Math.floor(f * pts.length)); const out = pts.slice(0, n);
  return out;
};
const PRED = new THREE.Color("#E0392B"), PBLU = new THREE.Color("#2F6BE0");
export const CoilUnit: React.FC<{ x: number; phi: number; com: number; turns?: number; pole?: number; leads?: boolean; sc?: number }> = ({ x, phi, com, turns = 14, pole = 0, leads = true, sc = 1 }) => {
  const arr = useMemo(() => { const o: [number, number][] = []; for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 7; i++) o.push([(i - 3) * 1.7, layer * 1.9]); return o; }, []);
  const turnPts = useMemo(() => arr.map(([, zo]) => rectPts(HX - 0.2, HZ - 3.6 + zo, 3.6, 0, 6)), [arr]);
  const leadA = useMemo<[number, number, number][]>(() => [[HX - 1, 0.4, (HZ - 2.5) * sc], [HX + 4, 0.3, 14 * sc], [HX + 12, 0.2, 7.8], [com, 0.1, 6.8]], [com, sc]);
  const leadB = useMemo<[number, number, number][]>(() => [[HX - 1, -0.4, -(HZ - 2.5) * sc], [HX + 4, -0.3, -14 * sc], [HX + 12, -0.2, -7.8], [com, -0.1, -6.8]], [com, sc]);
  const cA = PRED.clone().lerp(PBLU, (1 - pole) / 2), cB = PBLU.clone().lerp(PRED, (1 - pole) / 2);
  return (
    <group position={[x, 0, 0]} rotation={[-phi, 0, 0]}>
      <group scale={[1, 1, sc]}>
      <Box p={[0, 0, 0]} s={[2 * HX - 4, 7.2, 2 * HZ - 9]} c="#808790" m={0.88} r={0.34} />
      {[-3, -1.5, 0, 1.5, 3].map((y) => <Box key={y} p={[0, y, 0]} s={[2 * HX - 3.8, 0.18, 2 * HZ - 8.6]} c="#3E444A" m={0.8} r={0.5} cast={false} />)}
      {[-1, 1].map((k) => <Box key={k} p={[k * (HX - 1.2), 0, 0]} s={[2.0, 12, 2 * HZ - 2]} c="#F1ECDD" m={0.1} r={0.35} />)}
      {arr.map(([y], i) => { const f = Math.max(0, Math.min(1, turns - i)); if (f < 0.02) return null;
        if (f >= 0.999) return <group key={i} position={[0, y, 0]}><Tube pts={turnPts[i]} r={0.95} c={CU} m={0.9} rough={0.22} closed seg={90} /></group>;
        const pp = partialLoop(turnPts[i], f); if (pp.length < 3) return null;
        return <group key={i} position={[0, y, 0]}><Tube pts={pp} r={0.95} c={CU} m={0.9} rough={0.22} seg={60} /></group>; })}
      {Math.abs(pole) > 0.03 && <>
        <Box p={[0, pole > 0 ? -6.6 : 6.6, 0]} s={[2 * HX - 8, 1.1, 2 * HZ - 14]} c={"#" + cA.getHexString()} m={0} r={0.4} />
        <Box p={[0, pole > 0 ? 6.6 : -6.6, 0]} s={[2 * HX - 8, 1.1, 2 * HZ - 14]} c={"#" + cB.getHexString()} m={0} r={0.4} />
      </>}
      </group>
      {leads && <><Tube pts={leadA} r={0.8} c={CU} m={0.9} rough={0.25} seg={60} /><Tube pts={leadB} r={0.8} c={CU} m={0.9} rough={0.25} seg={60} /></>}
    </group>
  );
};

export type CommMode = "split" | "slip" | "none";
export const Commutator: React.FC<{ n: number; mode: CommMode }> = ({ n, mode }) => {
  const R = 7.6, RI = 5.4, LEN = 20;
  const seg = (centre: number, span: number, len: number, x0: number) => {
    const sh = new THREE.Shape(); const a0 = centre - span / 2, a1 = centre + span / 2; const pt = (rad: number, a: number): [number, number] => [-Math.cos(a) * rad, Math.sin(a) * rad];
    const N = Math.max(24, Math.round(span * 28)); sh.moveTo(...pt(R, a0)); for (let i = 1; i <= N; i++) sh.lineTo(...pt(R, a0 + ((a1 - a0) * i) / N)); for (let i = N; i >= 0; i--) sh.lineTo(...pt(RI, a0 + ((a1 - a0) * i) / N)); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.25, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -len / 2); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0); return g;
  };
  const geos = useMemo(() => {
    if (mode === "split") { const GAP = 0.3; return Array.from({ length: 2 * n }, (_, k) => seg((k * Math.PI) / n, Math.PI / n - GAP, LEN, 0)); }
    return [] as THREE.BufferGeometry[];
  }, [n, mode]);
  const ringG = useMemo(() => (false ? [-5.5, 5.5].map((x) => { const g = new THREE.CylinderGeometry(R, R, 8, 48, 1, false); g.rotateZ(Math.PI / 2); g.translate(x, 0, 0); return g; }) : []), [mode]);
  return (
    <group position={[COM_X, 0, 0]}>
      <Cylx p={[0, 0, 0]} r={RI - 0.05} l={LEN} c="#1F2226" m={0.1} rough={0.7} seg={36} />
      {geos.map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow>{cm("#D07A38", 0.95, 0.24)}</mesh>)}
      {ringG.map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow>{cm("#D07A38", 0.95, 0.22)}</mesh>)}
      {mode === "split" && <><Cylx p={[-LEN / 2 - 1.2, 0, 0]} r={RI + 0.9} l={2.4} c="#1F2226" m={0.1} rough={0.7} seg={48} /><Cylx p={[LEN / 2 + 1.2, 0, 0]} r={RI + 0.9} l={2.4} c="#1F2226" m={0.1} rough={0.7} seg={48} /></>}
    </group>
  );
};

export type CoilDef = { x: number; phi: number; dy: number; pole: number; sc?: number };
export const Armature: React.FC<{ n: number; nr?: number; mode: CommMode; turns?: number; defs?: CoilDef[]; ringY?: number; marker?: boolean }> = ({ n, nr, mode, turns = 14, defs, ringY = 0, marker = true }) => {
  const list: CoilDef[] = defs ?? coilX(n).map((x, k) => ({ x, phi: (k * Math.PI) / n, dy: 0, pole: 0 }));
  return (
    <group>
      <Cylx p={[7.5, 0, 0]} r={2.2} l={226} c="#CBD0D5" m={0.95} rough={0.2} seg={40} />
      <Cylx p={[-105.4, 0, 0]} r={2.2} l={1} c="#E2E5E8" m={0.95} rough={0.15} seg={24} />
      <Cylx p={[120.4, 0, 0]} r={2.2} l={1} c="#E2E5E8" m={0.95} rough={0.15} seg={24} />
      {[BR_L - 8, BR_L + 8, BR_R - 8, BR_R + 8].map((x) => <Collar key={x} x={x} />)}
      {list.map((c, k) => { if (c.dy > 900) return null; return (
        <group key={k} position={[0, c.dy, 0]}><CoilUnit x={c.x} phi={c.phi} com={mode === "none" ? COM_X - c.x : COM_X - c.x - 11} turns={turns} pole={c.pole} sc={c.sc ?? 1} /></group>); })}
      {mode === "split" && <group position={[0, ringY, 0]}><Commutator n={nr ?? n} mode={mode} /></group>}
      {mode === "none" && (
        <group position={[COM_X, 0, 0]}>
          <Cylx p={[0, 0, 0]} r={4.4} l={16} c="#1F2226" m={0.1} rough={0.7} seg={32} />
          <Box p={[0, 0, 6.5]} s={[8, 1.6, 3.2]} c="#D07A38" m={0.95} r={0.24} />
          <Box p={[0, 0, -6.5]} s={[8, 1.6, 3.2]} c="#D07A38" m={0.95} r={0.24} />
        </group>
      )}
      {marker && <group position={[-100, 0, 0]}>
        <Cylx p={[0, 0, 0]} r={11} l={2.2} c="#E8E5DE" m={0.05} rough={0.6} />
        <Box p={[0, 5.2, 0]} s={[2.4, 9, 2.4]} c="#C0392B" m={0} r={0.5} />
      </group>}
    </group>
  );
};

/* =================================================================== FIXED PARTS */
const FieldTex = (letter: string, bg: string): THREE.Texture => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = "#fff"; g.font = "800 170px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(letter, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const Magnet: React.FC<{ z: number; north: boolean }> = ({ z, north }) => {
  const tex = useMemo(() => FieldTex(north ? "N" : "S", north ? "#C23B2E" : "#2F5FB3"), [north]);
  const dir = north ? 1 : -1;
  return (
    <group position={[0, 0, z]}>
      <Box p={[0, YS - 33, 0]} s={[MAG_L + 10, 14, 30]} c="#2B2F35" m={0.2} r={0.7} />
      <mesh position={[0, YS, 0]} castShadow receiveShadow>
        <boxGeometry args={[MAG_L, 56, 22]} />
        {[0, 1, 2, 3].map((i) => <meshStandardMaterial key={i} attach={`material-${i}`} color="#B7BDC4" metalness={0.9} roughness={0.3} />)}
        <meshStandardMaterial attach="material-4" map={dir > 0 ? tex : null} color={dir > 0 ? "#fff" : "#B7BDC4"} metalness={dir > 0 ? 0.3 : 0.9} roughness={0.4} />
        <meshStandardMaterial attach="material-5" map={dir < 0 ? tex : null} color={dir < 0 ? "#fff" : "#B7BDC4"} metalness={dir < 0 ? 0.3 : 0.9} roughness={0.4} />
      </mesh>
      <Box p={[0, YS, -dir * 12.5]} s={[MAG_L, 56, 3]} c={north ? "#C23B2E" : "#2F5FB3"} m={0.2} r={0.45} />
      {/* bolts holding the magnet to its pedestal */}
      {[-MAG_L / 2 + 8, MAG_L / 2 - 8].map((x) => <Cylx key={x} p={[x, YS - 25.6, -dir * 6]} r={2.2} l={1.2} c="#9AA1A8" m={0.95} rough={0.3} axis="y" />)}
    </group>
  );
};

/** pillow-block bearing: base plate with bolts, body, ball-bearing ring */
export const Bearing: React.FC<{ x: number }> = ({ x }) => {
  const ring = useMemo(() => { const s = new THREE.Shape(); s.absarc(0, 0, 8.6, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, 4.6, 0, Math.PI * 2, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2, curveSegments: 40 }); g.translate(0, 0, -4.5); g.rotateY(Math.PI / 2); return g; }, []);
  return (
    <group position={[x, 0, 0]}>
      <Box p={[0, 3, 0]} s={[22, 6, 44]} c="#F2F5F7" m={1} r={0.06} />
      {[[-8, -17], [8, -17], [-8, 17], [8, 17]].map(([dx, dz], i) => (<group key={i}><Cylx p={[dx, 6.4, dz]} r={2.6} l={1.6} c="#C9CED3" m={1} rough={0.1} axis="y" seg={6} /></group>))}
      <Box p={[0, (YS - 4) / 2 + 6, 0]} s={[11, YS - 4, 26]} c="#F2F5F7" m={1} r={0.06} />
      <Box p={[0, YS - 8, 0]} s={[13, 6, 34]} c="#F2F5F7" m={1} r={0.06} />
      <Cylx p={[0, YS, 0]} r={11.5} l={13} c="#F2F5F7" m={1} rough={0.05} seg={48} />
      <mesh geometry={ring} position={[0, YS, 0]} castShadow receiveShadow>{cm("#FFFFFF", 1, 0.04)}</mesh>
      <Cylx p={[0, YS, 0]} r={4.7} l={9.4} c="#15171A" m={0.4} rough={0.5} seg={32} />
      {/* grease nipple */}
      <Cylx p={[0, YS + 12.6, 0]} r={1.4} l={3} c="#D9B84C" m={0.9} rough={0.3} axis="y" seg={16} />
    </group>
  );
};

const Spring: React.FC<{ z0: number; z1: number; x: number }> = ({ z0, z1, x }) => {
  const pts = useMemo(() => { const out: [number, number, number][] = []; const n = 6, seg = 12; for (let i = 0; i <= n * seg; i++) { const a = (i / seg) * Math.PI * 2; out.push([x + Math.cos(a) * 2.6, YS + Math.sin(a) * 2.6, z0 + ((z1 - z0) * i) / (n * seg)]); } return out; }, [z0, z1, x]);
  return <Tube pts={pts} r={0.36} c="#C9CED3" m={0.95} rough={0.25} seg={150} />;
};
export const Brush: React.FC<{ side: 1 | -1; x: number }> = ({ side, x }) => {
  const s = side;
  return (
    <group position={[x, 0, 0]}>
      <Box p={[0, 8, s * 30]} s={[16, 16, 14]} c="#2B2F35" m={0.1} r={0.6} />
      <Box p={[0, (YS - 7) / 2 + 8, s * 30]} s={[10, YS - 14, 6]} c="#8E959C" m={0.9} r={0.35} />
      <Box p={[0, YS, s * 25.5]} s={[12, 12, 14]} c="#C7A04A" m={0.9} r={0.3} />
      <Box p={[0, YS - 6.2, s * 25.5]} s={[13, 1, 15]} c="#B08E3D" m={0.9} r={0.3} />
      <Box p={[0, YS, s * 13.2]} s={[9, 7.4, 11]} c="#17181A" m={0.05} r={0.85} />
      <Box p={[0, YS, s * 7.6]} s={[9.4, 7.8, 1.2]} c="#2A2B2E" m={0.05} r={0.8} />
      <Spring x={0} z0={s * 18.8} z1={s * 31.6} />
      <Cylx p={[0, YS + 7.5, s * 25.5]} r={2.4} l={3} c="#D9DDE1" m={0.95} rough={0.25} axis="y" />
      <Cylx p={[0, YS + 9.4, s * 25.5]} r={3} l={1.4} c="#E5E8EB" m={0.95} rough={0.2} axis="y" />
    </group>
  );
};

/* ---------- battery: 2 x AA in a holder (3 V), terminals on the left end ---------- */
const Battery: React.FC = () => {
  const lab = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
    g.fillStyle = "#141414"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#E3B33A"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 106, 512, 22);
    g.fillStyle = "#fff"; g.font = "800 54px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("AA  1.5 V", 256, 66);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const cell = (z: number, plusLeft: boolean) => (
    <group position={[0, 8.4, z]}>
      <mesh castShadow receiveShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[7.1, 7.1, 50, 40]} /><meshStandardMaterial map={lab} metalness={0.4} roughness={0.4} /></mesh>
      <Cylx p={[plusLeft ? -26.2 : 26.2, 0, 0]} r={2.8} l={2.6} c="#D9DDE1" m={0.95} rough={0.25} />
      <Cylx p={[plusLeft ? 25.2 : -25.2, 0, 0]} r={6.8} l={0.8} c="#D9DDE1" m={0.95} rough={0.25} />
    </group>
  );
  return (
    <group position={[BAT.x, 0, BAT.z]}>
      <Box p={[0, 3.6, 0]} s={[62, 7.2, 40]} c="#1A1B1D" m={0.1} r={0.6} />
      <Box p={[0, 11.5, 20.6]} s={[62, 15, 2.2]} c="#1A1B1D" m={0.1} r={0.6} />
      <Box p={[0, 11.5, -20.6]} s={[62, 15, 2.2]} c="#1A1B1D" m={0.1} r={0.6} />
      <Box p={[30.6, 9, 0]} s={[2.4, 12, 40]} c="#1A1B1D" m={0.1} r={0.6} />
      <Box p={[-30.6, 9, 0]} s={[2.4, 12, 40]} c="#1A1B1D" m={0.1} r={0.6} />
      {cell(10, true)}{cell(-10, false)}
      <Box p={[-27.6, 15.9, 10]} s={[3.4, 0.4, 1.2]} c="#E04B3A" m={0} r={0.5} cast={false} /><Box p={[-27.6, 15.9, 10]} s={[1.2, 0.4, 3.4]} c="#E04B3A" m={0} r={0.5} cast={false} />
      <Box p={[-27.6, 15.9, -10]} s={[3.4, 0.4, 1.2]} c="#8FB6F2" m={0} r={0.5} cast={false} />
    </group>
  );
};

/* ---------- knife switch ---------- */
export const Switch: React.FC<{ closed: number }> = ({ closed }) => {
  const ang = (1 - closed) * 1.05;
  return (
    <group position={[SW.x, 0, SW.z]}>
      <Box p={[0, 3, 0]} s={[56, 6, 28]} c="#5A2E1B" m={0} r={0.55} />
      <Box p={[-20, 11, 0]} s={[7, 10, 9]} c="#D07A38" m={0.95} r={0.25} />
      <Cylx p={[-20, 16.5, 0]} r={2.6} l={14} c="#E0BE6A" m={0.95} rough={0.22} axis="z" />
      <Cylx p={[-20, 11, 7]} r={2.3} l={1.4} c="#D9DDE1" m={0.95} rough={0.25} axis="z" />
      <Box p={[19, 11, 4.2]} s={[7, 10, 1.6]} c="#D07A38" m={0.95} r={0.25} />
      <Box p={[19, 11, -4.2]} s={[7, 10, 1.6]} c="#D07A38" m={0.95} r={0.25} />
      <Box p={[19, 5, 0]} s={[7, 5, 11]} c="#D07A38" m={0.95} r={0.25} />
      <Cylx p={[19, 12, 8]} r={2.3} l={1.4} c="#D9DDE1" m={0.95} rough={0.25} axis="z" />
      <group position={[-20, 16.5, 0]} rotation={[0, 0, ang]}>
        <Box p={[20, 0, 0]} s={[40, 1.8, 7]} c="#DCE0E4" m={0.95} r={0.22} />
        <Box p={[40, 1.2, 0]} s={[3, 2.2, 7]} c="#B87333" m={0.9} r={0.3} />
        <Box p={[42, 4.2, 0]} s={[5, 10, 8]} c="#111214" m={0} r={0.5} />
        <Cylx p={[42, 4.2, 0]} r={4.2} l={9} c="#111214" m={0} rough={0.45} seg={24} axis="z" />
      </group>
    </group>
  );
};

/* ---------- wires: all in the one row ---------- */
const Wires: React.FC<{ bx: [number, number] }> = ({ bx }) => {
  const RED = "#D23A2C", BLK = "#212225";
  const bl = BAT.x - 31.6;
  const plusBrush: [number, number, number] = [bx[0], YS + 10.4, 25.5], minusBrush: [number, number, number] = [bx[1], YS + 10.4, -25.5];
  const red1: [number, number, number][] = [[bl, 9, BAT.z + 10], [bl - 10, 5, 12], [SW.x + 24, 6, 12], [SW.x + 19.6, 12, 8.6]];                                                   // battery + -> switch jaw
  const red2: [number, number, number][] = [[SW.x - 20.6, 11.5, 7.6], [SW.x - 32, 5, 14], [128, 8, 30], [104, 30, 31], [bx[0] + 8, YS + 12, 27], plusBrush];             // switch hinge -> + brush
  const blk: [number, number, number][] = [[bl, 9, BAT.z - 10], [bl - 10, 4, -26], [SW.x + 20, 3.4, -52], [SW.x - 40, 3.4, -58], [112, 4, -46], [100, 22, -33], [bx[1] + 8, YS + 12, -27], minusBrush]; // battery - -> - brush
  return (<>
    <Tube pts={red1} r={1.7} c={RED} m={0} rough={0.4} seg={90} clampY={1.8} />
    <Tube pts={red2} r={1.7} c={RED} m={0} rough={0.4} seg={120} clampY={1.8} />
    <Tube pts={blk} r={1.7} c={BLK} m={0} rough={0.4} seg={150} clampY={1.8} />
  </>);
};

/* =================================================================== FULL SCENE */
export const Motor: React.FC<{ angle: number; closed?: number; coils?: number; mode?: CommMode }> = ({ angle, closed = 0, coils = 1, mode = "split" }) => {
  const bx: [number, number] = [COM_X, COM_X];
  return (
    <group>
      <Slab />
      <Bearing x={BR_L} /><Bearing x={BR_R} />
      <Magnet z={-50} north /><Magnet z={50} north={false} />
      <group position={[0, YS, 0]} rotation={[angle, 0, 0]}><Armature n={coils} mode={mode} /></group>
      <Brush side={1} x={bx[0]} /><Brush side={-1} x={bx[1]} />
      <Battery /><Switch closed={closed} /><Wires bx={bx} />
    </group>
  );
};

export const Studio: React.FC = () => (
  <>
    <Env intensity={0.55} />
    <ambientLight intensity={0.28} />
    <directionalLight position={[-160, 420, 260]} intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-420} shadow-camera-right={420} shadow-camera-top={420} shadow-camera-bottom={-420} shadow-camera-near={50} shadow-camera-far={1000} shadow-bias={-0.0006} />
    <directionalLight position={[220, 160, -120]} intensity={0.55} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -SLAB.t - 0.5, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><meshStandardMaterial color="#14171C" roughness={0.9} /></mesh>
  </>
);
