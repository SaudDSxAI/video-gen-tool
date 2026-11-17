import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, CARD, DIM, ENT, FPS, INK, LINE, TEAL, TEAL_L, clamp, eb, eo, lerp, prog } from "./common";
import { FB, FM, FR, loadIdeasFonts } from "./fonts";

loadIdeasFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };

export const Paper: React.FC = () => <AbsoluteFill style={{ background: BG }} />;

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
export const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => (
  <svg width={1080} height={1920} style={{ ...FILL, opacity: o }}>{children}</svg>
);

/* ---------------- text ---------------- */
/** small spaced tag with a teal underline (top of every scene) */
export const Tag: React.FC<{ t: number; at: number; text: string; y?: number; x?: number; out?: number }> = ({ t, at, text, y = 190, x = 80, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 14}px)` }}>
      <div style={{ fontFamily: FM, fontWeight: 700, fontSize: 30, letterSpacing: 6, color: DIM }}>{text}</div>
      <div style={{ marginTop: 16, width: 84 * p, height: 5, borderRadius: 3, background: TEAL }} />
    </div>
  );
};
export const Big: React.FC<{ t: number; at: number; y: number; text: React.ReactNode; size?: number; color?: string; x?: number; w?: number; align?: "left" | "center" | "right"; out?: number; sub?: boolean }> = ({
  t, at, y, text, size = 100, color = INK, x = 80, w = 920, align = "left", out, sub,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 26}px)`, fontFamily: sub ? FM : FB, fontWeight: sub ? 700 : 800, fontSize: size, lineHeight: 1.04, color, whiteSpace: "pre-line", letterSpacing: sub ? 0 : -2 }}>{text}</div>
  );
};
export const Label: React.FC<{ t: number; at: number; x: number; y: number; text: string; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; out?: number }> = ({ t, at, x, y, text, size = 40, color = DIM, w = 500, align = "center", out }) => (
  <Big t={t} at={at} x={x} y={y} w={w} text={text} size={size} color={color} align={align} out={out} sub />
);
export const Accent: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ color: TEAL }}>{children}</span>;

/* ---------------- card ---------------- */
export const Box: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; r?: number; fill?: string; stroke?: string; sw?: number; out?: number; dash?: boolean; dy?: number; children?: React.ReactNode }> = ({
  t, at, x, y, w, h, r = 34, fill = CARD, stroke = LINE, sw = 3, out, dash, dy = 24, children,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * dy}px) scale(${0.96 + 0.04 * p})`, background: fill, border: `${sw}px ${dash ? "dashed" : "solid"} ${stroke}`, borderRadius: r, boxSizing: "border-box", boxShadow: "0 10px 0 rgba(15,42,43,0.05)" }}>{children}</div>
  );
};
/** grey skeleton text bars */
export const Bars: React.FC<{ x: number; y: number; w: number; rows?: number[]; color?: string; hgt?: number; gap?: number }> = ({ x, y, w, rows = [1, 0.8], color = LINE, hgt = 16, gap = 22 }) => (
  <>{rows.map((r, i) => <div key={i} style={{ position: "absolute", left: x, top: y + i * (hgt + gap), width: w * r, height: hgt, borderRadius: hgt / 2, background: color }} />)}</>
);

/* ---------------- icons ---------------- */
export const Bulb: React.FC<{ x: number; y: number; size: number; color?: string; sw?: number; o?: number; rays?: boolean; fill?: string }> = ({ x, y, size, color = TEAL, sw = 5, o = 1, rays = true, fill = "none" }) => (
  <svg style={{ position: "absolute", left: x, top: y, opacity: o }} width={size} height={size * 1.2} viewBox="-6 -30 132 160" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    <path d="M60 10 a40 40 0 0 0 -22 73 c6 5 8 10 8 18 h28 c0 -8 2 -13 8 -18 a40 40 0 0 0 -22 -73z" fill={fill} />
    <line x1="46" y1="112" x2="74" y2="112" /><line x1="50" y1="124" x2="70" y2="124" />
    {rays && <><line x1="60" y1="-14" x2="60" y2="-26" /><line x1="12" y1="6" x2="4" y2="-2" /><line x1="108" y1="6" x2="116" y2="-2" /></>}
  </svg>
);
export const CheckMark: React.FC<{ x: number; y: number; size: number; color?: string; sw?: number; p?: number }> = ({ x, y, size, color = TEAL, sw = 10, p = 1 }) => (
  <svg style={{ position: "absolute", left: x, top: y }} width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth={sw / (size / 40)} strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 21 L17 31 L34 10" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(p)} />
  </svg>
);
export const CrossMark: React.FC<{ x: number; y: number; size: number; color?: string; sw?: number; p?: number }> = ({ x, y, size, color = DIM, sw = 8, p = 1 }) => (
  <svg style={{ position: "absolute", left: x, top: y }} width={size} height={size} viewBox="0 0 40 40" fill="none" stroke={color} strokeWidth={sw / (size / 40)} strokeLinecap="round">
    <path d="M8 8 L32 32" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(p * 2)} />
    <path d="M32 8 L8 32" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(p * 2 - 1)} />
  </svg>
);
export const Person: React.FC<{ x: number; y: number; size: number; color?: string; fill?: string; o?: number }> = ({ x, y, size, color = INK, fill = "none", o = 1 }) => (
  <svg style={{ position: "absolute", left: x, top: y, opacity: o }} width={size} height={size * 1.3} viewBox="0 0 60 78" fill={fill} stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="30" cy="20" r="16" /><path d="M4 74 a26 26 0 0 1 52 0 z" />
  </svg>
);
export const Dot: React.FC<{ x: number; y: number; r: number; color?: string; o?: number; stroke?: string }> = ({ x, y, r, color = INK, o = 1, stroke }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: color, opacity: o, border: stroke ? `3px solid ${stroke}` : undefined, boxSizing: "border-box" }} />
);
/** strike line drawn left to right */
export const Strike: React.FC<{ t: number; at: number; x: number; y: number; w: number; color?: string; sw?: number }> = ({ t, at, x, y, w, color = TEAL, sw = 8 }) => {
  const p = eo(prog(t, at, at + 0.3));
  if (p <= 0) return null;
  return <div style={{ position: "absolute", left: x, top: y, width: w * p, height: sw, borderRadius: sw / 2, background: color, transform: "rotate(-3deg)", transformOrigin: "left center" }} />;
};
export const pulse = (t: number, a: number, d: number) => Math.sin(clamp((t - a) / d) * Math.PI);
export { eb, eo, prog, clamp, lerp, FR, FB, FM, TEAL_L };
