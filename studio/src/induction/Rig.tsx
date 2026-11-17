import React from "react";
import { COPPER, DIM, FPS, GLOW, INK, BG, BG2, NORTH, SOUTH, FIELD, clamp, eio, lerp, prog } from "./common";
import { CoilBack, CoilFront, Dial, Magnet, Pt, route } from "./Parts";

/* keyframe track: starts at init, goes to each segment's value between a and b */
export type Seg = { a: number; b: number; to: number };
export const track = (t: number, init: number, segs: Seg[]) => {
  let v = init;
  for (const s of segs) {
    if (t >= s.b) { v = s.to; continue; }
    if (t > s.a) return lerp(v, s.to, eio(prog(t, s.a, s.b)));
    return v;
  }
  return v;
};

/** numeric integral of fn from `from`, one value per frame (for phases / flowing dots) */
export const integ = (fn: (t: number) => number, from: number, to: number) => {
  const f0 = Math.floor(from * FPS), f1 = Math.ceil(to * FPS) + 2;
  const a: number[] = [0];
  for (let f = f0 + 1; f <= f1; f++) a.push(a[a.length - 1] + fn(f / FPS) / FPS);
  return (t: number) => { const x = clamp(t * FPS - f0, 0, f1 - f0 - 1), i = Math.floor(x); return lerp(a[i], a[Math.min(i + 1, a.length - 1)], x - i); };
};

/* ---------- physics-driven rig: needle follows the RELATIVE speed of magnet and coil (Faraday) ---------- */
export type RigSpec = { m: (t: number) => number; c?: (t: number) => number; gain?: (t: number) => number; from: number; to: number };
export type Rig = { needleAt: (t: number) => number; cumAt: (t: number) => number; mAt: (t: number) => number; cAt: (t: number) => number };
export const makeRig = (s: RigSpec): Rig => {
  const cAt = s.c ?? (() => 540);
  const g = s.gain ?? (() => 0.55);
  const rel = (x: number) => s.m(x) - cAt(x);
  const raw = (t: number) => {
    const h = 0.03;
    const v = (rel(t + h) - rel(t - h)) / (2 * h);
    return v * 0.0054 * g(t) * Math.exp(-Math.pow(rel(t) / 260, 2));
  };
  const needleAt = (t: number) => {
    let a = 0, ws = 0;
    for (let j = 0; j < 12; j++) { const q = Math.exp(-j * 0.28); a += raw(t - j * 0.04) * q; ws += q; }
    return Math.tanh(a / ws);
  };
  return { needleAt, cumAt: integ(needleAt, s.from - 0.6, s.to + 0.6), mAt: s.m, cAt };
};

/* ---------- wires + dots + meter (shared) ---------- */
export const DX = 540, DY = 1330, DR = 150;
export const Circuit: React.FC<{ cl: number; cr: number; cb: number; nd: number; cum: number; dialLabel?: string; hideCoilSpan?: boolean }> = ({ cl, cr, cb, nd, cum, dialLabel = "meter" }) => {
  const left: Pt[] = [[DX - 150, DY], [DX - 150, 1100], [cl, 1100], [cl, cb]];
  const mid: Pt[] = [[cl, cb], [cr, cb]];
  const right: Pt[] = [[cr, cb], [cr, 1160], [DX + 150, 1160], [DX + 150, DY]];
  const loop = route([...left, ...mid.slice(1), ...right.slice(1), [DX - 150, DY]]);
  const lenL = route(left).total, lenM = route(mid).total, lenR = route(right).total;
  const phase = cum * 380;
  const dots: Pt[] = [];
  for (let i = 0; i < Math.floor(loop.total / 64); i++) {
    const s = i * 64 + phase, d = ((s % loop.total) + loop.total) % loop.total;
    if (d > lenL && d < lenL + lenM) continue;
    if (d > lenL + lenM + lenR) continue;
    dots.push(loop.at(s));
  }
  const dotO = clamp(Math.abs(nd) * 9);
  return (
    <g>
      <g fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round"><path d={route(left).d} /><path d={route(right).d} /></g>
      <g opacity={dotO}>{dots.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r={20} fill={GLOW} opacity={0.28} /><circle cx={p[0]} cy={p[1]} r={10} fill={GLOW} /></g>)}</g>
      <Dial cx={DX} cy={DY} r={DR} v={nd} label={dialLabel} />
    </g>
  );
};

