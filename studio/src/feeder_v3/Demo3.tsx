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
const REVS = 5, RPS = 1, T_MOTOR0 = 11.6, T_FEED = REVS / RPS;
const V_TUBE = 40;                    // mm/s inside the tube (pitch 20 x 2 rev/s)
const V_HOSE = 450;                   // mm/s in the hose (estimate)
const A_IN = 104 * 94;                // hopper inner area mm2
const RHO = 0.79, GW = 0.006;         // g/cm3, g per grain
const T_LAPSE0 = 20.0, T_LAPSE1 = 28.6, WEEK_DROP = 28.1;
const lapseRev = (t: number) => 100 * clamp((t - T_LAPSE0) / (T_LAPSE1 - T_LAPSE0));   // 20 more feeds x 5 turns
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
  { t: 4.3, p: [-250, 220, 800], l: [-30, 50, 0], fov: 34, ys: 0 },
  { t: 5.4, p: [0, 40, 520], l: [10, -40, 0], fov: 34, ys: 0 },
  { t: 6.6, p: [-170, 40, 480], l: [-95, -35, 0], fov: 34, ys: 0 },
  { t: 7.7, p: [-380, 110, 230], l: [-185, -6, 0], fov: 34, ys: 0 },
  { t: 9.0, p: [-330, 120, 330], l: [-170, -10, 0], fov: 36, ys: 0 },
  { t: 9.8, p: [300, 210, 1050], l: [-20, -85, 0], fov: 36, ys: 300 },
  { t: 11.3, p: [-60, 55, 280], l: [-95, -35, 0], fov: 34, ys: 300 },
  { t: 12.7, p: [-40, -10, 440], l: [-15, -32, 0], fov: 34, ys: 0 },
  { t: 13.9, p: [340, 20, 300], l: [130, -50, 0], fov: 34, ys: 0 },
  { t: 15.1, p: [400, -120, 420], l: [170, -170, 0], fov: 34, ys: 0 },
  { t: 16.6, p: [390, -250, 310], l: [205, -285, 0], fov: 32, ys: 0 },
  { t: 18.4, p: [390, -250, 330], l: [205, -285, 0], fov: 32, ys: 0 },
  { t: 20.0, p: [40, 70, 1000], l: [45, 25, 0], fov: 34, ys: 0 },
  { t: 24.0, p: [40, 70, 1000], l: [45, 25, 0], fov: 34, ys: 0 },
  { t: 26.0, p: [-10, -80, 1800], l: [-10, -80, 0], fov: 34, ys: 0 },
  { t: 31.5, p: [-10, -80, 1750], l: [-10, -80, 0], fov: 34, ys: 0 },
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
const REV_MM = 20;                                   // screw pitch: one turn moves the grain 20 mm
const revAt = (t: number) => clamp((t - T_MOTOR0) / T_FEED) * REVS;
const tAtRev = (r: number) => T_MOTOR0 + (r / REVS) * T_FEED;
const vg = GW / RHO * 1000;                          // bulk volume per grain, mm3
const HLEN = HOSE2.getLength();
const sim: any[] = (() => {
  const r = rngf(99), out: any[] = [];
  const mk = (pile: boolean, j: number) => {
    const hr = r(), ys = -44 + hr * 15, zm = Math.sqrt(Math.max(0, 144 - (ys + 33) ** 2)) - 1.5;
    const xs = pile ? -3 + r() * 100 : -3 + (r() - 0.5) * 16, rin = pile ? 0 : ((j + r()) / N) * REVS;
    const tin = tAtRev(rin), tapp = pile ? 0 : tin - 0.12;
    const revExit = (97 - xs) / REV_MM + rin;
    const tTubeEnd = revExit <= REVS ? tAtRev(revExit) : Infinity;
    return { pile, xs, rin, tin, tapp, ys, zm, ze: r() * 2 - 1, tTubeEnd, tHose0: tTubeEnd + 0.2, rank: 0,
      a: r() * 6.283, rr: Math.sqrt(r()) * 6, dx: (r() + r() + r() - 1.5) * 16, dz: (r() + r() - 1) * 20, hr, rot: [r() * 6, r() * 6, r() * 6] as V3,
      s: 1.5 + r() * 0.4, col: new THREE.Color(["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"][Math.floor(r() * 5)]) };
  };
  for (let j = 0; j < N; j++) out.push(mk(true, j));
  for (let j = 0; j < N; j++) out.push(mk(false, j));
  const ex = out.filter((g) => isFinite(g.tTubeEnd)).sort((a, b) => a.tTubeEnd - b.tTubeEnd); ex.forEach((g, i) => { g.rank = i / ex.length; });
  return out;
})();
const landTime = (s: any) => s.tHose0 + HLEN / V_HOSE + 0.1;
const landedAt = (t: number) => { let c = 0; for (const s of sim) if (isFinite(s.tHose0) && t >= landTime(s)) c++; return c; };
/* hopper volume, measured from the bottom of the outlet stub (mm3) */
const STUBV = 26 * 26 * 14;
const Vf = (y: number) => { const a = 30, b = 80 / 55, c = 30, e = 70 / 55; return a * c * y + (a * e + b * c) * y * y / 2 + b * e * y * y * y / 3; };
const Vv = (y: number) => (y < 0 ? 676 * (y + 14) : y < 55 ? STUBV + Vf(y) : STUBV + Vf(55) + 11000 * (y - 55));
const TAB = (() => { const ys: number[] = [], vs: number[] = []; for (let y = -14; y <= 170; y += 0.25) { ys.push(y); vs.push(Vv(y)); } return { ys, vs }; })();
const Vinv = (v: number) => { const { ys, vs } = TAB; let lo = 0, hi = vs.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (vs[m] <= v) lo = m; else hi = m; } const u = (v - vs[lo]) / (vs[hi] - vs[lo] || 1); return ys[lo] + (ys[hi] - ys[lo]) * u; };
const HWf = (y: number) => (y < 0 ? 12.4 : 15 + 40 * Math.min(1, y / 55) - 2.6);
const HDf = (y: number) => (y < 0 ? 12.4 : 15 + 35 * Math.min(1, y / 55) - 2.6);
const VTOP = Vv(FILL0);
const voutAt = (t: number) => { let c = 0; for (let k = N; k < 2 * N; k++) if (t >= sim[k].tapp) c++; return c * vg + 20 * N * vg * clamp((t - T_LAPSE0) / (T_LAPSE1 - T_LAPSE0)); };
const pctAt = (t: number) => Math.round(1000 * (VTOP - voutAt(t)) / VTOP) / 10;

