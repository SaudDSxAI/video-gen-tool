import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Env, H3 } from "./Hopper3";
import { Hose } from "./Tube3";
import { Slab, Hopper, Brackets, Auger, Motor, Box, Wires, Clamp, HOSE2 } from "./Real3";

/* ===== DEMO VIDEO (preview). All numbers are ESTIMATES (see plan.md "DOSE CALCULATION"). ===== */
const FPS = 30, DUR = 26;
const N = 1721;                       // grains in one dose (about 10.3 g)
const REVS = 5, RPS = 2, T_MOTOR0 = 10.5, T_FEED = REVS / RPS;
const V_TUBE = 40;                    // mm/s inside the tube (pitch 20 x 2 rev/s)
const V_HOSE = 450;                   // mm/s in the hose (estimate)
const A_IN = 104 * 94;                // hopper inner area mm2
const RHO = 0.79, GW = 0.006;         // g/cm3, g per grain
const T_LAPSE0 = 19.6, T_LAPSE1 = 24.6, WEEK_DROP = 28.1;
const FILL0 = H3.FILL;
const YC = -33;
const BOWL = { X: 205, YB: -307 };
const rngf = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
type V3 = [number, number, number];

/* ---------- camera keyframes (Hermite through the keys) ---------- */
const KEYS: { t: number; p: V3; l: V3; fov: number; ys: number }[] = [
  { t: 0, p: [760, 250, 900], l: [-30, -80, 0], fov: 34, ys: 0 },
  { t: 3.8, p: [-420, 240, 900], l: [-40, -60, 0], fov: 34, ys: 0 },
  { t: 5.0, p: [-380, 110, 230], l: [-185, -6, 0], fov: 34, ys: 0 },
  { t: 6.8, p: [-330, 120, 330], l: [-170, -10, 0], fov: 36, ys: 0 },
  { t: 8.6, p: [300, 210, 1050], l: [-20, -85, 0], fov: 36, ys: 300 },
  { t: 10.2, p: [-60, 55, 280], l: [-95, -35, 0], fov: 34, ys: 300 },
  { t: 11.3, p: [-40, -10, 440], l: [-15, -32, 0], fov: 34, ys: 0 },
  { t: 12.6, p: [60, -8, 340], l: [55, -38, 0], fov: 34, ys: 0 },
  { t: 13.8, p: [340, 20, 300], l: [130, -50, 0], fov: 34, ys: 0 },
  { t: 14.9, p: [400, -120, 420], l: [170, -170, 0], fov: 34, ys: 0 },
  { t: 16.6, p: [390, -250, 310], l: [205, -285, 0], fov: 32, ys: 0 },
  { t: 18.4, p: [620, 120, 1250], l: [60, -130, 0], fov: 38, ys: 0 },
  { t: 19.8, p: [-10, 110, 760], l: [-20, 60, 0], fov: 30, ys: 0 },
  { t: 26, p: [-10, 95, 640], l: [-20, 60, 0], fov: 30, ys: 0 },
];
const hermite = (p0: number, p1: number, m0: number, m1: number, u: number, h: number) => {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1;
};
const camAt = (t: number) => {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const k0 = KEYS[i], k1 = KEYS[i + 1], h = k1.t - k0.t, u = clamp((t - k0.t) / h);
  const km = KEYS[Math.max(0, i - 1)], kp = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const tan = (a: (k: typeof k0) => number) => ({
    m0: i === 0 ? 0 : (a(k1) - a(km)) / (k1.t - km.t),
    m1: i + 1 === KEYS.length - 1 ? 0 : (a(kp) - a(k0)) / (kp.t - k0.t),
  });
  const f = (a: (k: typeof k0) => number) => { const { m0, m1 } = tan(a); return hermite(a(k0), a(k1), m0, m1, u, h); };
  return {
    p: [f((k) => k.p[0]), f((k) => k.p[1]), f((k) => k.p[2])] as V3,
    l: [f((k) => k.l[0]), f((k) => k.l[1]), f((k) => k.l[2])] as V3,
    fov: f((k) => k.fov), ys: f((k) => k.ys),
  };
};
const CamRig: React.FC<{ t: number }> = ({ t }) => {
  const { camera } = useThree(); const c = camAt(t); const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...c.p); cam.fov = c.fov; cam.aspect = 1080 / 1920; cam.lookAt(...c.l);
  cam.setViewOffset(1080, 1920, 0, c.ys, 1080, 1920); cam.updateProjectionMatrix(); return null;
};

