import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Studio, Cam, Slab, Box, Cylx, Tube, CU, Armature, CoilDef, CoilUnit, Bearing, Brush, Switch, HX, HZ, COM_X, SW, BAT, SLAB_CX, YS } from "./Motor3D";
import { T, FPS, NF, SPEED, ARR1, ARR2, ARR3, ARR4, ARRB, SWAPD, PULSES, pulseAt, ease, clamp01, seg, coilsAt, turnsAt, swClosed, swOn, swapAt, lastClose, curOnB } from "./tl";
import SIM from "./sim.json";

type V3 = [number, number, number];
const C = SLAB_CX;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* ------------------------------------------------------------------ fonts */
const useFonts = () => {
  const [h] = React.useState(() => delayRender("fonts"));
  React.useEffect(() => {
    Promise.all([
      new FontFace("DcOutfit", `url(${staticFile("dcm/fonts/outfit-latin-800-normal.woff2")}) format("woff2")`, { weight: "800" }).load(),
      new FontFace("DcOutfit", `url(${staticFile("dcm/fonts/outfit-latin-600-normal.woff2")}) format("woff2")`, { weight: "600" }).load(),
    ]).then((l) => { l.forEach((f) => (document.fonts as unknown as { add(f: FontFace): void }).add(f)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
};

/* ------------------------------------------------------------------ helpers */
const Drop: React.FC<{ t: number; at: number; h?: number; dur?: number; children: React.ReactNode }> = ({ t, at, h = 150, dur = 0.5, children }) => {
  if (t < at - dur) return null;
  const p = clamp01((t - (at - dur)) / dur); const k = t - at;
  const y = h * (1 - p * p) + (k > 0 ? 2.0 * Math.exp(-k * 16) * Math.abs(Math.sin(k * 30)) : 0);
  return <group position={[0, y, 0]}>{children}</group>;
};
const partial = (pts: V3[], u: number): V3[] => {
  if (u >= 0.999) return pts; if (u <= 0.03) return [];
  const cur = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.3);
  const sp = cur.getSpacedPoints(70); const n = Math.max(3, Math.floor(u * 70) + 1);
  return sp.slice(0, n).map((v) => [v.x, v.y, v.z] as V3);
};
const sample = (pts: V3[], n = 60): V3[] => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), false, "catmullrom", 0.3).getSpacedPoints(n).map((v) => [v.x, v.y, v.z] as V3);
const WireT: React.FC<{ pts: V3[]; c: string }> = ({ pts, c }) => (pts.length < 2 ? null : <Tube pts={pts} r={1.7} c={c} m={0} rough={0.4} seg={110} clampY={1.8} />);

/** gold ring on the wood that pulses around the thing that just changed */
const HL: { t0: number; t1: number; x: number; z: number; R: number }[] = [
  { t0: T.field - 0.2, t1: T.field + 1.8, x: 0, z: 0, R: 80 },
  { t0: T.red1 - 0.5, t1: T.red1 + 1.0, x: 192, z: 9, R: 16 }, { t0: T.red2 - 0.5, t1: T.red2 + 1.0, x: 84, z: 0, R: 18 }, { t0: T.blk - 0.5, t1: T.blk + 1.0, x: -84, z: 0, R: 18 },
  { t0: T.swap1 - 0.3, t1: T.swap1 + SWAPD + 0.8, x: 214, z: 0, R: 28 }, { t0: T.swap2 - 0.3, t1: T.swap2 + SWAPD + 0.8, x: 214, z: 0, R: 28 },
  { t0: T.cells[0] - 0.5, t1: T.cells[0] + 1.0, x: 252, z: 21, R: 17 }, { t0: T.cells[1] - 0.5, t1: T.cells[1] + 1.0, x: 252, z: -21, R: 17 },
  { t0: T.magGrow[0] - 0.2, t1: T.magGrow[1] + 0.9, x: 0, z: 0, R: 100 },
  { t0: T.wireOut[0], t1: T.wireOut[1] + 0.5, x: 0, z: 0, R: 92 },
  { t0: T.block - 0.4, t1: T.block + 1.0, x: 92, z: 0, R: 26 }, { t0: T.coil - 0.4, t1: T.coil + 2.8, x: 0, z: 0, R: 42 },
  { t0: T.rewire[0], t1: T.rewire[1] + 0.8, x: 92, z: 0, R: 28 },
  { t0: T.brgL - 0.4, t1: T.brgL + 0.9, x: -88, z: 0, R: 28 }, { t0: T.brgR - 0.4, t1: T.brgR + 0.9, x: 108, z: 0, R: 28 },
  { t0: T.arm - 0.4, t1: T.arm + 1.1, x: 0, z: 0, R: 44 }, { t0: T.brush - 0.4, t1: T.brush + 0.9, x: 84, z: 0, R: 36 },
  { t0: T.ring1 - 0.4, t1: T.ring1 + 1.3, x: 84, z: 0, R: 24 }, { t0: T.coil2 - 0.4, t1: T.coil2 + 1.1, x: 23, z: 0, R: 40 },
  { t0: T.ring2 - 0.4, t1: T.ring2 + 1.3, x: 84, z: 0, R: 24 }, { t0: T.coil3 - 0.4, t1: T.coil3 + 1.1, x: 46, z: 0, R: 40 },
  { t0: T.ring3 - 0.4, t1: T.ring3 + 1.3, x: 84, z: 0, R: 24 }, { t0: T.merge[0], t1: T.merge[1] + 0.6, x: 0, z: 0, R: 60 },
];
const Highlights: React.FC<{ t: number }> = ({ t }) => (
  <>{HL.map((h, i) => {
    if (t < h.t0 || t > h.t1) return null;
    const u = (t - h.t0) / (h.t1 - h.t0); const o = Math.sin(Math.PI * u) * (0.55 + 0.45 * Math.sin(t * 9));
    const R = h.R * (1 + 0.06 * Math.sin(t * 7));
    return (<mesh key={i} position={[h.x, 1.0, h.z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[R - 2.6, R, 56]} /><meshBasicMaterial color="#FFC23A" transparent opacity={Math.max(0, o)} depthWrite={false} /></mesh>);
  })}</>
);

/* ------------------------------------------------------------------ magnets (the front one turns to glass so nothing is hidden) */
const letterTex = (l: string) => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#fff"; g.font = "800 190px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(l, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const GM: React.FC<{ c: string; m?: number; r?: number; g: number; minOp?: number }> = ({ c, m = 0.9, r = 0.3, g, minOp = 0.14 }) => (
  <meshStandardMaterial color={c} metalness={m} roughness={r} transparent={g > 0.01} opacity={1 - (1 - minOp) * g} depthWrite={g < 0.5} />
);
const MagnetR: React.FC<{ north: boolean; len: number; ghost?: number }> = ({ north, len, ghost = 0 }) => {
  const tex = useMemo(() => letterTex(north ? "N" : "S"), [north]);
  const z = north ? -50 : 50; const inn = north ? 1 : -1; const col = north ? "#C23B2E" : "#2F5FB3"; const g = north ? 0 : ghost;
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, YS - 33, 0]} castShadow={g < 0.5} receiveShadow><boxGeometry args={[len + 10, 14, 30]} /><GM c="#2B2F35" m={0.2} r={0.7} g={g} /></mesh>
      <mesh position={[0, YS, 0]} castShadow={g < 0.5} receiveShadow><boxGeometry args={[len, 56, 22]} /><GM c="#B7BDC4" g={g} minOp={0.1} /></mesh>
      <mesh position={[0, YS, inn * 11.6]}><boxGeometry args={[len, 56, 2.4]} /><GM c={col} m={0.15} r={0.45} g={g} minOp={0.3} /></mesh>
      <group position={[0, YS, inn * 12.9]} rotation={[0, north ? 0 : Math.PI, 0]}><mesh rotation={[0, 0, north ? Math.PI / 2 : -Math.PI / 2]}><planeGeometry args={[36, 36]} /><meshStandardMaterial map={tex} transparent opacity={1 - 0.35 * g} roughness={0.5} depthWrite={false} /></mesh></group>
    </group>
  );
};
const FieldLines: React.FC<{ len: number; op: number }> = ({ len, op }) => {
  if (op < 0.01) return null;
  const xs = [-0.42, -0.21, 0, 0.21, 0.42].map((k) => k * len), ys = [YS - 17, YS, YS + 17];
  return (
    <group>
      {xs.map((x) => ys.map((y) => (
        <group key={`${x}_${y}`} position={[x, y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.45, 0.45, 76, 6]} /><meshBasicMaterial color="#7FB0FF" transparent opacity={op * 0.7} depthWrite={false} /></mesh>
          <mesh position={[0, 0, 8]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[2.2, 6, 10]} /><meshBasicMaterial color="#7FB0FF" transparent opacity={op} depthWrite={false} /></mesh>
        </group>
      )))}
    </group>
  );
};