/* ---------- coil + magnet + meter ---------- */
export const RigView: React.FC<{
  rig: Rig; t: number; x?: number; y?: number; s?: number; cy?: number; loops?: number; ry?: number; cl?: number;
  strength?: number; mh?: number; opacity?: number; dialLabel?: string; magnet?: boolean; chevrons?: boolean;
}> = ({ rig, t, x = 0, y = 0, s = 1, cy = 760, loops = 9, ry = 112, cl = 340, strength = 1, mh = 100, opacity = 1, dialLabel, magnet = true, chevrons = true }) => {
  const m = rig.mAt(t), c = rig.cAt(t), nd = rig.needleAt(t);
  const L = c - cl / 2, R = c + cl / 2, cb = cy + ry;
  const vm = (rig.mAt(t + 0.05) - rig.mAt(t - 0.05)) / 0.1;
  const a = clamp(Math.abs(vm) / 140);
  const dir = Math.sign(vm || 1);
  const halo = clamp(Math.abs(nd) * 1.2);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity }}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={c} cy={cy} rx={cl / 2 + 70} ry={ry + 70} fill={COPPER} opacity={0.13 * halo} />
        <Circuit cl={L} cr={R} cb={cb} nd={nd} cum={rig.cumAt(t)} dialLabel={dialLabel} />
        <CoilBack cx={c} cy={cy} len={cl} ry={ry} n={Math.max(2, Math.round(loops))} />
        {magnet && <Magnet cx={m} cy={cy} w={300} h={mh} strength={strength} />}
        <CoilFront cx={c} cy={cy} len={cl} ry={ry} n={Math.max(2, Math.round(loops))} />
        {magnet && chevrons && a > 0.05 && (
          <g opacity={a} transform={`translate(${m} ${cy - 215})`}>
            {[0, 1, 2].map((i) => <path key={i} d={`M ${dir * (i * 36 - 30)} -26 l ${dir * 22} 26 l ${dir * -22} 26`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />)}
          </g>
        )}
      </g>
    </svg>
  );
};

/* ---------- spinning magnet inside a coil (generator idea) ---------- */
export const SpinView: React.FC<{ t: number; ang: number; nd: number; cum: number; opacity?: number; dialLabel?: string }> = ({ t, ang, nd, cum, opacity = 1, dialLabel }) => {
  void t;
  const cy = 700, ry = 175, cl = 360;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity }}>
      <ellipse cx={540} cy={cy} rx={cl / 2 + 80} ry={ry + 70} fill={COPPER} opacity={0.13 * clamp(Math.abs(nd) * 1.2)} />
      <Circuit cl={540 - cl / 2} cr={540 + cl / 2} cb={cy + ry} nd={nd} cum={cum} dialLabel={dialLabel} />
      <CoilBack cx={540} cy={cy} len={cl} ry={ry} n={8} />
      <Magnet cx={540} cy={cy} w={300} h={90} showField={false} label={false} rot={ang} />
      <CoilFront cx={540} cy={cy} len={cl} ry={ry} n={8} />
      <circle cx={540} cy={cy} r={12} fill={INK} />
    </svg>
  );
};

/* ---------- generator icon: still ring of copper coils + spinning magnet ---------- */
export const GenIcon: React.FC<{ cx: number; cy: number; r: number; ang: number; glow?: number }> = ({ cx, cy, r, ang, glow = 0 }) => {
  const arc = (a0: number, a1: number, rr: number) => {
    const p = (a: number) => `${cx + rr * Math.cos((a * Math.PI) / 180)} ${cy + rr * Math.sin((a * Math.PI) / 180)}`;
    return `M ${p(a0)} A ${rr} ${rr} 0 0 1 ${p(a1)}`;
  };
  return (
    <g>
      {glow > 0.02 && <circle cx={cx} cy={cy} r={r + 40} fill={COPPER} opacity={0.16 * glow} />}
      <circle cx={cx} cy={cy} r={r} fill={BG} stroke={INK} strokeWidth={9} />
      {[0, 90, 180, 270].map((a) => <path key={a} d={arc(a - 26, a + 26, r - 24)} fill="none" stroke={COPPER} strokeWidth={26} strokeLinecap="round" />)}
      <Magnet cx={cx} cy={cy} w={r * 1.05} h={r * 0.36} showField={false} label={false} rot={ang} />
      <circle cx={cx} cy={cy} r={9} fill={INK} />
    </g>
  );
};

/* ---------- turbine wheel (blades) ---------- */
export const Turbine: React.FC<{ cx: number; cy: number; r: number; ang: number }> = ({ cx, cy, r, ang }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={BG} stroke={INK} strokeWidth={9} />
    <g transform={`translate(${cx} ${cy}) rotate(${ang})`}>
      {Array.from({ length: 8 }).map((_, i) => (
        <path key={i} transform={`rotate(${i * 45})`} d={`M 0 0 C ${r * 0.18} ${-r * 0.2}, ${r * 0.34} ${-r * 0.62}, ${r * 0.06} ${-r * 0.88} C ${-r * 0.1} ${-r * 0.6}, ${-r * 0.1} ${-r * 0.3}, 0 0 Z`} fill={SOUTH} fillOpacity={0.55} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      ))}
      <circle r={r * 0.12} fill={INK} />
    </g>
  </g>
);

/* ---------- small helpers ---------- */
export const Pop: React.FC<{ t: number; at: number; out?: number; dy?: number; children: React.ReactNode }> = ({ t, at, out, dy = 30, children }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = clamp((t - at) / 0.3);
  const e = 1 - Math.pow(1 - p, 3);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.22) : 1;
  return <g opacity={e * o} transform={`translate(0 ${(1 - e) * dy})`}>{children}</g>;
};

export { FIELD, NORTH, SOUTH, DIM, BG2 };