/* ---------- simulation (everything is a function of time) ---------- */
const sim = (() => {
  const r = rngf(99);
  const seeds = Array.from({ length: N }, (_, k) => {
    const tin = T_MOTOR0 + 0.2 + (k / N) * T_FEED + (r() - 0.5) * 0.04;
    const xe = -9 + r() * 24;
    const tTubeEnd = tin + 0.15 + (97 - xe) / V_TUBE;
    const tHose0 = tTubeEnd + 0.2;
    return { tin, xe, ze: (r() - 0.5) * 14, ye: (r() - 0.5) * 3, tTubeEnd, tHose0,
      a: r() * 6.283, rr: Math.sqrt(r()) * 6, dx: (r() + r() + r() - 1.5) * 16, dz: (r() + r() - 1) * 20, hr: r(), rot: [r() * 6, r() * 6, r() * 6] as V3,
      s: 1.5 + r() * 0.4, col: new THREE.Color(["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"][Math.floor(r() * 5)]) };
  });
  return seeds;
})();
const HLEN = HOSE2.getLength();
const landTime = (s: typeof sim[0]) => s.tHose0 + HLEN / V_HOSE + 0.1;
const landedAt = (t: number) => { let c = 0; for (const s of sim) if (t >= landTime(s)) c++; return c; };
const leftHopperAt = (t: number) => { let c = 0; for (const s of sim) if (t >= s.tin) c++; return c; };
const levelAt = (t: number) => {
  const dose = leftHopperAt(t) * GW / RHO * 1000 / A_IN;                  // mm lowered by the dose
  const lap = WEEK_DROP * sstep(T_LAPSE0, T_LAPSE1, t);
  return FILL0 - dose - lap;
};
const volUnder = (L: number) => { const fun = 55 / 3 * (900 + 11000 + Math.sqrt(900 * 11000)); return fun + 11000 * Math.max(0, L - 55); };
const pctAt = (t: number) => Math.round(100 * volUnder(levelAt(t)) / volUnder(FILL0) * 10) / 10;

/* ---------- hopper seeds, with a level that drops ---------- */
const HopperSeeds: React.FC<{ level: number }> = ({ level }) => {
  const { W, D, FUN, OUT } = H3;
  const data = useMemo(() => {
    const r = rngf(21), nM = 17000, nS = 1500, M = new Float32Array(nM * 16), S = new Float32Array(nS * 16), yM = new Float32Array(nM), yS = new Float32Array(nS);
    const cM = new Float32Array(nM * 3), cS = new Float32Array(nS * 3);
    const place = () => { const y = 2 + r() * (FILL0 - 2), k = Math.min(1, y / FUN); const hw = OUT / 2 + (W / 2 - OUT / 2) * k - 2.6, hd = OUT / 2 + (D / 2 - OUT / 2) * k - 2.6; return new THREE.Vector3((r() * 2 - 1) * hw, y, (r() * 2 - 1) * hd); };
    const q = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
    const pal = ["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"], sp = ["#2a2a28", "#3b3a36", "#6b6a63", "#1f1f1e"];
    const m = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < nM; i++) { const p = place(), s = 1.6 + r() * 0.45; m.compose(p, q(), new THREE.Vector3(s, s * 0.92, s)); m.toArray(M, i * 16); yM[i] = p.y; c.set(pal[Math.floor(r() * 5)]); cM.set([c.r, c.g, c.b], i * 3); }
    for (let i = 0; i < nS; i++) { const p = place(), s = 0.9 + r() * 0.25; m.compose(p, q(), new THREE.Vector3(3.6 * s, 1.5 * s, 1.1 * s)); m.toArray(S, i * 16); yS[i] = p.y; c.set(sp[Math.floor(r() * 4)]); cS.set([c.r, c.g, c.b], i * 3); }
    return { nM, nS, M, S, yM, yS, cM, cS };
  }, []);
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const upd = (im: THREE.InstancedMesh, base: Float32Array, ys: Float32Array, cols: Float32Array, n: number) => {
      const arr = im.instanceMatrix.array as Float32Array; arr.set(base);
      for (let i = 0; i < n; i++) if (ys[i] > level) arr.fill(0, i * 16, i * 16 + 16);
      im.instanceMatrix.needsUpdate = true;
      if (!im.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cols), 3);
    };
    upd(a.current!, data.M, data.yM, data.cM, data.nM); upd(b.current!, data.S, data.yS, data.cS, data.nS);
  }, [level, data]);
  return (<group>
    <instancedMesh ref={a} args={[undefined, undefined, data.nM]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>
    <instancedMesh ref={b} args={[undefined, undefined, data.nS]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.5} /></instancedMesh>
  </group>);
};