/* ------------------------------------------------------------------ battery holder: 4 slots, screw terminals marked + and - */
const BT_X = BAT.x - 38;                   // x of the two terminal screws
const tagTex = (sym: string, bg: string) => {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill(); g.lineWidth = 6; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#fff"; g.font = "800 100px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  if (sym === "+") { g.fillRect(30, 56, 68, 16); g.fillRect(56, 30, 16, 68); } else g.fillRect(30, 56, 68, 16);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const Terminal: React.FC<{ z: number; sym: string; bg: string; lift: number; tagRot: number }> = ({ z, sym, bg, lift, tagRot }) => {
  const tex = useMemo(() => tagTex(sym, bg), [sym, bg]);
  const tz = z > 0 ? 20 : -20;
  return (
    <group>
      <group position={[BT_X, 0, z]}>
        <Box p={[0, 6.1, 0]} s={[9, 1.6, 9]} c="#D1AA52" m={0.9} r={0.3} />
        <Cylx p={[0, 7.8 + 2.4 * lift, 0]} r={3.3} l={2.0} c="#E8EBEE" m={0.95} rough={0.18} axis="y" seg={32} />
        <group position={[0, 8.9 + 2.4 * lift, 0]} rotation={[0, lift * 12, 0]}><Box p={[0, 0, 0]} s={[5.6, 0.7, 1.1]} c="#2B2F35" m={0.4} r={0.5} cast={false} /></group>
      </group>
      <group position={[BT_X - 6, 0.9, tz]} rotation={[0, tagRot, 0]}><mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[14, 14]} /><meshBasicMaterial map={tex} transparent /></mesh></group>
    </group>
  );
};
const cellTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t;
  const c = document.createElement("canvas"); c.width = 512; c.height = 1024; const g = c.getContext("2d")!;
  g.fillStyle = "#14161A"; g.fillRect(0, 0, 512, 1024);
  g.fillStyle = "#2B2F36"; g.fillRect(0, 0, 512, 40); g.fillRect(0, 984, 512, 40);
  g.save(); g.translate(128, 512); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = "#E7B53C"; g.font = "800 112px Arial"; g.fillText("AA", -250, 0);
  g.fillStyle = "#FFFFFF"; g.font = "800 84px Arial"; g.fillText("1.5V", 20, -26);
  g.fillStyle = "#B7BDC6"; g.font = "700 46px Arial"; g.fillText("ALKALINE", 20, 52);
  g.fillStyle = "#FFFFFF"; g.font = "800 90px Arial"; g.fillText("+", 330, 0);
  g.restore();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; })();
