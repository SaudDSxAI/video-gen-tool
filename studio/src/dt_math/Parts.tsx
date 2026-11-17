import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BG, CARD, ENT, FPS, INK, SOFT, VIOLET, clamp, eb, eo, lerp, prog } from "./common";
import { PB, PM, loadMathFonts } from "./fonts";

loadMathFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
export type Pt = [number, number];

/* ---------------- background: soft lilac with a few big quiet blobs ---------------- */
export const Paper: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <svg width={1080} height={1920} style={FILL}>
      <circle cx={-80} cy={260} r={330} fill={SOFT} opacity={0.55} />
      <circle cx={1160} cy={1580} r={420} fill={SOFT} opacity={0.5} />
      <circle cx={980} cy={90} r={150} fill="#fff" opacity={0.5} />
    </svg>
  </AbsoluteFill>
);

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};
export const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => <svg width={1080} height={1920} style={{ ...FILL, opacity: o }}>{children}</svg>;

/* ---------------- text ---------------- */
export const Big: React.FC<{ t: number; at: number; y: number; text: React.ReactNode; size?: number; color?: string; x?: number; w?: number; align?: "left" | "center" | "right"; out?: number; sub?: boolean }> = ({
  t, at, y, text, size = 110, color = INK, x = 0, w = 1080, align = "center", out, sub,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 26}px)`, fontFamily: sub ? PM : PB, fontWeight: sub ? 500 : 700, fontSize: size, lineHeight: 1.06, color, whiteSpace: "pre-line", letterSpacing: sub ? 0 : -1 }}>{text}</div>;
};
export const Label: React.FC<{ t: number; at: number; x: number; y: number; text: string; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; out?: number }> = ({ t, at, x, y, text, size = 38, color = INK, w = 400, align = "center", out }) => (
  <Big t={t} at={at} x={x} y={y} w={w} text={text} size={size} color={color} align={align} out={out} sub />
);

/** rounded chip / tag */
export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; bg?: string; color?: string; size?: number; out?: number }> = ({ t, at, x, y, text, bg = CARD, color = INK, size = 40, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(-50%) scale(${0.85 + 0.15 * p})`, opacity: clamp(p) * o, padding: "10px 28px", background: bg, color, borderRadius: 999, fontFamily: PB, fontWeight: 700, fontSize: size, boxShadow: `0 6px 0 ${SOFT}`, whiteSpace: "nowrap" }}>{text}</div>
  );
};

/* ---------------- picture card (AI flat picture) ---------------- */
export const Pic: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; rot?: number; out?: number; z1?: number }> = ({ t, at, img, x, y, w, h, rot = 0, out, z1 = 1.08 }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.22) : 1;
  const z = lerp(1.0, z1, eo(prog(t, at, at + 8)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `rotate(${rot + (1 - p) * 4}deg) scale(${0.94 + 0.06 * p})`, borderRadius: 36, overflow: "hidden", boxShadow: `0 14px 0 ${SOFT}, 0 24px 40px rgba(36,31,77,0.18)`, background: CARD }}>
      <Img src={staticFile(`dt_math/img/${img}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} />
    </div>
  );
};

/* ---------------- geometry helper ---------------- */
export const route = (pts: Pt[]) => {
  const seg: number[] = []; let total = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); total += l; }
  const at = (s: number): Pt => {
    let d = ((s % total) + total) % total;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const p = d / (seg[i] || 1); return [lerp(pts[i][0], pts[i + 1][0], p), lerp(pts[i][1], pts[i + 1][1], p)]; } d -= seg[i]; }
    return pts[pts.length - 1];
  };
  return { total, at, d: pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ") };
};

/** soft pulse 0..1..0 */
export const pulse = (t: number, a: number, d: number) => Math.sin(clamp((t - a) / d) * Math.PI);
export { eb, eo, prog, clamp, lerp };
