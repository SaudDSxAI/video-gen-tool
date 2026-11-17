import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BG, BG2, COPPER, DIM, ENT, FIELD, FPS, GLOW, INK, NORTH, SOUTH, clamp, eb, eo, lerp, prog } from "./common";
import { JM, SG, loadIndFonts } from "./fonts";

loadIndFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };

/* ---------------- background: blueprint paper with a faint grid ---------------- */
export const Paper: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, ${BG2} 0%, ${BG} 75%)` }} />
    <svg width={1080} height={1920} style={FILL}>
      {Array.from({ length: 19 }).map((_, i) => <line key={"v" + i} x1={i * 60} y1={0} x2={i * 60} y2={1920} stroke={INK} strokeOpacity={i % 5 === 0 ? 0.09 : 0.045} strokeWidth={2} />)}
      {Array.from({ length: 33 }).map((_, i) => <line key={"h" + i} x1={0} y1={i * 60} x2={1080} y2={i * 60} stroke={INK} strokeOpacity={i % 5 === 0 ? 0.09 : 0.045} strokeWidth={2} />)}
    </svg>
  </AbsoluteFill>
);

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/* ---------------- text ---------------- */
export const Big: React.FC<{ t: number; at: number; y: number; text: React.ReactNode; size?: number; color?: string; x?: number; w?: number; align?: "left" | "center" | "right"; out?: number; sub?: boolean }> = ({
  t, at, y, text, size = 120, color = INK, x = 0, w = 1080, align = "center", out, sub,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 26}px)`, fontFamily: sub ? JM : SG, fontWeight: 700, fontSize: size, lineHeight: 1.04, color, whiteSpace: "pre-line", letterSpacing: sub ? 1 : -1 }}>{text}</div>;
};
export const Mono: React.FC<{ t: number; at: number; x: number; y: number; text: string; size?: number; color?: string; w?: number; align?: "left" | "center" | "right"; out?: number }> = ({ t, at, x, y, text, size = 34, color = DIM, w = 400, align = "center", out }) => (
  <Big t={t} at={at} x={x} y={y} w={w} text={text} size={size} color={color} align={align} out={out} sub />
);

/* ---------------- geometry helpers ---------------- */
export type Pt = [number, number];
/** polyline with position-at-distance */
export const route = (pts: Pt[]) => {
  const seg: number[] = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); tot += l; }
  const at = (s: number): Pt => {
    let d = ((s % tot) + tot) % tot;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const f = seg[i] === 0 ? 0 : d / seg[i]; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } d -= seg[i]; }
    return pts[pts.length - 1];
  };
  return { at, total: tot, d: "M " + pts.map((p) => p.join(" ")).join(" L ") };
};

