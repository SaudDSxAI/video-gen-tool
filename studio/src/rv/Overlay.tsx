import React from "react";
import { AbsoluteFill } from "remotion";
import { Pal } from "./palettes";
import { FONT } from "./fonts";
import { B, END, W, clamp, eb, eio, eo, prog, w } from "./common";
import { MAPPTS, OBST, PATH, PATH_LEN, castRay, pathAt } from "./Room";

const dim = "#9AA6B2";

export const Chip: React.FC<{ pal: Pal; t: number; a: number; b: number; title: string; sub?: string; y?: number }> = ({ pal, t, a, b, title, sub, y = 170 }) => {
  const pin = eb(prog(t, a, a + 0.32)), pout = prog(t, b - 0.25, b);
  const o = pin * (1 - pout);
  if (o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${(1 - pin) * -30}px) scale(${0.92 + 0.08 * pin})` }}>
      <div style={{ background: "rgba(11,15,21,0.82)", borderLeft: `10px solid ${pal.accent}`, borderRadius: 14, padding: "20px 40px 20px 32px", boxShadow: "0 10px 40px rgba(0,0,0,0.45)" }}>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 70, letterSpacing: 2, color: "#F2F5F7", textTransform: "uppercase", lineHeight: 1.05 }}>{title}</div>
        {sub && <div style={{ fontFamily: FONT, fontWeight: 600, fontSize: 38, color: pal.accent, marginTop: 6 }}>{sub}</div>}
      </div>
    </div>
  );
};

const px = (x: number, S: number) => ((x + 6.3) / 12.6) * S;

type MapMode = "map" | "drift" | "fix" | "clean";
const GN = 30;
const CELL_U: number[] = (() => {
  const a: number[] = [];
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const x = -6 + (i + 0.5) * (12 / GN), z = -6 + (j + 0.5) * (12 / GN); let u = 2;
    if (!Object.values(OBST).some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)) for (let k = 0; k < PATH.length; k += 2) { if (Math.hypot(PATH[k].x - x, PATH[k].z - z) < 0.6) { u = PATH[k].d / PATH_LEN; break; } }
    a.push(u);
  }
  return a;
})();

export const MiniMap: React.FC<{ pal: Pal; size: number; mode: MapMode; t: number; k: number; u?: number }> = ({ pal, size: S, mode, t, k, u = 0 }) => {
  const rect = (r: { x0: number; x1: number; z0: number; z1: number }, key: string) => (
    <rect key={key} x={px(r.x0, S)} y={px(r.z0, S)} width={px(r.x1, S) - px(r.x0, S)} height={px(r.z1, S) - px(r.z0, S)} fill="none" stroke={pal.hi} strokeWidth={3} opacity={0.9} />
  );
  const home = pathAt(0); const L = PATH_LEN;
  const idxFor = (uu: number) => PATH.findIndex((q) => q.d / L >= uu);
  let body: React.ReactNode = null;
  if (mode === "map" || mode === "fix") {
    body = MAPPTS.filter((_, i) => i % 2 === 0).map((q, i) => <circle key={i} cx={px(q.x, S)} cy={px(q.z, S)} r={3.2} fill={pal.hi} opacity={0.85} />);
  }
  let extra: React.ReactNode = null;
  if (mode === "map") {
    const pr = (Math.sin(t * 5) + 1) / 2;
    extra = (<g>
      <circle cx={px(home.x, S)} cy={px(home.z, S)} r={14 + pr * 14} fill="none" stroke={pal.accent} strokeWidth={4} opacity={0.8 - pr * 0.5} />
      <circle cx={px(home.x, S)} cy={px(home.z, S)} r={11} fill={pal.accent} />
      <text x={px(home.x, S) + 34} y={px(home.z, S) + 14} fontFamily={FONT} fontWeight={800} fontSize={64} fill="#F2F5F7">?</text>
    </g>);
  }
  if (mode === "drift") {
    const upto = idxFor(0.04 + 0.26 * k); const n = upto < 0 ? PATH.length - 1 : upto;
    const tru: string[] = [], est: string[] = [];
    for (let i = 0; i <= n; i += 3) {
      const q = PATH[i]; const f = q.d / L / 0.3; const ex = 1.5 * f * f + 0.15 * Math.sin(i * 0.3), ez = -1.1 * f * f;
      tru.push(`${px(q.x, S)},${px(q.z, S)}`); est.push(`${px(q.x + ex, S)},${px(q.z + ez, S)}`);
    }
    const q = PATH[n]; const f = q.d / L / 0.3; const ex = 1.5 * f * f, ez = -1.1 * f * f;
    extra = (<g>
      <polyline points={tru.join(" ")} fill="none" stroke={pal.accent} strokeWidth={6} strokeLinejoin="round" />
      <polyline points={est.join(" ")} fill="none" stroke={pal.hi} strokeWidth={6} strokeDasharray="14 10" strokeLinejoin="round" />
      <line x1={px(q.x, S)} y1={px(q.z, S)} x2={px(q.x + ex, S)} y2={px(q.z + ez, S)} stroke="#fff" strokeWidth={3} strokeDasharray="4 6" />
      <circle cx={px(q.x, S)} cy={px(q.z, S)} r={13} fill={pal.accent} />
      <circle cx={px(q.x + ex, S)} cy={px(q.z + ez, S)} r={13} fill={pal.hi} />
    </g>);
  }
  if (mode === "fix") {
    const rp = pathAt(0.2);
    const errMax = { x: 1.3, z: -0.9 }; const e = 1 - eio(k);
    const scan: React.ReactNode[] = [];
    for (let r = 0; r < 72; r++) { const ang = (r / 72) * Math.PI * 2; const d = castRay(rp.x, rp.z, ang); if (d < 10.5) scan.push(<circle key={r} cx={px(rp.x + Math.sin(ang) * d + errMax.x * e, S)} cy={px(rp.z + Math.cos(ang) * d + errMax.z * e, S)} r={5.5} fill={pal.accent} />); }
    extra = (<g>{scan}
      <circle cx={px(rp.x + errMax.x * e, S)} cy={px(rp.z + errMax.z * e, S)} r={15} fill="#fff" stroke={pal.accent} strokeWidth={5} />
      {e < 0.04 && <text x={S / 2} y={S - 26} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={72} fill={pal.accent}>MATCH ✓</text>}
    </g>);
  }
  if (mode === "clean") {
    body = CELL_U.map((cu, n) => {
      const i = n % GN, j = Math.floor(n / GN); const cs = S / GN * (12 / 12.6); const on = cu <= u;
      return <rect key={n} x={px(-6 + i * (12 / GN), S)} y={px(-6 + j * (12 / GN), S)} width={cs - 1} height={cs - 1} fill={cu > 1.5 ? "none" : on ? pal.accent : "#1a2230"} opacity={cu > 1.5 ? 0 : on ? 0.9 : 0.8} />;
    });
    const q = pathAt(u);
    extra = <circle cx={px(q.x, S)} cy={px(q.z, S)} r={13} fill="#fff" stroke={pal.hi} strokeWidth={5} />;
  }
  return (
    <svg width={S} height={S} style={{ background: "rgba(11,15,21,0.9)", borderRadius: 24, border: `4px solid ${pal.floorLine}`, boxShadow: "0 20px 70px rgba(0,0,0,0.6)" }}>
      <rect x={px(-6, S)} y={px(-6, S)} width={px(6, S) - px(-6, S)} height={px(6, S) - px(-6, S)} fill="none" stroke="#3b4658" strokeWidth={4} />
      {Object.entries(OBST).map(([n, r]) => rect(r, n))}
      {body}{extra}
    </svg>
  );
};

export const Battery: React.FC<{ pal: Pal; level: number; t: number; charging?: boolean; low?: boolean; y?: number }> = ({ pal, level, t, charging, low, y = 1500 }) => {
  const blink = low ? (Math.floor(t * 3) % 2 ? 1 : 0.35) : 1;
  const col = charging ? pal.accent : low ? pal.hi : "#cfd6de";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", alignItems: "center", gap: 28, opacity: blink }}>
      <div style={{ position: "relative", width: 300, height: 130, border: `10px solid ${col}`, borderRadius: 24, padding: 8, background: "rgba(11,15,21,0.8)" }}>
        <div style={{ width: `${clamp(level) * 100}%`, height: "100%", background: col, borderRadius: 10 }} />
        <div style={{ position: "absolute", right: -30, top: 36, width: 18, height: 44, background: col, borderRadius: 6 }} />
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 80, color: col, minWidth: 190 }}>{charging ? "⚡ " : ""}{Math.round(clamp(level) * 100)}%</div>
    </div>
  );
};

export const WheelCounter: React.FC<{ pal: Pal; ticks: number; frac: number }> = ({ pal, ticks, frac }) => (
  <div style={{ position: "absolute", left: 70, right: 70, top: 1380, background: "rgba(11,15,21,0.85)", borderRadius: 24, padding: "28px 36px", borderLeft: `10px solid ${pal.accent}`, fontFamily: FONT }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <div style={{ color: dim, fontWeight: 600, fontSize: 36, letterSpacing: 2 }}>WHEEL CLICKS</div>
      <div style={{ color: "#F2F5F7", fontWeight: 800, fontSize: 96 }}>{String(ticks).padStart(3, "0")}</div>
    </div>
    <div style={{ marginTop: 14, color: dim, fontWeight: 600, fontSize: 34, letterSpacing: 2 }}>DISTANCE MOVED</div>
    <div style={{ marginTop: 10, height: 30, background: "#202a38", borderRadius: 15, overflow: "hidden" }}><div style={{ width: `${clamp(frac) * 100}%`, height: "100%", background: pal.accent }} /></div>
  </div>
);
