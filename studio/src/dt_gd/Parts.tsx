import React from "react";
import { useCurrentFrame } from "remotion";
import { C, FPS, clamp, lerp, eo, eb, prog, H, W } from "./common";
import { FONT } from "./fonts";

export const useT = () => useCurrentFrame() / FPS;
export const SH = (n = 8) => `${n}px ${n}px 0 ${C.ink}`;
export const FF: React.CSSProperties = { fontFamily: FONT };

/* ---------- surfaces (the loss "hill") ---------- */
export type Fn = (x: number, y: number) => number;
export const F_BOWL: Fn = (x, y) => x * x + y * y + 0.07 * Math.sin(3.6 * x + 0.5) * Math.cos(3.6 * y);
export const F_BUMPY: Fn = (x, y) => 0.5 * (x * x + y * y) + 0.3 * Math.sin(3.4 * x + 0.4) * Math.cos(3.1 * y - 0.3) + 0.1 * Math.sin(6 * x) * Math.sin(5 * y);

export const grad = (f: Fn, x: number, y: number): [number, number] => {
  const h = 1e-5;
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
};
export const gdPath = (f: Fn, x0: number, y0: number, lr: number, n: number): [number, number][] => {
  const pts: [number, number][] = [[x0, y0]];
  let x = x0, y = y0;
  for (let i = 0; i < n; i++) { const [gx, gy] = grad(f, x, y); x -= lr * gx; y -= lr * gy; pts.push([x, y]); }
  return pts;
};

export type Cam = { cx: number; cy: number; S: number; rot: number; k: number; zs: number; grow: number; z0: number; fmax: number };
export const proj = (cam: Cam, f: Fn, x: number, y: number, lift = 0): [number, number, number] => {
  const c = Math.cos(cam.rot), s = Math.sin(cam.rot);
  const a = x * c - y * s, b = x * s + y * c;
  const z = (f(x, y) - cam.z0) * cam.grow + lift;
  return [cam.cx + a * cam.S, cam.cy + b * cam.k * cam.S - z * cam.zs, b];
};
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;

export const Surface: React.FC<{ cam: Cam; f: Fn; R?: number; Sg?: number; opacity?: number }> = ({ cam, f, R = 20, Sg = 44, opacity = 1 }) => {
  const quads: { pts: [number, number][]; d: number; z: number }[] = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < Sg; j++) {
    const r0 = (i + 0.0001) / R, r1 = (i + 1) / R, t0 = (2 * Math.PI * j) / Sg, t1 = (2 * Math.PI * (j + 1)) / Sg;
    const P = [[r0, t0], [r1, t0], [r1, t1], [r0, t1]].map(([r, t]) => proj(cam, f, r * Math.cos(t), r * Math.sin(t)));
    const rm = (r0 + r1) / 2, tm = (t0 + t1) / 2;
    quads.push({ pts: P.map((p) => [p[0], p[1]] as [number, number]), d: P.reduce((a, p) => a + p[2], 0) / 4, z: f(rm * Math.cos(tm), rm * Math.sin(tm)) });
  }
  quads.sort((a, b) => a.d - b.d);
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity }}>
      {quads.map((q, i) => (
        <polygon key={i} points={q.pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} fill={mix([255, 196, 0], [255, 244, 200], clamp((q.z - 0) / cam.fmax))} stroke="#000" strokeWidth={1.3} strokeLinejoin="round" />
      ))}
    </svg>
  );
};

/** ball glyph (svg group) */
export const BallG: React.FC<{ x: number; y: number; r?: number; spin?: number }> = ({ x, y, r = 46, spin = 0 }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cx={0} cy={r * 0.95} rx={r * 0.8} ry={r * 0.22} fill="rgba(0,0,0,0.18)" />
    <circle cx={0} cy={0} r={r} fill="#fff" stroke="#000" strokeWidth={r * 0.22} />
    <circle cx={0} cy={0} r={r * 0.74} fill={C.yellow} />
    <g transform={`rotate(${spin})`}><ellipse cx={-r * 0.25} cy={-r * 0.3} rx={r * 0.26} ry={r * 0.15} fill="#fff" opacity={0.85} transform="rotate(-30)" /></g>
  </g>
);

