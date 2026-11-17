import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BODY, HEAD } from "./fonts";

export const FPS = 30;
export const BG = "#EEF1F5";
export const INK = "#0B1B3A";
export const BLUE = "#1F5DFF";
export const ORANGE = "#FF7A00";
export const RED = "#E8281E";
export const DIM = "#5B6B8C";
export const GREEN = "#12A150";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eo = (x: number) => 1 - Math.pow(1 - x, 3);
export const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const back = (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

export const useT = () => useCurrentFrame() / FPS;

/** soft background with slow drifting dots (parallax) */
export const Bg: React.FC = () => {
  const t = useT();
  const dots = Array.from({ length: 38 }, (_, i) => {
    const x = (i * 211) % 1080, sp = 12 + (i % 6) * 5, y = (((i * 389) % 1920) - t * sp + 3840) % 1920, r = 3 + (i % 4) * 1.5;
    return <circle key={i} cx={x} cy={y} r={r} fill={i % 4 === 0 ? ORANGE : BLUE} opacity={0.07 + (i % 5) * 0.025} />;
  });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 100% 60% at 50% 40%, #FFFFFF 0%, ${BG} 55%, #DCE3EE 100%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>{dots}</svg>
    </AbsoluteFill>
  );
};

/** scene wrapper: fades in/out over [a,b] seconds */
export const Scene: React.FC<{ t: number; a: number; b: number; children: React.ReactNode }> = ({ t, a, b, children }) => {
  const FD = 0.22;
  if (t < a - 0.02 || t > b + FD) return null;
  const o = Math.min(prog(t, a - 0.02, a + FD), 1 - prog(t, b, b + FD));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** photo card with 3D tilt. x,y = centre */
export const Card: React.FC<{ src: string; x: number; y: number; w: number; h?: number; rx?: number; ry?: number; rz?: number; s?: number; o?: number; r?: number; fit?: string; pos?: string; children?: React.ReactNode; z?: number }> = ({ src, x, y, w, h, rx = 0, ry = 0, rz = 0, s = 1, o = 1, r = 44, fit = "cover", pos = "center", children, z = 0 }) => {
  const hh = h ?? w;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - hh / 2, width: w, height: hh, perspective: 1800, opacity: o, zIndex: z }}>
      <div style={{ width: w, height: hh, transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`, transformStyle: "preserve-3d", position: "relative" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: r, overflow: "hidden", background: "#E9EDF3", boxShadow: `${-ry * 3}px ${28 + rx * 2}px 70px rgba(11,27,58,0.28), 0 6px 18px rgba(11,27,58,0.18)` }}>
          <Img src={staticFile(`ind/img/${src}.jpg`)} style={{ width: "100%", height: "100%", objectFit: fit as "cover", objectPosition: pos }} />
        </div>
        {children && <div style={{ position: "absolute", inset: 0, transform: "translateZ(30px)" }}>{children}</div>}
      </div>
    </div>
  );
};

/** big headline; words appear at given times */
export const Head: React.FC<{ t: number; words: { w: string; at: number; color?: string }[]; top?: number; size?: number; align?: "center" | "left" }> = ({ t, words, top = 130, size = 84, align = "center" }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top, textAlign: align, fontFamily: HEAD, fontWeight: 800, fontSize: size, lineHeight: 1.08, color: INK, letterSpacing: -1.5 }}>
    {words.map((x, i) => {
      const p = back(prog(t, x.at, x.at + 0.28));
      return (
        <span key={i} style={{ display: "inline-block", marginRight: size * 0.28, opacity: clamp(prog(t, x.at, x.at + 0.1)), transform: `translateY(${(1 - p) * 40}px) scale(${0.9 + 0.1 * p})`, color: x.color ?? INK }}>{x.w}</span>
      );
    })}
  </div>
);

export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; fill?: boolean; size?: number; to?: number }> = ({ t, at, x, y, text, color = BLUE, fill = false, size = 40, to }) => {
  const p = back(prog(t, at, at + 0.3));
  const out = to === undefined ? 1 : 1 - prog(t, to - 0.15, to);
  if (t < at || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${p})`, opacity: clamp(prog(t, at, at + 0.1)) * out, fontFamily: BODY, fontWeight: 700, fontSize: size, color: fill ? "#fff" : color, background: fill ? color : "#fff", border: `4px solid ${color}`, borderRadius: 60, padding: "8px 30px", whiteSpace: "nowrap", boxShadow: "0 10px 26px rgba(11,27,58,0.14)" }}>{text}</div>
  );
};