/* ---------- hopper seeds: the whole stack sinks as grains leave (volume-conserving) ---------- */
const HopperSeeds: React.FC<{ vout: number }> = ({ vout }) => {
  const data = useMemo(() => {
    const r = rngf(21), nM = 24000, nS = 1800, n = nM + nS;
    const v0 = new Float32Array(n), fx = new Float32Array(n), fz = new Float32Array(n), q = new Float32Array(n * 4), sc = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const pal = ["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"], sp = ["#2a2a28", "#3b3a36", "#6b6a63", "#1f1f1e"], c = new THREE.Color(), qq = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const m = i < nM; v0[i] = r() * VTOP; fx[i] = r() * 2 - 1; fz[i] = r() * 2 - 1;
      qq.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); q.set([qq.x, qq.y, qq.z, qq.w], i * 4);
      if (m) { const s = 1.6 + r() * 0.45; sc.set([s, s * 0.92, s], i * 3); c.set(pal[Math.floor(r() * 5)]); }
      else { const s = 0.9 + r() * 0.25; sc.set([3.6 * s, 1.5 * s, 1.1 * s], i * 3); c.set(sp[Math.floor(r() * 4)]); }
      col.set([c.r, c.g, c.b], i * 3);
    }
    return { nM, nS, n, v0, fx, fz, q, sc, col };
  }, []);
  const a = useRef<THREE.InstancedMesh>(null), b = useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), qu = new THREE.Quaternion(), s = new THREE.Vector3(), z = new THREE.Matrix4().makeScale(0, 0, 0);
    const run = (im: THREE.InstancedMesh, from: number, to: number) => {
      for (let i = from; i < to; i++) {
        const v = data.v0[i] - vout; const j = i - from;
        if (v < 0) { im.setMatrixAt(j, z); } else {
          const y = Vinv(v); p.set(data.fx[i] * HWf(y), y, data.fz[i] * HDf(y));
          qu.set(data.q[i * 4], data.q[i * 4 + 1], data.q[i * 4 + 2], data.q[i * 4 + 3]); s.set(data.sc[i * 3], data.sc[i * 3 + 1], data.sc[i * 3 + 2]);
          m.compose(p, qu, s); im.setMatrixAt(j, m);
        }
        if (!im.instanceColor) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array((to - from) * 3), 3);
        im.setColorAt(j, new THREE.Color(data.col[i * 3], data.col[i * 3 + 1], data.col[i * 3 + 2]));
      }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    run(a.current!, 0, data.nM); run(b.current!, data.nM, data.n);
  }, [vout, data]);
  return (<group>
    <instancedMesh ref={a} args={[undefined, undefined, data.nM]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>
    <instancedMesh ref={b} args={[undefined, undefined, data.nS]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.5} /></instancedMesh>
  </group>);
};