/* ---------- small UI pieces ---------- */
export const Card: React.FC<{ children?: React.ReactNode; style?: React.CSSProperties; bg?: string; sh?: number }> = ({ children, style, bg = "#fff", sh = 8 }) => (
  <div style={{ background: bg, border: `6px solid ${C.ink}`, borderRadius: 26, boxShadow: SH(sh), ...FF, ...style }}>{children}</div>
);
export const Tag: React.FC<{ children: React.ReactNode; bg?: string; fg?: string; size?: number; rot?: number; style?: React.CSSProperties }> = ({ children, bg = C.orange, fg = "#fff", size = 44, rot = 0, style }) => (
  <div style={{ display: "inline-block", background: bg, color: fg, fontWeight: 700, fontSize: size, padding: "6px 22px", borderRadius: 14, whiteSpace: "nowrap", transform: `rotate(${rot}deg)`, ...FF, ...style }}>{children}</div>
);

/** pop-in wrapper, optional fade out */
export const Pop: React.FC<{ t: number; a: number; o0?: number; o1?: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({ t, a, o0, o1, children, style, from = 0.85 }) => {
  const p = eb(prog(t, a, a + 0.38));
  const out = o0 !== undefined && o1 !== undefined ? 1 - prog(t, o0, o1) : 1;
  const o = clamp(prog(t, a, a + 0.16)) * out;
  if (o <= 0.001) return null;
  return <div style={{ position: "absolute", opacity: o, transform: `scale(${lerp(from, 1, p)})`, transformOrigin: "50% 50%", ...style }}>{children}</div>;
};

/** radial sparks, svg group at (x,y), age in seconds since trigger */
export const Sparks: React.FC<{ x: number; y: number; age: number; n?: number; len?: number; color?: string; seed?: number }> = ({ x, y, age, n = 12, len = 110, color = C.orange, seed = 0 }) => {
  if (age < 0 || age > 0.7) return null;
  const p = eo(age / 0.7);
  return (
    <g transform={`translate(${x},${y})`} opacity={1 - age / 0.7}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + seed;
        const r0 = len * 0.25 * p + 10, r1 = len * p + 14;
        return <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1} stroke={i % 2 ? C.ink : color} strokeWidth={8} strokeLinecap="round" />;
      })}
    </g>
  );
};
export const Ring: React.FC<{ x: number; y: number; age: number; color?: string; max?: number }> = ({ x, y, age, color = C.yellow, max = 220 }) => {
  if (age < 0 || age > 0.8) return null;
  const p = eo(age / 0.8);
  return <circle cx={x} cy={y} r={20 + max * p} fill="none" stroke={color} strokeWidth={14 * (1 - p) + 2} opacity={1 - p} />;
};

/** stretchy 3D-extruded word: letters pop with rubber stretch, staggered */
export const RubberWord: React.FC<{ text: string; t: number; a: number; size: number; stagger?: number; extrude?: boolean; color?: string; style?: React.CSSProperties }> = ({ text, t, a, size, stagger = 0.045, extrude = true, color = C.ink, style }) => {
  const sh = extrude ? Array.from({ length: 8 }, (_, i) => `${(i + 1) * 2}px ${(i + 1) * 2}px 0 ${C.yellow}`).concat([`18px 18px 0 ${C.ink}`]).join(",") : undefined;
  return (
    <div style={{ display: "flex", justifyContent: "center", ...FF, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: -2, color, textShadow: sh, ...style }}>
      {[...text].map((ch, i) => {
        const s = t - (a + i * stagger);
        const p = clamp(s / 0.55);
        const sx = s < 0 ? 0 : 1 + (1 - p) * 1.6 * Math.cos(p * 9) * Math.exp(-p * 3);
        const sy = s < 0 ? 0 : 1 - (1 - p) * 0.55 * Math.cos(p * 9) * Math.exp(-p * 3);
        const dy = s < 0 ? -80 : -(1 - eo(p)) * 80;
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${dy}px) scale(${Math.max(0.001, sx)}, ${Math.max(0.001, sy)})`, transformOrigin: "50% 100%", opacity: s < 0 ? 0 : 1 }}>{ch}</span>;
      })}
    </div>
  );
};

/** number with live count between a and b */
export const fmt = (v: number, d = 2) => v.toFixed(d).replace(/^-/, "−");