/** field arcs around a centre; flows with phase, colour flips with pol */
export const FieldArcs: React.FC<{ cx: number; cy: number; sx?: number; sy?: number; k?: number; phase: number; pol?: number; n?: number; w?: number }> = ({ cx, cy, sx = 1, sy = 1, k = 1, phase, pol = 1, n = 9, w = 7 }) => {
  const col = pol >= 0 ? BLUE : "#6A3DFF";
  const arcs: React.ReactNode[] = [];
  const rhos = [110, 200, 300];
  for (let a = 0; a < n; a++) {
    const ang = Math.PI + (a / (n - 1)) * Math.PI; // upper half: from left (π) to right (2π) around the centre
    rhos.forEach((rho, j) => {
      const r = rho * sx * k;
      const x0 = cx + Math.cos(ang) * r * 0.0;
      void x0;
    });
  }
  // simple, readable version: nested half-ellipses rising out of the centre, both sides
  [1, -1].forEach((side) => {
    rhos.forEach((rho, j) => {
      const rw = rho * sx * (0.55 + 0.45 * k), rh = rho * 1.15 * sy * k;
      const d = `M ${cx} ${cy} C ${cx + side * rw * 0.2} ${cy - rh * 1.25}, ${cx + side * rw * 1.6} ${cy - rh * 1.1}, ${cx + side * rw * 1.6} ${cy}`;
      const len = 2.2 * rw + rh;
      arcs.push(
        <g key={`${side}_${j}`}>
          <path d={d} fill="none" stroke="#fff" strokeWidth={w + 8} strokeLinecap="round" opacity={0.85} />
          <path d={d} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" opacity={0.75} />
          <path d={d} fill="none" stroke={col} strokeWidth={w + 14} strokeLinecap="round" strokeDasharray={`0.1 ${len / 5}`} strokeDashoffset={-phase * len * (side > 0 ? 1 : 1) - j * 30} opacity={0.95} />
        </g>,
      );
    });
  });
  return <g>{arcs}</g>;
};

/** moving dots on a polyline/ellipse-spiral */
export const spiralPt = (cx: number, cy: number, rx0: number, rx1: number, tilt: number, turns: number, u: number): [number, number] => {
  const a = u * turns * Math.PI * 2, r = lerp(rx0, rx1, u);
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * tilt];
};
export const Dots: React.FC<{ pts: (u: number) => [number, number]; n: number; phase: number; color?: string; r?: number; o?: number }> = ({ pts, n, phase, color = ORANGE, r = 11, o = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const u = (((i / n + phase) % 1) + 1) % 1, [x, y] = pts(u);
      return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={o} stroke="#fff" strokeWidth={3} />;
    })}
  </g>
);