/* ---------------- coil (horizontal axis) ---------------- */
export const CoilBack: React.FC<{ cx: number; cy: number; len: number; ry: number; n: number; w?: number; color?: string }> = ({ cx, cy, len, ry, n, w = 12, color = COPPER }) => {
  const sp = len / (n - 1), x0 = cx - len / 2, rx = Math.min(30, sp * 0.9);
  return <g>{Array.from({ length: n }).map((_, i) => <path key={i} d={`M ${x0 + i * sp} ${cy - ry} A ${rx} ${ry} 0 0 0 ${x0 + i * sp} ${cy + ry}`} fill="none" stroke={color} strokeOpacity={0.4} strokeWidth={w} />)}</g>;
};
export const CoilFront: React.FC<{ cx: number; cy: number; len: number; ry: number; n: number; w?: number; color?: string }> = ({ cx, cy, len, ry, n, w = 12, color = COPPER }) => {
  const sp = len / (n - 1), x0 = cx - len / 2, rx = Math.min(30, sp * 0.9);
  return <g>{Array.from({ length: n }).map((_, i) => <path key={i} d={`M ${x0 + i * sp} ${cy - ry} A ${rx} ${ry} 0 0 1 ${x0 + i * sp} ${cy + ry}`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />)}</g>;
};

/* ---------------- bar magnet (horizontal), N on the left half ---------------- */
export const Magnet: React.FC<{ cx: number; cy: number; w?: number; h?: number; strength?: number; showField?: boolean; flip?: boolean; label?: boolean; rot?: number }> = ({
  cx, cy, w = 300, h = 100, strength = 1, showField = true, flip = false, label = true, rot = 0,
}) => {
  const l = flip ? SOUTH : NORTH, r = flip ? NORTH : SOUTH, ll = flip ? "S" : "N", rl = flip ? "N" : "S";
  const n = strength > 1.3 ? 3 : 2;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot})`}>
      {showField && Array.from({ length: n }).map((_, k) => {
        const a = w / 2 + 70 + k * 70, b = h / 2 + 50 + k * 62;
        return (
          <g key={k} fill="none" stroke={FIELD} strokeWidth={4} strokeOpacity={0.5 - k * 0.1} strokeDasharray="14 12">
            <path d={`M ${-w / 2 - 6} ${-h / 2} C ${-a - 40} ${-b * 1.5}, ${a + 40} ${-b * 1.5}, ${w / 2 + 6} ${-h / 2}`} />
            <path d={`M ${-w / 2 - 6} ${h / 2} C ${-a - 40} ${b * 1.5}, ${a + 40} ${b * 1.5}, ${w / 2 + 6} ${h / 2}`} />
          </g>
        );
      })}
      <rect x={-w / 2} y={-h / 2} width={w / 2} height={h} fill={l} rx={6} />
      <rect x={0} y={-h / 2} width={w / 2} height={h} fill={r} rx={6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={INK} strokeWidth={4} rx={8} strokeOpacity={0.9} />
      {label && <><text x={-w / 4} y={14} fontFamily={SG} fontWeight={700} fontSize={46} textAnchor="middle" fill="#fff">{ll}</text>
      <text x={w / 4} y={14} fontFamily={SG} fontWeight={700} fontSize={46} textAnchor="middle" fill="#fff">{rl}</text></>}
    </g>
  );
};

/* ---------------- meter with needle ---------------- */
export const Dial: React.FC<{ cx: number; cy: number; r?: number; v: number; label?: string; max?: number }> = ({ cx, cy, r = 140, v, label = "meter", max = 58 }) => {
  const ang = clamp(v, -1, 1) * max;
  const ticks = [-60, -40, -20, 0, 20, 40, 60];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={BG} stroke={INK} strokeWidth={8} />
      <circle cx={cx} cy={cy} r={r - 14} fill="none" stroke={DIM} strokeWidth={2} strokeOpacity={0.4} />
      {ticks.map((a) => {
        const rad = (a * Math.PI) / 180, big = a === 0;
        return <line key={a} x1={cx + (r - 38) * Math.sin(rad)} y1={cy - (r - 38) * Math.cos(rad)} x2={cx + (r - (big ? 12 : 22)) * Math.sin(rad)} y2={cy - (r - (big ? 12 : 22)) * Math.cos(rad)} stroke={big ? GLOW : DIM} strokeWidth={big ? 7 : 5} strokeLinecap="round" />;
      })}
      <line x1={cx} y1={cy + 10} x2={cx + (r - 36) * Math.sin((ang * Math.PI) / 180)} y2={cy + 10 - (r - 36) * Math.cos((ang * Math.PI) / 180)} stroke={GLOW} strokeWidth={9} strokeLinecap="round" />
      <circle cx={cx} cy={cy + 10} r={13} fill={INK} />
      <text x={cx} y={cy + r * 0.62} fontFamily={JM} fontWeight={700} fontSize={r * 0.2} textAnchor="middle" fill={DIM}>{label}</text>
    </g>
  );
};

/* ---------------- lamp ---------------- */
export const Lamp: React.FC<{ cx: number; cy: number; b: number; s?: number }> = ({ cx, cy, b, s = 1 }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    {b > 0.02 && Array.from({ length: 9 }).map((_, i) => {
      const a = (-90 + (i - 4) * 30) * (Math.PI / 180);
      return <line key={i} x1={Math.cos(a) * 92} y1={Math.sin(a) * 92} x2={Math.cos(a) * (92 + 56 * b)} y2={Math.sin(a) * (92 + 56 * b)} stroke={GLOW} strokeWidth={9} strokeLinecap="round" opacity={clamp(b * 1.5)} />;
    })}
    <circle cx={0} cy={0} r={96} fill={GLOW} opacity={0.5 * b} />
    <path d="M -46 36 C -84 -8, -80 -90, 0 -96 C 80 -90, 84 -8, 46 36 C 36 52, 36 62, 36 78 L -36 78 C -36 62, -36 52, -46 36 Z" fill={`rgba(255,224,102,${0.1 + 0.8 * b})`} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M -34 100 H 34 M -22 122 H 22" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <path d="M -16 36 V 0 Q -16 -26 0 -26 Q 16 -26 16 0 V 36" fill="none" stroke={b > 0.3 ? "#fff" : DIM} strokeWidth={6} strokeLinecap="round" />
  </g>
);

/* ---------------- picture card (AI picture, blueprint style) ---------------- */
export const Pic: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; rot?: number; out?: number; z1?: number }> = ({ t, at, img, x, y, w, h, rot = 0, out, z1 = 1.1 }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.22) : 1;
  const z = lerp(1.0, z1, eo(prog(t, at, at + 6)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `rotate(${rot + (1 - p) * 4}deg) scale(${0.94 + 0.06 * p})`, border: `6px solid ${INK}`, borderRadius: 18, overflow: "hidden", boxShadow: "0 16px 30px rgba(0,0,0,0.35)", background: BG2 }}>
      <Img src={staticFile(`induction/img/${img}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} />
    </div>
  );
};

/** soft pulse 0..1..0 */
export const pulse = (t: number, a: number, d: number) => Math.sin(clamp((t - a) / d) * Math.PI);
export { eb, eo, prog, clamp, lerp };