/* ---------- the dose: every grain is its own instance ---------- */
const Dose: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), c: new THREE.Vector3(), tg: new THREE.Vector3(), n1: new THREE.Vector3(), n2: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1) }), []);
  React.useLayoutEffect(() => {
    const im = ref.current!; const { m, p, q, e, s, tg, n1, n2, z } = tmp;
    for (let i = 0; i < N; i++) {
      const g = sim[i]; let vis = true;
      const stub = (i % 2) === 0, ys0 = stub ? -13 + g.hr * 13 : -44 + g.hr * 9;
      const sx = stub ? g.xe * 0.7 : g.xe, sz = stub ? g.ze * 0.8 : g.ze * 0.7;
      if (t < g.tin) p.set(sx, ys0, sz);
      else if (t < g.tin + 0.15) { const u = (t - g.tin) / 0.15; const k = stub ? u * u : 0; p.set(sx + (g.xe - sx) * k, ys0 + (-44 - ys0) * k, sz + (g.ze * 0.7 - sz) * k); }
      else if (t < g.tTubeEnd) { const x = g.xe + V_TUBE * (t - g.tin - 0.15); p.set(Math.min(x, 97), YC - 9.5 + g.ye, g.ze); }
      else if (t < g.tHose0) { const u = (t - g.tTubeEnd) / 0.2; p.set(97 + 40 * u, -42, g.ze * 0.3); vis = u > 0.7; }
      else {
        const dist = V_HOSE * (t - g.tHose0);
        if (dist < HLEN) {
          const uu = dist / HLEN; HOSE2.getPointAt(uu, p); HOSE2.getTangentAt(uu, tg);
          n1.crossVectors(tg, z).normalize(); n2.crossVectors(tg, n1).normalize(); p.addScaledVector(n1, Math.cos(g.a) * g.rr).addScaledVector(n2, Math.sin(g.a) * g.rr);
        } else {
          const dt = Math.min(t - landTime(g) + 0.1, 0.1) ; const end = HOSE2.getPointAt(1);
          const yl = BOWL.YB + 2.4 + 4 * (g.hr) * 0.6 + 0.8;
          const tf = Math.sqrt(2 * Math.max(1, end.y - yl) / 9810); const tt = (t - (g.tHose0 + HLEN / V_HOSE));
          if (tt < tf) { p.set(end.x + (g.dx * 0.2) * (tt / tf), end.y - 0.5 * 9810 * tt * tt, end.z); }
          else p.set(BOWL.X - 3 + g.dx, yl, g.dz);
          void dt;
        }
      }
      if (!vis) { m.makeScale(0, 0, 0); } else { q.setFromEuler(e.set(g.rot[0], g.rot[1], g.rot[2])); m.compose(p, q, s.set(g.s, g.s * 0.92, g.s)); }
      im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(g.col));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [t]);
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>;
};