const SpringX: React.FC<{ x: number; z: number; dir: number }> = ({ x, z, dir }) => {
  const pts = useMemo(() => { const o: V3[] = []; for (let i = 0; i <= 40; i++) { const a = i * 0.9; o.push([x + dir * (i / 40) * 3.6, 10.1 + Math.sin(a) * 2.6, z + Math.cos(a) * 2.6]); } return o; }, [x, z, dir]);
  return <Tube pts={pts} r={0.34} c="#C9CED3" m={0.95} rough={0.25} seg={80} />;
};
const BatteryR: React.FC<{ t: number; tagRot?: number }> = ({ t, tagRot = Math.PI / 2 }) => {
  const lab = cellTex();
  const cell = (z: number, plusLeft: boolean) => (
    <group position={[0, 10.1, z]} rotation={[0, plusLeft ? 0 : Math.PI, 0]}>
      <mesh castShadow receiveShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[6.6, 6.6, 50, 48]} /><meshStandardMaterial map={lab} metalness={0.35} roughness={0.38} /></mesh>
      <Cylx p={[-26.0, 0, 0]} r={2.7} l={2.4} c="#E6E9EC" m={0.95} rough={0.22} seg={24} />
      <Cylx p={[-24.6, 0, 0]} r={6.7} l={1.2} c="#D7DBDF" m={0.95} rough={0.22} seg={40} />
      <Cylx p={[25.1, 0, 0]} r={6.7} l={0.8} c="#D7DBDF" m={0.95} rough={0.22} seg={40} />
    </group>
  );
  const w = swapAt(t); const lift = Math.sin(Math.PI * w);
  const slots = [-21, -7, 7, 21];
  return (
    <group>
      <group position={[BAT.x, 0, BAT.z]}>
        <Box p={[0, 1.7, 0]} s={[62, 3.4, 58]} c="#1D1F23" m={0.1} r={0.55} />
        <Box p={[0, 8.6, 29.3]} s={[62, 10.6, 1.6]} c="#25282D" m={0.1} r={0.55} /><Box p={[0, 8.6, -29.3]} s={[62, 10.6, 1.6]} c="#25282D" m={0.1} r={0.55} />
        {[-14, 0, 14].map((z) => <Box key={z} p={[0, 6.4, z]} s={[62, 6.4, 1.1]} c="#25282D" m={0.1} r={0.55} />)}
        <Box p={[30.6, 9.2, 0]} s={[2.6, 11.2, 58]} c="#25282D" m={0.1} r={0.55} /><Box p={[-30.6, 9.2, 0]} s={[2.6, 11.2, 58]} c="#25282D" m={0.1} r={0.55} />
        {slots.map((z) => <group key={z}><Box p={[-29.1, 8.4, z]} s={[0.5, 9, 9]} c="#C9CED3" m={0.95} r={0.25} /><Box p={[29.1, 8.4, z]} s={[0.5, 9, 9]} c="#C9CED3" m={0.95} r={0.25} /><SpringX x={-28.8} z={z} dir={1} /><SpringX x={28.8} z={z} dir={-1} /></group>)}
        {cell(7, true)}{cell(-7, false)}
        <Drop t={t} at={T.cells[0]} h={120}>{cell(21, false)}</Drop>
        <Drop t={t} at={T.cells[1]} h={120}>{cell(-21, true)}</Drop>
      </group>
      <Box p={[BT_X, 2.4, 0]} s={[14, 4.8, 28]} c="#25282D" m={0.1} r={0.55} />
      <Box p={[BT_X + 6, 4.2, 0]} s={[9, 1.2, 28]} c="#25282D" m={0.1} r={0.55} />
      <Terminal z={7} sym="+" bg="#C9372C" lift={lift} tagRot={tagRot} />
      <Terminal z={-7} sym="-" bg="#2A2D33" lift={lift} tagRot={tagRot} />
    </group>
  );
};
/** the little ring lug that sits on a screw */
const Lug: React.FC<{ p: V3 }> = ({ p }) => <Cylx p={p} r={3.7} l={0.9} c="#9B5A28" m={0.85} rough={0.3} axis="y" />;

/* ------------------------------------------------------------------ posts, terminal block */
const Post: React.FC<{ x: number; z?: number; h?: number }> = ({ x, z = 0, h = YS }) => (
  <group position={[x, 0, z]}>
    <Box p={[0, 2.5, 0]} s={[16, 5, 16]} c="#C7A04A" m={0.9} r={0.3} />
    <Cylx p={[0, (h - 4) / 2 + 3, 0]} r={2.6} l={h - 4} c="#E0BE6A" m={0.95} rough={0.22} axis="y" />
    <Box p={[0, h, 0]} s={[9, 9, 9]} c="#C7A04A" m={0.9} r={0.3} />
    <Cylx p={[0, h + 5.6, 0]} r={2.6} l={2.4} c="#E5E8EB" m={0.95} rough={0.2} axis="y" />
  </group>
);
const BLK_X = 92;