/* ---------- the grains in the tube and hose: each one is its own instance, driven by the screw angle ---------- */
const Dose: React.FC<{ t: number }> = ({ t }) => {
  const M = 2 * N;
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), tg: new THREE.Vector3(), n1: new THREE.Vector3(), n2: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1), end: HOSE2.getPointAt(1) }), []);
  React.useLayoutEffect(() => {
    const im = ref.current!; const { m, p, q, e, s, tg, n1, n2, z, end } = tmp; const rv = revAt(t) + lapseRev(t);
    for (let i = 0; i < M; i++) {
      const g = sim[i]; let vis = true;
      if (t < g.tapp) vis = false;
      else if (!g.pile && t < g.tin) { const u = (t - g.tapp) / 0.12; p.set(g.xs, -15 + (g.ys + 15) * u * u, g.ze * g.zm * 0.6); }
      else if (t < g.tTubeEnd) { let x = g.xs + REV_MM * (rv - g.rin); if (g.tTubeEnd === Infinity && t >= T_LAPSE0) x = (((x + 3) % 100) + 100) % 100 - 3; p.set(Math.min(97, x), g.ys, g.ze * g.zm); }
      else if (t < g.tHose0) { const u = (t - g.tTubeEnd) / 0.2; p.set(97 + 40 * u, -42, g.ze * g.zm * 0.3); vis = u > 0.7; }
      else {
        const dist = V_HOSE * (t - g.tHose0);
        if (dist < HLEN) {
          const uu = dist / HLEN; HOSE2.getPointAt(uu, p); HOSE2.getTangentAt(uu, tg);
          n1.crossVectors(tg, z).normalize(); n2.crossVectors(tg, n1).normalize(); p.addScaledVector(n1, Math.cos(g.a) * g.rr).addScaledVector(n2, Math.sin(g.a) * g.rr);
        } else {
          const h = g.rank, yl = BOWL.YB + 3.5 + h * 19 + g.hr * 1.5, maxR = Math.min(30, 24 + (yl - BOWL.YB) * 0.5) * (1 - 0.3 * h) - 1.5;
          const rho = (g.rr / 6) * maxR, px = BOWL.X + Math.cos(g.a) * rho, pz = Math.sin(g.a) * rho;
          const tf = Math.sqrt(2 * Math.max(1, end.y - yl) / 9810), tt = t - (g.tHose0 + HLEN / V_HOSE);
          if (tt < tf) { const f = tt / tf; p.set(end.x + (px - end.x) * f, end.y - 0.5 * 9810 * tt * tt, end.z + (pz - end.z) * f); }
          else p.set(px, yl, pz);
        }
      }
      if (!vis) { m.makeScale(0, 0, 0); } else { q.setFromEuler(e.set(g.rot[0], g.rot[1], g.rot[2])); m.compose(p, q, s.set(g.s, g.s * 0.92, g.s)); }
      im.setMatrixAt(i, m); im.setColorAt(i, g.col);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [t]);
  return <instancedMesh ref={ref} args={[undefined, undefined, M]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>;
};

/* ---------- 7-day time-lapse: the stream of grains in the hose while the screw turns ---------- */
const NSTR = 900, P_ST = 0.9;
const strD = (() => { const r = rngf(555); return Array.from({ length: NSTR }, (_, j) => ({ o: j / NSTR, a: r() * 6.283, rr: Math.sqrt(r()) * 6, dx: (r() - 0.5) * 30, dz: (r() - 0.5) * 30, rot: [r() * 6, r() * 6, r() * 6] as V3, s: 1.5 + r() * 0.4, col: new THREE.Color(["#e0ad2f", "#d29a22", "#e8bd48", "#c48a1c", "#dba63a"][Math.floor(r() * 5)]) })); })();
const Stream: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), tg: new THREE.Vector3(), n1: new THREE.Vector3(), n2: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1), end: HOSE2.getPointAt(1) }), []);
  React.useLayoutEffect(() => {
    const im = ref.current!; const { m, p, q, e, s, tg, n1, n2, z, end } = tmp;
    const on = t > T_LAPSE0 + 0.2 && t < T_LAPSE1 - 0.1, heapTop = BOWL.YB + 3.5 + 19 + 1;
    for (let j = 0; j < NSTR; j++) {
      const g = strD[j]; let vis = on;
      const tau = (((t - T_LAPSE0) / P_ST + g.o) % 1 + 1) % 1;
      if (tau < 0.8) { const u = tau / 0.8; HOSE2.getPointAt(u, p); HOSE2.getTangentAt(u, tg); n1.crossVectors(tg, z).normalize(); n2.crossVectors(tg, n1).normalize(); p.addScaledVector(n1, Math.cos(g.a) * g.rr).addScaledVector(n2, Math.sin(g.a) * g.rr); }
      else if (tau < 0.95) { const f = (tau - 0.8) / 0.15, yl = heapTop - g.rr * 0.3; p.set(end.x + (BOWL.X - 8 + g.dx * 0.5 - end.x) * f, end.y + (yl - end.y) * f * f, end.z + g.dz * 0.4 * f); }
      else vis = false;
      if (!vis) m.makeScale(0, 0, 0); else { q.setFromEuler(e.set(g.rot[0], g.rot[1], g.rot[2])); m.compose(p, q, s.set(g.s, g.s * 0.92, g.s)); }
      im.setMatrixAt(j, m); im.setColorAt(j, g.col);
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [t]);
  return <instancedMesh ref={ref} args={[undefined, undefined, NSTR]} frustumCulled={false}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>;
};

const Bowl: React.FC = () => {
  const g = useMemo(() => new THREE.LatheGeometry([[0, 0], [24, 0], [31, 3], [35, 10], [36, 25], [33.4, 25], [32, 12], [27, 5], [0, 3]].map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  return <mesh geometry={g} position={[BOWL.X, BOWL.YB, 0]} castShadow receiveShadow><meshStandardMaterial color="#cdd3d8" roughness={0.35} side={THREE.DoubleSide} /></mesh>;
};

/* ---------- hand (index finger presses the button) ---------- */
const skin = "#d8a07e", skinD = "#c98f6d", sleeveC = "#34424f";
const Tap: React.FC<{ a: V3; b: V3; r1: number; r2: number; c?: string; caps?: boolean }> = ({ a, b, r1, r2, c = skin, caps = true }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  return (<group>
    <mesh position={mid} quaternion={q} castShadow><cylinderGeometry args={[r2, r1, len, 28]} /><meshStandardMaterial color={c} roughness={0.62} /></mesh>
    {caps && <mesh position={A} castShadow><sphereGeometry args={[r1, 28, 18]} /><meshStandardMaterial color={c} roughness={0.62} /></mesh>}
    {caps && <mesh position={B} castShadow><sphereGeometry args={[r2, 28, 18]} /><meshStandardMaterial color={c} roughness={0.62} /></mesh>}
  </group>);
};
const Hand: React.FC = () => {
  const palmG = useMemo(() => new RoundedBoxGeometry(78, 26, 84, 5, 10), []);
  const dv = (lean: number): V3 => [0, Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)];
  const segs = [{ l: 17, a: 12, r: 6.3 }, { l: 23, a: 28, r: 6.9 }, { l: 34, a: 48, r: 7.6 }];
  const pts: V3[] = [[0, 6.3, 0]]; segs.forEach((s) => { const p = pts[pts.length - 1], v = dv(s.a); pts.push([p[0], p[1] + v[1] * s.l, p[2] + v[2] * s.l]); });
  const K = pts[pts.length - 1], pd = dv(62), fd = dv(70);
  const palmC: V3 = [K[0] + 32, K[1] + pd[1] * 43, K[2] + pd[2] * 43], palmEnd: V3 = [K[0] + 32, K[1] + pd[1] * 86, K[2] + pd[2] * 86];
  const aN = 12 * Math.PI / 180;                       // nail lies flat on the back of the fingertip, parallel to the finger
  const nailC: V3 = [0, pts[0][1] + Math.cos(aN) * 8.5 - Math.sin(aN) * 6.0, Math.sin(aN) * 8.5 + Math.cos(aN) * 6.0];
  return (<group>
    {segs.map((s, i) => <Tap key={i} a={pts[i]} b={pts[i + 1]} r1={s.r} r2={i < 2 ? segs[i + 1].r : s.r + 0.6} />)}
    <mesh position={nailC} rotation={[aN, 0, 0]} scale={[4.6, 6.4, 1.05]}><sphereGeometry args={[1, 28, 18]} /><meshStandardMaterial color="#efc2b2" roughness={0.28} /></mesh>
    <mesh position={palmC} rotation={[62 * Math.PI / 180, 0, 0]} castShadow geometry={palmG}><meshStandardMaterial color={skin} roughness={0.62} /></mesh>
    {[{ x: 21, s: 1.0, tw: 0 }, { x: 41, s: 0.95, tw: 3 }, { x: 60, s: 0.8, tw: 5 }].map(({ x, s, tw }, i) => {
      const P0: V3 = [K[0] + x, K[1] + 2, K[2] - 4], P1: V3 = [K[0] + x + tw * 0.3, K[1] + 2 - 15 * s, K[2] - 4 - 23 * s], P2: V3 = [K[0] + x + tw * 0.5, K[1] + 2 - 31 * s, K[2] - 4 - 6 * s], P3: V3 = [K[0] + x + tw * 0.6, K[1] + 2 - 33 * s, K[2] - 4 + 5 * s];
      const r = 7.3 - i * 0.55;
      return (<group key={i}>
        <Tap a={P0} b={P1} r1={r} r2={r - 0.5} /><Tap a={P1} b={P2} r1={r - 0.5} r2={r - 0.9} /><Tap a={P2} b={P3} r1={r - 0.9} r2={r - 1.3} />
      </group>);
    })}
    <Tap a={[K[0] + 76, K[1] + 38, K[2] + 36]} b={[K[0] + 73, K[1] + 21, K[2] + 4]} r1={9.2} r2={8.4} />
    <Tap a={[K[0] + 73, K[1] + 21, K[2] + 4]} b={[K[0] + 66, K[1] + 6, K[2] - 26]} r1={8.4} r2={7.2} />
    <Tap a={palmEnd} b={[palmEnd[0], palmEnd[1] + fd[1] * 55, palmEnd[2] + fd[2] * 55]} r1={25} r2={22} />
    <Tap a={[palmEnd[0], palmEnd[1] + fd[1] * 50, palmEnd[2] + fd[2] * 50]} b={[palmEnd[0], palmEnd[1] + fd[1] * 260, palmEnd[2] + fd[2] * 260]} r1={29} r2={38} c={sleeveC} caps={false} />
  </group>);
};
const handPose = (t: number): { pos: V3; show: boolean } => {
  const tip: V3 = [-183, 3.2, -4];
  const inn = sstep(7.3, 8.2, t), out = sstep(9.3, 10.3, t);
  const e = inn * (1 - out), press = sstep(8.45, 8.58, t) * (1 - sstep(8.95, 9.15, t));
  const far: V3 = [140, 230, 150];
  const k = 1 - e;
  return { pos: [tip[0] + far[0] * k, tip[1] + far[1] * k - press * 2.4, tip[2] + far[2] * k], show: t > 7.25 && t < 10.35 };
};
const pressAt = (t: number) => sstep(8.45, 8.58, t) * (1 - sstep(8.95, 9.15, t));

/* ---------- 3D scene ---------- */
const Scene: React.FC<{ t: number }> = ({ t }) => {
  const motorT = clamp((t - T_MOTOR0) / T_FEED), ang = (revAt(t) + lapseRev(t)) * Math.PI * 2;
  const vout = voutAt(t), hp = handPose(t);
  return (<group>
    <CamRig t={t} />
    <Slab /><Hopper seeds={false} /><HopperSeeds vout={vout} /><Brackets />
    <Auger angle={ang} /><Motor angle={ang} /><Box ledOn={t > 8.65} press={pressAt(t)} /><Wires />
    <Hose curve={HOSE2} ro={11} ri={9.4} showSeeds={false} /><Clamp />
    <Bowl /><Dose t={t} />{t > T_LAPSE0 && <Stream t={t} />}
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
const TAP = 11.3;
const Phone: React.FC<{ t: number }> = ({ t }) => {
  if (t < 9.0 || t > 13.1) return null;
  const slide = sstep(9.2, 10.0, t) * (1 - sstep(12.2, 13.0, t)), y0 = 930 + (1 - slide) * 1000;
  const connected = t > 9.6, tapped = t >= TAP;
  const mv = sstep(10.4, 11.0, t), dotOn = t > 10.35 && t < TAP + 0.5;
  const dotX = 790 + (540 - 790) * mv, dotY = y0 + 10 + 860 + (615 - 860) * mv;
  const press = sstep(TAP - 0.06, TAP, t) * (1 - sstep(TAP + 0.1, TAP + 0.2, t));
  const ripple = clamp((t - TAP) / 0.45);
  const pct = pctAt(t), turns = revAt(t);
  const F = "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif";
  const card: React.CSSProperties = { position: "absolute", left: 24, width: 472, borderRadius: 26, background: "#17222d" };
  const Ico = ({ x, on, label }: { x: number; on?: boolean; label: string }) => (<div style={{ position: "absolute", left: x, top: 848, width: 160, textAlign: "center", fontSize: 19, color: on ? "#6DD6CB" : "#7f8c97" }}>
    <div style={{ margin: "0 auto 6px", width: 34, height: 34, borderRadius: on ? 17 : 8, border: `4px solid ${on ? "#6DD6CB" : "#7f8c97"}`, boxSizing: "border-box" }} />{label}</div>);
  return (<>
    <div style={{ position: "absolute", left: 270, top: y0, width: 540, height: 980, borderRadius: 64, background: "#05090d", border: "10px solid #1b232c", boxShadow: "0 30px 80px rgba(0,0,0,.45)", fontFamily: F, color: "#F0EFED", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, background: "#0C161F" }} />
      <div style={{ position: "absolute", left: 220, top: 12, width: 80, height: 22, borderRadius: 11, background: "#000" }} />
      <div style={{ position: "absolute", left: 34, top: 14, fontSize: 22, fontWeight: 600 }}>9:41</div>
      <div style={{ position: "absolute", right: 34, top: 16, display: "flex", gap: 10, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 3, alignItems: "flex-end" }}>{[8, 12, 16, 20].map((h) => <div key={h} style={{ width: 5, height: h, background: "#F0EFED", borderRadius: 1 }} />)}</div>
        <div style={{ width: 40, height: 20, border: "2px solid #F0EFED", borderRadius: 6, padding: 2, boxSizing: "border-box" }}><div style={{ width: "78%", height: "100%", background: "#F0EFED", borderRadius: 2 }} /></div>
      </div>
      <div style={{ position: "absolute", left: 30, top: 66, fontSize: 44, fontWeight: 800 }}>Bird Feeder</div>
      <div style={{ position: "absolute", right: 30, top: 80, width: 38, height: 38, borderRadius: 19, border: "4px solid #7f8c97", boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: 30, top: 128, padding: "8px 18px", borderRadius: 22, background: connected ? "rgba(109,214,203,.16)" : "rgba(242,181,68,.16)", color: connected ? "#6DD6CB" : "#F2B544", fontSize: 24, fontWeight: 600 }}>
        <span style={{ display: "inline-block", width: 12, height: 12, borderRadius: 6, background: connected ? "#6DD6CB" : "#F2B544", marginRight: 10 }} />{connected ? "Connected to ESP32" : "Connecting..."}
      </div>
      <div style={{ ...card, top: 196, height: 196 }}>
        <div style={{ position: "absolute", left: 24, top: 18, fontSize: 24, color: "#9fb0bd" }}>Hopper level</div>
        <div style={{ position: "absolute", right: 24, top: 18, fontSize: 20, color: "#7f8c97" }}>estimate</div>
        <div style={{ position: "absolute", left: 24, top: 52, fontSize: 64, fontWeight: 800 }}>{pct.toFixed(1)}<span style={{ fontSize: 34, color: "#9fb0bd" }}> %</span></div>
        <div style={{ position: "absolute", left: 24, right: 24, bottom: 26, height: 24, borderRadius: 12, background: "#0C161F", overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: "#6DD6CB", borderRadius: 12 }} /></div>
      </div>
      <div style={{ position: "absolute", left: 30, top: 420, fontSize: 22, color: "#9fb0bd" }}>Portion</div>
      {["5 g", "10 g", "20 g"].map((l, i) => (<div key={l} style={{ position: "absolute", left: 24 + i * 160, top: 456, width: 148, height: 62, borderRadius: 31, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700, background: i === 1 ? "#6DD6CB" : "#17222d", color: i === 1 ? "#0C161F" : "#c7d2db" }}>{l}</div>))}
      <div style={{ position: "absolute", left: 30, top: 540, width: 460, height: 150, borderRadius: 36, background: tapped ? "#F2B544" : "#6DD6CB", color: "#0C161F", transform: `scale(${1 - press * 0.05})`, boxShadow: press ? "none" : "0 8px 0 rgba(0,0,0,.35)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <div style={{ fontSize: 52, fontWeight: 800, letterSpacing: 1 }}>{tapped ? "FEEDING..." : "FEED NOW"}</div>
        <div style={{ fontSize: 24, fontWeight: 600, opacity: .75 }}>10 g  ·  5 screw turns</div>
        {ripple > 0 && ripple < 1 && <div style={{ position: "absolute", left: 230 - 260 * ripple, top: 75 - 260 * ripple, width: 520 * ripple, height: 520 * ripple, borderRadius: "50%", background: "rgba(255,255,255,.35)", opacity: 1 - ripple }} />}
      </div>
      <div style={{ ...card, top: 722, height: 96 }}>
        <div style={{ position: "absolute", left: 24, top: 14, fontSize: 22, color: "#9fb0bd" }}>{tapped ? "Motor" : "Last feed"}</div>
        <div style={{ position: "absolute", left: 24, top: 46, fontSize: 28, fontWeight: 700 }}>{tapped ? `Turn ${Math.min(5, turns).toFixed(1)} of 5` : "Waiting for a command"}</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 836, height: 2, background: "#17222d" }} />
      <Ico x={10} on label="Home" /><Ico x={190} label="Schedule" /><Ico x={370} label="Settings" />
    </div>
    {dotOn && <div style={{ position: "absolute", left: dotX - 38, top: dotY - 38, width: 76, height: 76, borderRadius: 38, background: "rgba(255,255,255,.55)", border: "3px solid rgba(255,255,255,.9)", boxShadow: "0 4px 18px rgba(0,0,0,.4)", transform: `scale(${1 - press * 0.25})` }} />}
  </>);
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