const Bowl: React.FC = () => {
  const g = useMemo(() => new THREE.LatheGeometry([[0, 0], [24, 0], [31, 3], [35, 10], [36, 25], [33.4, 25], [32, 12], [27, 5], [0, 3]].map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  return <mesh geometry={g} position={[BOWL.X, BOWL.YB, 0]} castShadow receiveShadow><meshStandardMaterial color="#cdd3d8" roughness={0.35} side={THREE.DoubleSide} /></mesh>;
};

/* ---------- hand (index finger presses the button) ---------- */
const skin = "#d8a07e";
const Cap: React.FC<{ a: V3; b: V3; r: number; c?: string }> = ({ a, b, r, c = skin }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  return (<group>
    <mesh position={mid} quaternion={q} castShadow><cylinderGeometry args={[r, r, len, 20]} /><meshStandardMaterial color={c} roughness={0.65} /></mesh>
    <mesh position={A} castShadow><sphereGeometry args={[r, 20, 14]} /><meshStandardMaterial color={c} roughness={0.65} /></mesh>
    <mesh position={B} castShadow><sphereGeometry args={[r, 20, 14]} /><meshStandardMaterial color={c} roughness={0.65} /></mesh>
  </group>);
};
const Hand: React.FC = () => {
  const d = (lean: number): V3 => [0, Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)];
  const segs = [{ l: 17, a: 12, r: 6.4 }, { l: 23, a: 28, r: 7 }, { l: 34, a: 48, r: 7.8 }];
  const pts: V3[] = [[0, 6.4, 0]]; segs.forEach((s) => { const p = pts[pts.length - 1], v = d(s.a); pts.push([p[0], p[1] + v[1] * s.l, p[2] + v[2] * s.l]); });
  const K = pts[pts.length - 1], pd = d(62);
  const palmC: V3 = [K[0] + 32, K[1] + pd[1] * 43, K[2] + pd[2] * 43], palmEnd: V3 = [K[0] + 32, K[1] + pd[1] * 86, K[2] + pd[2] * 86];
  const fd = d(70);
  return (<group>
    {segs.map((s, i) => <Cap key={i} a={pts[i]} b={pts[i + 1]} r={s.r} />)}
    <mesh position={[0, 3, 3.6]} rotation={[12 * Math.PI / 180, 0, 0]}><boxGeometry args={[9, 1.2, 13]} /><meshStandardMaterial color="#efcfbd" roughness={0.4} /></mesh>
    <mesh position={palmC} rotation={[62 * Math.PI / 180, 0, 0]} castShadow><boxGeometry args={[80, 24, 86]} /><meshStandardMaterial color={skin} roughness={0.65} /></mesh>
    {[21, 41, 60].map((x, i) => (<group key={i}>
      <Cap a={[K[0] + x, K[1] + 2, K[2] - 4]} b={[K[0] + x, K[1] - 14, K[2] - 26]} r={7.2 - i * 0.5} />
      <Cap a={[K[0] + x, K[1] - 14, K[2] - 26]} b={[K[0] + x, K[1] - 30, K[2] - 6]} r={6.6 - i * 0.5} />
    </group>))}
    <Cap a={[K[0] + 78, K[1] + 40, K[2] + 36]} b={[K[0] + 70, K[1] + 8, K[2] - 30]} r={9} />
    <Cap a={palmEnd} b={[palmEnd[0], palmEnd[1] + fd[1] * 260, palmEnd[2] + fd[2] * 260]} r={30} />
  </group>);
};
const handPose = (t: number): { pos: V3; show: boolean } => {
  const tip: V3 = [-183, 3.2, -4];
  const inn = sstep(4.2, 5.1, t), out = sstep(6.1, 7.1, t);
  const e = inn * (1 - out), press = sstep(5.25, 5.38, t) * (1 - sstep(5.75, 5.95, t));
  const far: V3 = [140, 230, 150];
  const k = 1 - e;
  return { pos: [tip[0] + far[0] * k, tip[1] + far[1] * k - press * 2.4, tip[2] + far[2] * k], show: t > 4.15 && t < 7.15 };
};
const pressAt = (t: number) => sstep(5.25, 5.38, t) * (1 - sstep(5.75, 5.95, t));

/* ---------- 3D scene ---------- */
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const motorT = clamp((t - T_MOTOR0) / T_FEED), ang = motorT * REVS * Math.PI * 2;
  const L = levelAt(t), hp = handPose(t);
  return (<group>
    <CamRig t={t} />
    <Slab /><Hopper seeds={false} /><HopperSeeds level={L} /><Brackets />
    <Auger angle={ang} /><Motor angle={ang} /><Box ledOn={t > 5.45} press={pressAt(t)} /><Wires />
    <Hose curve={HOSE2} ro={11} ri={9.4} showSeeds={false} /><Clamp />
    <Bowl /><Dose t={t} />
    {hp.show && <group position={hp.pos}><Hand /></group>}
    {t > T_LAPSE0 - 0.2 && <mesh position={[0, FILL0, 0]}><boxGeometry args={[H3.W + 6, 0.8, H3.D + 6]} /><meshBasicMaterial color="#6DD6CB" transparent opacity={0.0} /></mesh>}
    {t > T_LAPSE0 - 0.2 && <group position={[0, FILL0 + 0.4, 0]}>
      {[[0, H3.D / 2 + 3.2, H3.W + 6, 1.4], [0, -H3.D / 2 - 3.2, H3.W + 6, 1.4], [H3.W / 2 + 3.2, 0, 1.4, H3.D + 6], [-H3.W / 2 - 3.2, 0, 1.4, H3.D + 6]].map(([x, z, w, d], i) => <mesh key={i} position={[x, 0, z]}><boxGeometry args={[w, 1.2, d]} /><meshBasicMaterial color="#6DD6CB" /></mesh>)}
    </group>}
  </group>);
};