/* ------------------------------------------------------------------ arrows and moving charges */
const Arrow: React.FC<{ p: V3; dir: number; L: number; col?: string; grow?: number }> = ({ p, dir, L, col = "#FF9F1C", grow = 1 }) => {
  if (L < 1 || grow < 0.02) return null;
  const sh = Math.max(2, L - 12);
  const M = (o: number) => <meshStandardMaterial color={col} emissive={col} emissiveIntensity={o} roughness={0.35} metalness={0.1} toneMapped={false} />;
  return (
    <group position={p} rotation={[dir < 0 ? Math.PI : 0, 0, 0]} scale={[1, grow, 1]}>
      <mesh position={[0, sh / 2, 0]} castShadow><cylinderGeometry args={[2.1, 2.1, sh, 20]} />{M(0.9)}</mesh>
      <mesh position={[0, sh / 2, 0]}><cylinderGeometry args={[3.6, 3.6, sh, 20]} /><meshBasicMaterial color={col} transparent opacity={0.18} depthWrite={false} /></mesh>
      <mesh position={[0, sh + 6, 0]} castShadow><coneGeometry args={[6, 12, 24]} />{M(0.9)}</mesh>
      <mesh position={[0, sh + 6, 0]}><coneGeometry args={[8.2, 15, 24]} /><meshBasicMaterial color={col} transparent opacity={0.16} depthWrite={false} /></mesh>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[2.8, 16, 12]} />{M(0.9)}</mesh>
    </group>
  );
};
const dotGeo = new THREE.SphereGeometry(2.1, 10, 8);
const Dots: React.FC<{ chain: V3[]; t: number; t0: number; speed: number; gap: number; dir: 1 | -1; vis: number }> = ({ chain, t, t0, speed, gap, dir, vis }) => {
  const info = useMemo(() => { const cum = [0]; for (let i = 1; i < chain.length; i++) cum.push(cum[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1], chain[i][2] - chain[i - 1][2])); return { cum, L: cum[cum.length - 1] }; }, [chain]);
  if (vis < 0.01 || info.L < 10 || t < t0) return null;
  const M = Math.ceil(info.L / gap) + 1, front = speed * (t - t0); const out: React.ReactNode[] = [];
  for (let j = 0; j < M; j++) {
    let s = front - j * gap; if (s < 0) continue; s = ((s % info.L) + info.L) % info.L; if (dir < 0) s = info.L - s;
    let lo = 0, hi = info.cum.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (info.cum[mid] <= s) lo = mid; else hi = mid; }
    const k = (s - info.cum[lo]) / Math.max(1e-6, info.cum[hi] - info.cum[lo]); const a = chain[lo], b = chain[hi];
    out.push(<mesh key={j} geometry={dotGeo} position={[lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 0.4, lerp(a[2], b[2], k)]} scale={vis}>
      <meshStandardMaterial color="#8FEFFF" emissive="#35D8FF" emissiveIntensity={2.2} roughness={0.3} toneMapped={false} /></mesh>);
  }
  return <group>{out}</group>;
};

/* ------------------------------------------------------------------ wires (all routes) */
const BLADE: V3[] = [[SW.x + 19, 17, 0], [SW.x - 20, 17, 0]];
const route = (t: number) => {
  const w = swapAt(t); const hr = 30 * Math.sin(Math.PI * w), hb = 12 * Math.sin(Math.PI * w);
  const zr = lerp(7, -7, w), zb = lerp(-7, 7, w);
  const redEnd: V3 = [BT_X, 12 + hr, zr], blkEnd: V3 = [BT_X, 12 + hb, zb];
  const red1: V3[] = [redEnd, [BT_X - 8, 6 + hr * 0.5, zr * 1.3], [SW.x + 24, 6, 12], [SW.x + 19.6, 12, 8.6]];
  const redA: V3[] = [[SW.x - 20.6, 11.5, 7.6], [SW.x - 32, 5, 6], [118, 5, 4], [96, 22, 2], [88, 40, 1], [84.5, YS + 1, 0]];
  const redBk: V3[] = [[SW.x - 20.6, 11.5, 7.6], [SW.x - 32, 5, 14], [118, 8, 14], [100, 24, 12], [95, 34, 10.5], [92, 33, 10]];
  // the return wire runs along the BACK edge of the slab, away from the red wire and the switch
  const blkA: V3[] = [blkEnd, [BT_X - 8, 4 + hb * 0.5, zb * 2.5], [SW.x + 24, 3.4, -38], [150, 3.4, -86], [100, 3.4, -96], [-100, 3.4, -96], [-108, 3.4, -40], [-96, 20, -10], [-84.5, YS + 1, 0]];
  const blkBk: V3[] = [blkEnd, [BT_X - 8, 4 + hb * 0.5, zb * 2.5], [SW.x + 24, 3.4, -38], [150, 3.4, -62], [118, 3.4, -52], [112, 3.4, -30], [104, 20, -16], [92, 33, -10]];
  const red2b: V3[] = [[SW.x - 20.6, 11.5, 7.6], [SW.x - 32, 5, 14], [128, 8, 30], [104, 30, 31], [COM_X + 8, YS + 12, 27], [COM_X, YS + 10.4, 25.5]];
  const blkb: V3[] = [blkEnd, [BT_X - 8, 4 + hb * 0.5, zb * 2.5], [SW.x + 24, 3.4, -38], [SW.x - 40, 3.4, -60], [112, 4, -46], [100, 22, -33], [COM_X + 8, YS + 12, -27], [COM_X, YS + 10.4, -25.5]];
  return { red1, redA, redBk, blkA, blkBk, red2b, blkb, redEnd, blkEnd };
};

