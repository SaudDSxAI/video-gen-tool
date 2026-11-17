import React from "react";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => 1 - Math.pow(1 - clamp(p), 3);
const INK = "#1B1A17", ORG = "#FF6B35";
export const HelixDefs: React.FC = () => (
  <>
    <radialGradient id="sph" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#77705F" /><stop offset="100%" stopColor="#1B1A17" /></radialGradient>
    <radialGradient id="sphB" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#D6CCB6" /><stop offset="100%" stopColor="#8E8470" /></radialGradient>
    <radialGradient id="sphO" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#FFA77C" /><stop offset="100%" stopColor="#D84A14" /></radialGradient>
    <radialGradient id="sphOB" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#FFD2B8" /><stop offset="100%" stopColor="#E8956C" /></radialGradient>
  </>
);
/* 3D DNA helix. cx = centre x, y0 = top y, N rungs, sp = spacing, R = radius, k = sphere scale, t = time (s), t0 = reveal start. */
export const Helix3D: React.FC<{ cx: number; y0: number; N: number; sp: number; R: number; k?: number; t: number; t0?: number; tilt?: number }> = ({ cx, y0, N, sp, R, k = 1, t, t0 = 0, tilt = -8 }) => {
  type It = { k: number; el: React.ReactNode };
  const items: It[] = [], P: any[] = [];
  for (let i = 0; i < N; i++) {
    const y = y0 + i * sp, ph = i * 0.45 + t * 1.3, s = Math.sin(ph), d = Math.cos(ph);
    const vis = eo(prog(t, t0 + 0.02 + i * 0.012, t0 + 0.45 + i * 0.012));
    P.push({ x1: cx + R * s * vis, x2: cx - R * s * vis, y, d, sc1: 1 + 0.25 * d, sc2: 1 - 0.25 * d, vis });
  }
  P.forEach((p, i) => {
    if (p.vis <= 0.01) return;
    const sh1 = (p.d + 1) / 2, sh2 = (1 - p.d) / 2, rw = (6 + 4 * (1 - Math.abs(p.d))) * k;
    items.push({ k: 0, el: (
      <g key={"r" + i} opacity={0.75 + 0.2 * (1 - Math.abs(p.d))}>
        <line x1={p.x1} y1={p.y} x2={cx} y2={p.y} stroke={INK} strokeWidth={rw} strokeLinecap="round" />
        <line x1={cx} y1={p.y} x2={p.x2} y2={p.y} stroke={ORG} strokeWidth={rw} strokeLinecap="round" />
      </g>) });
    items.push({ k: p.d, el: <g key={"s1" + i} transform={`translate(${p.x1},${p.y}) scale(${p.sc1 * k})`}><circle r={14} fill={p.d > 0 ? "url(#sph)" : "url(#sphB)"} /><circle cx={-4} cy={-5} r={3.5} fill="#fff" opacity={0.55 * sh1} /></g> });
    items.push({ k: -p.d, el: <g key={"s2" + i} transform={`translate(${p.x2},${p.y}) scale(${p.sc2 * k})`}><circle r={14} fill={p.d < 0 ? "url(#sphO)" : "url(#sphOB)"} /><circle cx={-4} cy={-5} r={3.5} fill="#fff" opacity={0.55 * sh2} /></g> });
    if (i > 0 && P[i - 1].vis > 0.01) {
      const q = P[i - 1];
      items.push({ k: (p.d + q.d) / 2 - 0.01, el: <line key={"b1" + i} x1={q.x1} y1={q.y} x2={p.x1} y2={p.y} stroke={INK} strokeWidth={7 * k * (p.sc1 + q.sc1) / 2} strokeLinecap="round" opacity={0.35 + 0.65 * (sh1 + (q.d + 1) / 2) / 2} /> });
      items.push({ k: -(p.d + q.d) / 2 - 0.01, el: <line key={"b2" + i} x1={q.x2} y1={q.y} x2={p.x2} y2={p.y} stroke={ORG} strokeWidth={7 * k * (p.sc2 + q.sc2) / 2} strokeLinecap="round" opacity={0.35 + 0.65 * (sh2 + (1 - q.d) / 2) / 2} /> });
    }
  });
  items.sort((a, b) => a.k - b.k);
  return <g transform={`rotate(${tilt} ${cx} ${y0 + (N * sp) / 2})`}>{items.map((it) => it.el)}</g>;
};