/* ---------- 2D overlays: captions + phone ---------- */
const fmt = (n: number) => n.toLocaleString("en-US");
const caption = (t: number) => t < 4 ? "The whole feeder" : t < 7.4 ? "1. Press the button: ESP32 wakes" : t < 10.1 ? "2. The phone connects over Wi-Fi" : t < 13.2 ? "3. Tap FEED: screw turns 5 times" : t < 17.3 ? "4. Grains slide to the bowl" : t < T_LAPSE0 ? "Done: counted grains out" : "After 7 days (3 feeds a day)";
const Phone: React.FC<{ t: number }> = ({ t }) => {
  const slide = sstep(7.6, 8.5, t) * (1 - sstep(10.9, 11.7, t)), y0 = 1000 + (1 - slide) * 1000;
  if (t < 7.5 || t > 11.8) return null;
  const connected = t > 9.0, tapped = t > 10.2, landed = landedAt(t), done = landed >= N, lapse = t >= T_LAPSE0;
  const day = lapse ? Math.min(7, 1 + Math.floor(sstep(T_LAPSE0, T_LAPSE1, t) * 6.999)) : 0;
  const pct = pctAt(t);
  const tapPulse = clamp(1 - Math.abs(t - 10.25) / 0.35);
  const motorRev = clamp((t - T_MOTOR0) / T_FEED) * REVS;
  const status = lapse ? `Day ${day} of 7` : done ? "Done" : tapped ? "Feeding..." : connected ? "Connected" : "Connecting...";
  return (<div style={{ position: "absolute", left: 270, top: y0, width: 540, height: 980, borderRadius: 64, background: "#0d1218", border: "10px solid #1b232c", boxShadow: "0 30px 80px rgba(0,0,0,.45)", fontFamily: "Helvetica, Arial, sans-serif", color: "#F0EFED", overflow: "hidden" }}>
    <div style={{ height: 56, display: "flex", justifyContent: "space-between", padding: "18px 34px 0", fontSize: 22, opacity: .8 }}><span>9:41</span><span>Wi-Fi</span></div>
    <div style={{ padding: "6px 36px", fontSize: 44, fontWeight: 700 }}>Bird Feeder</div>
    <div style={{ padding: "0 36px", fontSize: 26, color: connected ? "#6DD6CB" : "#F2B544" }}>{connected ? "● " : "○ "}{status}</div>
    <div style={{ margin: "34px 36px 0", padding: 26, borderRadius: 28, background: "#16202a" }}>
      <div style={{ fontSize: 24, opacity: .75 }}>Hopper level (estimate)</div>
      <div style={{ marginTop: 14, height: 34, borderRadius: 17, background: "#0c1218", overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#6DD6CB" }} /></div>
      <div style={{ marginTop: 10, fontSize: 34, fontWeight: 700 }}>{pct.toFixed(1)} %</div>
    </div>
    <div style={{ margin: "34px 36px 0", height: 150, borderRadius: 34, background: "#6DD6CB", color: "#0C161F", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, fontWeight: 800, transform: `scale(${1 - tapPulse * 0.04})` }}>FEED 10 g</div>
    <div style={{ margin: "34px 36px 0", padding: 26, borderRadius: 28, background: "#16202a", fontSize: 28, lineHeight: 1.5 }}>
      {lapse ? <>Feeds today: 3<br />Total this week: about 217 g</> : tapped ? <>Motor: {motorRev.toFixed(1)} / {REVS} turns<br />Grains out: <b>{fmt(Math.min(N, landed))}</b><br />{done ? "About 10.3 g (estimate)" : "Counting..."}</> : <>Ready.<br />One tap = one dose.</>}
    </div>
    {tapPulse > 0 && <div style={{ position: "absolute", left: 270 - 45, top: 390 + 220, width: 90, height: 90, borderRadius: 45, background: "rgba(240,239,237,.55)", transform: `scale(${0.6 + tapPulse * 0.6})`, border: "3px solid #fff" }} />}
  </div>);
};

export const Demo3: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #eef0f2 0%, #cfd3d8 100%)" }}>
      <ThreeCanvas width={1080} height={1920} shadows camera={{ fov: 34, near: 1, far: 8000, position: [700, 250, 900] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.85 } as any}>
        <Env /><ambientLight intensity={0.2} /><hemisphereLight args={["#ffffff", "#9aa3ad", 0.35]} />
        <directionalLight position={[400, 700, 450]} intensity={2.3} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-450} shadow-camera-right={450} shadow-camera-top={400} shadow-camera-bottom={-500} shadow-bias={-0.0003} />
        <directionalLight position={[-500, 200, 300]} intensity={0.6} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -340, 0]} receiveShadow><planeGeometry args={[4000, 4000]} /><shadowMaterial opacity={0.2} /></mesh>
        <Scene t={t} />
      </ThreeCanvas>
      <Phone t={t} />
</AbsoluteFill>
  );
};