/* ------------------------------------------------------------------ stage A: wire / coil between the magnets */
const bowPts = (d: number): V3[] => {
  const o: V3[] = []; for (let i = 0; i <= 10; i++) { const x = 80 - i * 16; const w = 1 - Math.pow(Math.abs(x / 80), 2.2); o.push([x, YS + d * w, 0]); } return o;
};
const StageA: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const len = (SIM as any).len[f] as number, d = (SIM as any).wireD[f] as number, F = (SIM as any).F[f] as number;
  const r = route(t); const sw = swClosed(t); const on = swOn(t);
  const wireIn = t < T.wireOut[0] ? 1 : 1 - ease(seg(t, T.wireOut[0], T.wireOut[1]));
  const fieldOp = ease(seg(t, T.field, T.field + 0.9)) * 0.5;
  const I = t >= T.cells[1] ? 2 : 1;
  const stageCoil = t >= T.block;
  const turns = turnsAt(t);
  const ghost = ease(seg(t, T.red1 - 1.2, T.red1 - 0.4));
  const pu = pulseAt(t);
  const fs = !!pu && pu.k === "A" && t >= pu.c + pu.arr;
  const fgrow = fs ? ease(seg(t, pu!.c + pu!.arr, pu!.c + pu!.arr + 0.4)) : 0;
  const AL = Math.min(46, 22 * Math.pow(Math.abs(F) / 44, 0.6));
  const bow = bowPts(d);
  const rw = seg(t, T.rewire[0], T.rewire[1]);
  const redRoute = rw < 0.5 ? r.redA : r.redBk, blkRoute = rw < 0.5 ? r.blkA : r.blkBk;
  const redU = rw <= 0 ? seg(t, T.red2 - 0.6, T.red2) : rw < 0.5 ? 1 - 2 * rw : rw < 1 ? 2 * rw - 1 : 1;
  const blkU = rw <= 0 ? seg(t, T.blk - 0.9, T.blk) : rw < 0.5 ? 1 - 2 * rw : rw < 1 ? 2 * rw - 1 : 1;
  const red1Pts = partial(r.red1, seg(t, T.red1 - 0.6, T.red1));
  const red2Pts = partial(redRoute, redU), blkPts = partial(blkRoute, blkU);
  const rewired = rw >= 1;
  const chainFwd: V3[] = stageCoil && rewired
    ? [...sample(r.red1), ...BLADE, ...sample(r.redBk), [92, 33, 10], [60, YS - 8, 16], [28, YS + 2, 24], [16, YS, 24.5], [-16, YS, 24.5], [-16, YS, -24.5], [16, YS, -24.5], [28, YS + 2, -24], [60, YS - 8, -16], [92, 33, -10], ...sample(r.blkBk).slice().reverse()]
    : [...sample(r.red1), ...BLADE, ...sample(r.redA), ...sample(bow, 20), ...sample(r.blkA).slice().reverse()];
  const rev = t >= T.swap1 + SWAPD / 2 && t < T.swap2 + SWAPD / 2;
  const chain = rev ? [...chainFwd].reverse() : chainFwd;
  const speed = SPEED * I, gap = 24 / I;
  const dotsOn = on ? 1 : 0;
  const AL4 = Math.min(40, 14 * Math.pow(Math.max(1, turns), 0.45));
  const fgrow4 = on && t >= T.close4 + ARR4 ? ease(seg(t, T.close4 + ARR4, T.close4 + ARR4 + 0.4)) : 0;
  return (
    <group>
      <Slab />
      <Drop t={t} at={T.magN}><MagnetR north len={len} /></Drop>
      <Drop t={t} at={T.magS}><MagnetR north={false} len={len} ghost={ghost} /></Drop>
      <FieldLines len={len} op={fieldOp} />
      <Drop t={t} at={T.bat}><BatteryR t={t} /></Drop>
      <Drop t={t} at={T.sw}><Switch closed={sw} /></Drop>
      {t >= T.red1 - 0.6 && <><Lug p={r.redEnd} /><Lug p={r.blkEnd} /></>}
      {t < T.wireOut[1] && <>
        <Drop t={t} at={T.postA}><Post x={80} /></Drop>
        <Drop t={t} at={T.postB}><Post x={-80} /></Drop>
        <Drop t={t} at={T.wire} h={90}><group scale={[1, wireIn, wireIn]} position={[0, YS * (1 - wireIn), 0]}><Tube pts={bow} r={1.9} c={CU} m={0.9} rough={0.22} seg={90} /></group></Drop>
        {Math.abs(F) > 0 && wireIn > 0.9 && t >= T.magGrow[0] - 0.1 && (
          <mesh position={[0, YS + d * 0.9, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[4.6, 4.6, len, 24, 1, true]} /><meshBasicMaterial color="#FFB02E" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
        {fgrow > 0 && wireIn > 0.9 && <Arrow p={[0, YS + d + (F >= 0 ? 4 : -4), 0]} dir={F >= 0 ? 1 : -1} L={Math.max(14, AL)} grow={fgrow} />}
      </>}
      {stageCoil && <>
        <Drop t={t} at={T.block}><group position={[BLK_X, 0, 0]}>
          <Box p={[0, 3, 0]} s={[22, 6, 36]} c="#2B2F35" m={0.2} r={0.6} />
          {[10, -10].map((z) => <group key={z} position={[0, 0, z]}><Cylx p={[0, 15, 0]} r={2.8} l={28} c="#E0BE6A" m={0.95} rough={0.22} axis="y" /><Cylx p={[0, 30, 0]} r={4.4} l={3.5} c="#C7A04A" m={0.9} rough={0.3} axis="y" /></group>)}
        </group></Drop>
        {t >= T.coil - 0.5 && <Drop t={t} at={T.coil} h={170}><group position={[0, YS, 0]}>
          <CoilUnit x={0} phi={0} com={30} turns={turns} pole={0} leads={false} />
          <Tube pts={[[HX - 1, 0.4, HZ - 2.5], [28, 2, 24], [60, -8, 16], [BLK_X, 31 - YS, 10]]} r={1.4} c={CU} m={0.9} rough={0.25} seg={70} />
          <Tube pts={[[HX - 1, -0.4, -HZ + 2.5], [28, 2, -24], [60, -8, -16], [BLK_X, 31 - YS, -10]]} r={1.4} c={CU} m={0.9} rough={0.25} seg={70} />
        </group></Drop>}
        {fgrow4 > 0 && <>
          <Arrow p={[0, YS + 9, 25]} dir={1} L={AL4 + 10} grow={fgrow4} />
          <Arrow p={[0, YS - 9, -25]} dir={-1} L={AL4 + 10} grow={fgrow4} />
        </>}
      </>}
      <WireT pts={red1Pts} c="#D23A2C" />
      <WireT pts={red2Pts} c="#D23A2C" />
      <WireT pts={blkPts} c="#212225" />
      <Dots chain={chain} t={t} t0={lastClose(t)} speed={speed} gap={gap} dir={1} vis={dotsOn} />
      <Highlights t={t} />
    </group>
  );
};

/* ------------------------------------------------------------------ stage B: the real motor */
const StageB: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const th = (SIM as any).theta[f] as number; const r = route(t);
  const closed = swClosed(t); const cur = curOnB(t);
  const drop = (at: number, h = 150) => (t < at - 0.5 ? 9999 : h * (1 - Math.pow(clamp01((t - (at - 0.5)) / 0.5), 2)));
  const u2 = ease(seg(t, T.coil2 - 0.5, T.coil2)), u3 = ease(seg(t, T.coil3 - 0.5, T.coil3));
  const um = ease(seg(t, T.merge[0], T.merge[1]));       // the three coils are pushed together into ONE winding
  const P3 = Math.PI;
  const x0 = lerp(lerp(0, -23, u2), -46, u3), x1 = lerp(23, 0, u3), x2 = 46;
  const defs: CoilDef[] = [{ x: lerp(x0, 0, um), phi: 0, dy: 0, pole: 0, sc: 1 }];
  if (t >= T.coil2 - 0.5) defs.push({ x: lerp(x1, 0, um), phi: lerp(P3 / 2, P3 / 3, u3), dy: drop(T.coil2), pole: 0, sc: lerp(1, 0.84, um) });
  if (t >= T.coil3 - 0.5) defs.push({ x: lerp(x2, 0, um), phi: (2 * P3) / 3, dy: drop(T.coil3), pole: 0, sc: lerp(1, 0.68, um) });
  const nC = defs.length;
  const sgn = (x: number) => (x >= 0 ? 1 : -1);
  const pol = (k: number) => (!cur ? 0 : t < T.ring1 ? 1 : Math.tanh(5 * Math.cos(th - defs[k].phi)));
  defs.forEach((d, k) => { d.pole = pol(k); });
  const mode: "none" | "split" = t < T.ring1 - 0.5 ? "none" : "split";
  const nrShown = t < T.ring2 - 0.5 ? 1 : t < T.ring3 - 0.5 ? 2 : 3;
  const ringAt = t < T.ring2 - 0.5 ? T.ring1 : t < T.ring3 - 0.5 ? T.ring2 : T.ring3;
  const ringY = t < T.ring1 - 0.5 || t >= ringAt ? 0 : 38 * (1 - Math.pow(clamp01((t - (ringAt - 0.5)) / 0.5), 2));
  const arrows: React.ReactNode[] = [];
  if (cur && nC <= 2) {
    const L = nC === 1 ? 34 : 26; const g = ease(seg(t, lastClose(t) + ARRB + 0.05, lastClose(t) + ARRB + 0.35));
    defs.forEach((d, k) => {
      if (d.dy > 0.5) return;
      const eff = th - d.phi; const s = t < T.ring1 ? 1 : sgn(Math.cos(eff));
      const yA = YS - 27 * Math.sin(eff), zA = 27 * Math.cos(eff);
      arrows.push(<Arrow key={`a${k}`} p={[d.x, yA, zA]} dir={s} L={L} grow={g} />);
      arrows.push(<Arrow key={`b${k}`} p={[d.x, 2 * YS - yA, -zA]} dir={-s} L={L} grow={g} />);
    });
  }
  const red2 = partial(r.red2b, seg(t, T.wireB[0] - 0.5, T.wireB[0])), blk = partial(r.blkb, seg(t, T.wireB[1] - 0.5, T.wireB[1]));
  const chain: V3[] = [...sample(r.red1), ...BLADE, ...sample(r.red2b), ...sample(r.blkb).slice().reverse()];
  const vis = swOn(t) && t >= T.wireB[1] ? 1 : 0;
  return (
    <group>
      <Slab />
      <MagnetR north len={132} /><MagnetR north={false} len={132} ghost={1} />
      <FieldLines len={132} op={0.16} />
      <BatteryR t={t} /><Switch closed={closed} />
      <Lug p={r.redEnd} /><Lug p={r.blkEnd} />
      <WireT pts={r.red1} c="#D23A2C" />
      <Drop t={t} at={T.brgL}><Bearing x={-88} /></Drop>
      <Drop t={t} at={T.brgR}><Bearing x={108} /></Drop>
      <Drop t={t} at={T.arm} h={160}><group position={[0, YS, 0]} rotation={[th, 0, 0]}>
        <Armature n={nC} nr={nrShown} mode={mode} turns={14} defs={defs} ringY={ringY} />
      </group></Drop>
      <Drop t={t} at={T.brush}><Brush side={1} x={COM_X} /><Brush side={-1} x={COM_X} /></Drop>
      <WireT pts={red2} c="#D23A2C" />
      <WireT pts={blk} c="#212225" />
      {arrows}
      <Dots chain={chain} t={t} t0={lastClose(t)} speed={SPEED} gap={24} dir={1} vis={vis} />
      <Highlights t={t} />
    </group>
  );
};

/* ------------------------------------------------------------------ camera: ONE tilted top view for everything; zoom in only when something changes */
type Key = { t: number; l: V3; d: number; el: number; az: number; fov: number };
type Shot = Omit<Key, "t">;
const S = (l: V3, d: number, el: number, az = 0, fov = 34): Shot => ({ l, d, el, az, fov });
const TOP = S([C + 20, 0, 0], 880, 66);                 // the whole board, seen from above (slightly tilted so parts look 3D)
const HERO0 = S([C + 10, 0, 0], 980, 38, 0.55), HERO1 = S([C + 10, 0, 0], 920, 52, 0.25);
const TEST = S([100, 14, 0], 600, 44, 0.45);                  // wire + magnets + switch + battery: the test view
const TEST2 = S([100, 20, 0], 600, 48, 0.4);
const TERM = S([214, 8, 0], 240, 66);                   // the two battery screws, + and -
const BATC = S([252, 8, 0], 320, 62);                   // battery cells
const COILZ = S([40, YS - 6, 0], 280, 52);              // coil + terminal block
const ZB = S([10, YS, 0], 520, 58);                     // bearings + armature
const ZR = S([100, YS, 0], 330, 54);                    // brushes + split ring
const ZC = S([0, YS, 0], 380, 54);                      // the coils
const TESTB = S([120, 20, 0], 600, 50, 0.4);
const END1 = S([30, YS, 0], 560, 50, 0.9), END2 = S([30, YS, 0], 500, 40, -0.8);
const K = (t: number, s: Shot): Key => ({ t, ...s });
const KEYS: Key[] = [
  K(0, HERO0), K(4.0, HERO1), K(6.8, TOP), K(T.blk + 1.4, TOP), K(T.close1 - 0.8, TEST),
  K(T.swap1 - 0.7, TEST), K(T.swap1 - 0.1, TERM), K(T.swap1 + SWAPD + 0.8, TERM), K(T.swap1 + SWAPD + 1.8, TEST),
  K(T.swap2 - 0.7, TEST), K(T.swap2 - 0.1, TERM), K(T.swap2 + SWAPD + 0.6, TERM), K(T.swap2 + SWAPD + 1.6, TEST),
  K(T.cells[0] - 0.9, TEST), K(T.cells[0] - 0.3, BATC), K(T.cells[1] + 1.2, BATC), K(T.cells[1] + 2.2, TEST),
  K(T.wireOut[1] + 0.2, TEST), K(T.block - 0.9, COILZ), K(T.rewire[0] - 0.5, COILZ), K(T.rewire[1] + 0.4, TEST2),
  K(T.fadeOut[1], TEST2),
  K(T.fadeIn[0], TOP), K(T.brgL - 0.8, TOP), K(T.brgL - 0.2, ZB), K(T.arm + 1.4, ZB), K(T.brush - 0.4, ZR), K(T.wireB[1] + 0.8, ZR),
  K(T.close5 - 0.9, TESTB), K(T.ring1 - 1.3, TESTB), K(T.ring1 - 0.5, ZR), K(T.ring1 + 2.6, ZR), K(T.ring1 + 3.6, TESTB),
  K(T.coil2 - 1.0, TESTB), K(T.coil2 - 0.4, ZC), K(T.ring2 + 0.8, ZR), K(T.ring2 + 2.2, TESTB),
  K(T.coil3 - 1.0, TESTB), K(T.coil3 - 0.4, ZC), K(T.ring3 + 0.8, ZR), K(T.ring3 + 2.2, TESTB),
  K(T.open8 - 0.6, TESTB), K(T.merge[0] - 0.6, ZC), K(T.merge[1] + 1.2, ZC), K(T.close9 + 1.2, END1), K(T.total + 0.5, END2),
];
const camAt = (t: number): { p: V3; l: V3; fov: number } => {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1]; const k = ease((t - a.t) / Math.max(0.01, b.t - a.t));
  const d = lerp(a.d, b.d, k), el = (lerp(a.el, b.el, k) * Math.PI) / 180, az = lerp(a.az, b.az, k);
  const l0 = lerpV(a.l, b.l, k); const l: V3 = [l0[0] + d * 0.08, l0[1], l0[2]];     // content sits a little above the caption
  return { p: [l[0] + d * Math.cos(el) * Math.cos(az), l[1] + d * Math.sin(el), l[2] + d * Math.cos(el) * Math.sin(az)], l, fov: lerp(a.fov, b.fov, k) };
};