/** sine wave drawn left->right (AC), or flat line (DC) */
export const Wave: React.FC<{ x: number; y: number; w: number; amp: number; cycles: number; draw: number; shift?: number; color?: string; flat?: number; sw?: number }> = ({ x, y, w, amp, cycles, draw, shift = 0, color = BLUE, flat = 0, sw = 9 }) => {
  const N = 160, pts: string[] = [];
  for (let i = 0; i <= N * draw; i++) {
    const u = i / N, px = x + u * w, sn = Math.sin((u * cycles + shift) * Math.PI * 2), rc = Math.abs(Math.sin((u * cycles + shift) * Math.PI)), py = y - amp * (flat <= 1 ? lerp(sn, rc, flat) : lerp(rc, 0.64, flat - 1));
    pts.push(`${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  return <path d={pts.join(" ")} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;
};

export const Battery: React.FC<{ x: number; y: number; w?: number; fill: number; color?: string; bolt?: boolean }> = ({ x, y, w = 260, fill, color = GREEN, bolt = true }) => {
  const h = w * 0.46;
  return (
    <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
      <rect width={w} height={h} rx={h * 0.22} fill="#fff" stroke={INK} strokeWidth={8} />
      <rect x={w + 4} y={h * 0.3} width={h * 0.14} height={h * 0.4} rx={5} fill={INK} />
      <rect x={12} y={12} width={(w - 24) * clamp(fill)} height={h - 24} rx={h * 0.14} fill={color} />
      {bolt && <path d={`M ${w * 0.54} ${h * 0.12} L ${w * 0.4} ${h * 0.55} L ${w * 0.5} ${h * 0.55} L ${w * 0.44} ${h * 0.9} L ${w * 0.62} ${h * 0.45} L ${w * 0.51} ${h * 0.45} Z`} fill="#fff" stroke={INK} strokeWidth={4} strokeLinejoin="round" />}
    </g>
  );
};

export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number; color?: string; w?: number }> = ({ x1, y1, x2, y2, p, color = INK, w = 8 }) => {
  if (p <= 0) return null;
  const ex = lerp(x1, x2, p), ey = lerp(y1, y2, p), a = Math.atan2(y2 - y1, x2 - x1), hs = 26;
  return (
    <g>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {p > 0.85 && <path d={`M ${x2} ${y2} L ${x2 - Math.cos(a - 0.5) * hs} ${y2 - Math.sin(a - 0.5) * hs} M ${x2} ${y2} L ${x2 - Math.cos(a + 0.5) * hs} ${y2 - Math.sin(a + 0.5) * hs}`} stroke={color} strokeWidth={w} strokeLinecap="round" fill="none" />}
    </g>
  );
};

/** label with a leader line to a point */
export const Tag: React.FC<{ t: number; at: number; x: number; y: number; tx: number; ty: number; text: string; color?: string }> = ({ t, at, x, y, tx, ty, text, color = INK }) => {
  const p = prog(t, at, at + 0.35);
  if (p <= 0) return null;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={tx} y1={ty} x2={lerp(tx, x, eo(p))} y2={lerp(ty, y, eo(p))} stroke={color} strokeWidth={5} strokeLinecap="round" />
        <circle cx={tx} cy={ty} r={11} fill={color} stroke="#fff" strokeWidth={4} />
      </svg>
      <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", opacity: p, fontFamily: BODY, fontWeight: 700, fontSize: 38, color: "#fff", background: color, borderRadius: 14, padding: "6px 22px", whiteSpace: "nowrap" }}>{text}</div>
    </>
  );
};

/** headline sequence: one line at a time, words pop in */
export type HItem = { text: string; from: number; to?: number; color?: string; size?: number; top?: number };
export const HeadSeq: React.FC<{ t: number; items: HItem[] }> = ({ t, items }) => (
  <>
    {items.map((it, i) => {
      if (t < it.from - 0.02) return null;
      const out = it.to === undefined ? 1 : 1 - prog(t, it.to - 0.12, it.to);
      if (out <= 0) return null;
      const ws_ = it.text.split(" ");
      return (
        <div key={i} style={{ opacity: out }}>
          <Head t={t} top={it.top ?? 120} size={it.size ?? 80} words={ws_.map((x, j) => ({ w: x, at: it.from + j * 0.08, color: it.color }))} />
        </div>
      );
    })}
  </>
);

/** label with leader line, drawn in image coordinates of a card overlay (k = card width / 1024) */
export const TagI: React.FC<{ t: number; at: number; x: number; y: number; tx: number; ty: number; text: string; k: number; color?: string }> = ({ t, at, x, y, tx, ty, text, k, color = INK }) => {
  const p = prog(t, at, at + 0.35);
  if (p <= 0) return null;
  const fs = 40 / k, padX = 22 / k, hh = 64 / k, ww = text.length * fs * 0.6 + padX * 2;
  const e = eo(p);
  return (
    <g opacity={p}>
      <line x1={tx} y1={ty} x2={lerp(tx, x, e)} y2={lerp(ty, y, e)} stroke={color} strokeWidth={5 / k} strokeLinecap="round" />
      <circle cx={tx} cy={ty} r={11 / k} fill={color} stroke="#fff" strokeWidth={4 / k} />
      <g transform={`translate(${x} ${y}) scale(${0.85 + 0.15 * e})`}>
        <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={14 / k} fill={color} />
        <text x={0} y={fs * 0.36} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={fs} fill="#fff">{text}</text>
      </g>
    </g>
  );
};

export const cardGeo = (cx: number, cy: number, wd: number) => ({ k: wd / 1024, P: (px: number, py: number): [number, number] => [cx - wd / 2 + (px * wd) / 1024, cy - wd / 2 + (py * wd) / 1024] });

export const Ov: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 1024 1024" width="100%" height="100%" style={{ overflow: "visible", position: "absolute", left: 0, top: 0 }}>{children}</svg>
);
export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{children}</svg>
);