/* ------------------------------------------------------------------ labels */
const LABELS: { t0: number; t1: number; a: string; b?: string }[] = [
  { t0: T.red1 - 0.4, t1: T.close1 - 0.3, a: "Battery, switch, wire" },
  { t0: T.close1 + ARR1, t1: T.open1, a: "Switch on: current flows", b: "the wire is pushed up" },
  { t0: T.swap1 - 0.2, t1: T.close2 + 0.2, a: "Swap the two wires", b: "current flows the other way" },
  { t0: T.close2 + ARR2, t1: T.open2, a: "Switch on again", b: "now the wire is pushed down" },
  { t0: T.swap2 - 0.2, t1: T.swap2 + SWAPD + 0.8, a: "Swap them back" },
  { t0: T.cells[0] - 0.4, t1: T.magGrow[0] - 0.3, a: "More battery cells", b: "more current, more force" },
  { t0: T.magGrow[0] - 0.2, t1: T.open3, a: "More wire in the field", b: "more force" },
  { t0: T.wireOut[0] + 0.2, t1: T.close4 - 0.2, a: "Wind the wire into a coil" },
  { t0: T.close4 + ARR4, t1: T.open4, a: "More turns", b: "more force" },
  { t0: T.brgL - 0.2, t1: T.close5 - 0.1, a: "Coil on an armature", b: "rod, bearings, brushes" },
  { t0: T.close5 + ARRB, t1: T.ring1 - 1.2, a: "It turns a little, then stops", b: "the coil poles line up with the magnets" },
  { t0: T.ring1 - 1.0, t1: T.open6, a: "Split ring", b: "flips the current every half turn" },
  { t0: T.coil2 - 0.3, t1: T.open7, a: "Two coils, four segments", b: "smoother and stronger" },
  { t0: T.coil3 - 0.3, t1: T.open8 - 0.2, a: "Three coils, six segments", b: "even more power" },
  { t0: T.open8 + 0.2, t1: T.close9 + ARRB - 0.2, a: "Switch off, merge the coils", b: "a real motor has them on one armature" },
  { t0: T.close9 + ARRB, t1: T.fadeEnd[0], a: "Switch on again", b: "one compact, smooth motor" },
];
const Labels: React.FC<{ t: number }> = ({ t }) => (
  <>
    {LABELS.map((L, i) => {
      const o = Math.min(clamp01((t - L.t0) / 0.35), clamp01((L.t1 - t) / 0.35)); if (o <= 0) return null;
      return (
        <div key={i} style={{ position: "absolute", left: 80, right: 80, top: 1650, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 14}px)`, fontFamily: "DcOutfit", color: "#fff" }}>
          <div style={{ display: "inline-block", padding: "16px 34px", borderRadius: 26, background: "rgba(10,14,20,0.62)", backdropFilter: "blur(6px)" }}>
            <div style={{ fontSize: 54, fontWeight: 800, lineHeight: 1.1 }}>{L.a}</div>
            {L.b && <div style={{ fontSize: 44, fontWeight: 600, lineHeight: 1.15, color: "#FFC23A", marginTop: 4 }}>{L.b}</div>}
          </div>
        </div>
      );
    })}
  </>
);

/* ------------------------------------------------------------------ the whole reel */
export const ReelBody: React.FC = () => {
  useFonts();
  const f = useCurrentFrame(); const t = f / FPS; const fi = Math.min(f, NF - 1);
  const cam = camAt(t);
  const stageB = t >= (T.fadeOut[1] + T.fadeIn[0]) / 2;
  const black = t < T.fadeOut[0] ? 0 : t < T.fadeOut[1] ? ease(seg(t, T.fadeOut[0], T.fadeOut[1])) : t < T.fadeIn[0] ? 1 : t < T.fadeIn[1] ? 1 - ease(seg(t, T.fadeIn[0], T.fadeIn[1])) : t >= T.fadeEnd[0] ? ease(seg(t, T.fadeEnd[0], T.fadeEnd[1])) : 0;
  const title = Math.min(clamp01((t - T.title[0]) / 0.5), clamp01((T.title[1] - t) / 0.5));
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, #2A2F38 0%, #0F1217 72%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 1, far: 6000, position: cam.p }} gl={{ antialias: true, toneMapping: 4 as any } as any}>
        <Cam p={cam.p} l={cam.l} fov={cam.fov} up={[-1, 0, 0]} />
        <Studio />
        <group>{stageB ? <StageB t={t} f={fi} /> : <StageA t={t} f={fi} />}</group>
      </ThreeCanvas>
      {title > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 760, textAlign: "center", opacity: title, fontFamily: "DcOutfit", color: "#fff" }}>
          <div style={{ display: "inline-block", padding: "30px 70px", borderRadius: 40, background: "rgba(10,14,20,0.62)" }}><div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,.6)" }}>How a</div>
          <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 1.05, color: "#FFC23A", textShadow: "0 6px 30px rgba(0,0,0,.6)" }}>DC Motor</div>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05, textShadow: "0 6px 30px rgba(0,0,0,.6)" }}>works</div></div>
        </div>
      )}
      <Labels t={t} />
      <AbsoluteFill style={{ background: "#05070A", opacity: black, pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
export const DcMotorVideo: React.FC = () => (<><ReelBody /><Sequence from={0}><Audio src={staticFile("dcm/mix.wav")} /></Sequence></>);
