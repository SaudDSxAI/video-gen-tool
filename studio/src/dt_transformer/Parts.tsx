import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { getLength, getPointAtLength } from "@remotion/paths";
import { CAV, loadTfFonts } from "./fonts";
import { BLUE, BOARD, BOARD2, CHALK, ENT, FPS, MINT, PINK, TOTAL, WOOD, WORDS, YEL, clamp, eb, eo, lerp, prog, rnd } from "./common";

loadTfFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
export const RAW = "url(#chalk)";   // wobbly chalk edge
export const SOFT = "url(#chalk2)"; // lighter wobble for text

/** SVG filters used everywhere (render once at the root) */
export const ChalkDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id="chalk" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={4} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={5} />
    </filter>
    <filter id="chalk2" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={2} seed={9} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={2.6} />
    </filter>
  </svg>
);

/* ---------------- the board ---------------- */
export const Board: React.FC<{ t: number; label: string }> = ({ t, label }) => (
  <AbsoluteFill style={{ background: BOARD }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${BOARD2} 0%, ${BOARD} 70%)` }} />
    {/* old chalk smudges */}
    {Array.from({ length: 9 }).map((_, i) => (
      <div key={i} style={{ position: "absolute", left: rnd(i + 3) * 900, top: 120 + rnd(i + 11) * 1600, width: 260 + rnd(i + 5) * 260, height: 90 + rnd(i + 7) * 120, borderRadius: "50%", background: "rgba(243,241,231,0.035)", transform: `rotate(${rnd(i) * 60 - 30}deg)`, filter: "blur(18px)" }} />
    ))}
    {/* label + progress */}
    <div style={{ position: "absolute", left: 80, top: 78, fontFamily: CAV, fontWeight: 700, fontSize: 46, letterSpacing: 3, color: BLUE, filter: SOFT }}>{label}</div>
    <div style={{ position: "absolute", left: 80, top: 140, width: 920, height: 5, borderRadius: 3, background: "rgba(243,241,231,0.14)" }}>
      <div style={{ width: `${(t / (TOTAL / FPS)) * 100}%`, height: 5, borderRadius: 3, background: YEL }} />
    </div>
    {/* wooden frame */}
    <AbsoluteFill style={{ border: `30px solid ${WOOD}`, boxShadow: "inset 0 0 60px rgba(0,0,0,0.55)", pointerEvents: "none" }} />
  </AbsoluteFill>
);

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.2;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/* ---------------- chalk text ---------------- */
export const Chalk: React.FC<{ t: number; at: number; x: number; y: number; w?: number; text: React.ReactNode; size?: number; color?: string; align?: "left" | "center" | "right"; out?: number; rot?: number }> = ({
  t, at, x, y, w = 900, text, size = 90, color = CHALK, align = "left", out, rot = 0,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 20}px) rotate(${rot}deg)`, fontFamily: CAV, fontWeight: 700, fontSize: size, lineHeight: 1.05, color, filter: SOFT, whiteSpace: "pre-line" }}>{text}</div>
  );
};

/** letters that are written left to right (reveal by clip) */
export const Write: React.FC<{ t: number; at: number; dur?: number; x: number; y: number; w: number; text: string; size?: number; color?: string; align?: "left" | "center"; out?: number }> = ({
  t, at, dur = 0.6, x, y, w, text, size = 90, color = CHALK, align = "left", out,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + dur));
  const oo = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: oo, fontFamily: CAV, fontWeight: 700, fontSize: size, lineHeight: 1.05, color, filter: SOFT, whiteSpace: "nowrap", clipPath: `inset(-10px ${(1 - p) * 100}% -10px -10px)` }}>{text}</div>
  );
};

/* ---------------- chalk strokes ---------------- */
type StrokeProps = { d: string; color?: string; w?: number; p?: number; dash?: string; cap?: "round" | "butt"; o?: number; fill?: string };
export const Stroke: React.FC<StrokeProps> = ({ d, color = CHALK, w = 7, p = 1, dash, cap = "round", o = 1, fill = "none" }) => {
  if (p <= 0.001) return null;
  const L = getLength(d);
  return <path d={d} fill={fill} stroke={color} strokeWidth={w} strokeLinecap={cap} strokeLinejoin="round" opacity={o} strokeDasharray={dash ?? `${L * p} ${L + 4}`} />;
};
/** an SVG layer with the chalk wobble */
export const Ink: React.FC<{ children: React.ReactNode; soft?: boolean }> = ({ children, soft }) => (
  <svg width={1080} height={1920} style={{ ...FILL, filter: soft ? SOFT : RAW }}>{children}</svg>
);
/** a hand-drawn circle around (cx,cy) that draws itself */
export const Ring: React.FC<{ cx: number; cy: number; rx: number; ry: number; p: number; color?: string; w?: number }> = ({ cx, cy, rx, ry, p, color = YEL, w = 8 }) => {
  const d = `M ${cx - rx} ${cy} C ${cx - rx} ${cy - ry * 1.35}, ${cx + rx} ${cy - ry * 1.35}, ${cx + rx} ${cy} C ${cx + rx} ${cy + ry * 1.35}, ${cx - rx * 1.06} ${cy + ry * 1.3}, ${cx - rx * 0.94} ${cy - ry * 0.2}`;
  return <Stroke d={d} color={color} w={w} p={p} />;
};

/* ---------------- word tile ---------------- */
export const Tile: React.FC<{ t: number; at: number; x: number; y: number; w: number; h?: number; text: string; color?: string; fill?: string; size?: number; o?: number; scale?: number; from?: "left" | "up" }> = ({
  t, at, x, y, w, h = 88, text, color = CHALK, fill = "transparent", size = 66, o = 1, scale = 1, from = "left",
}) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  const dx = from === "left" ? (1 - p) * -50 : 0, dy = from === "up" ? (1 - p) * 30 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", opacity: clamp(p) * o, transform: `translate(${dx}px, ${dy}px) scale(${scale})`, border: `6px solid ${color}`, background: fill, borderRadius: "20px 26px 18px 24px", color: fill === "transparent" ? color : BOARD, fontFamily: CAV, fontWeight: 700, fontSize: size, lineHeight: `${h - 12}px`, textAlign: "center", filter: SOFT, whiteSpace: "nowrap" }}>{text}</div>
  );
};

/* ---------------- picture in a chalk frame ---------------- */
export const Pic: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; rot?: number; ox?: number; oy?: number; z0?: number; z1?: number; dur?: number; out?: number; color?: string; tape?: boolean }> = ({
  t, at, img, x, y, w, h, rot = -2, ox = 50, oy = 50, z0 = 1.02, z1 = 1.12, dur = 7, out, color = CHALK, tape = true,
}) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + ENT));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.22) : 1;
  const z = lerp(z0, z1, eo(prog(t, at, at + dur)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w + 28, height: h + 28, opacity: clamp(p) * o, transform: `rotate(${rot + (1 - p) * 5}deg) scale(${1.07 - 0.07 * p})`, background: color, borderRadius: 12, padding: 14, boxShadow: "0 18px 34px rgba(0,0,0,0.45)", filter: SOFT }}>
      <div style={{ width: w, height: h, overflow: "hidden", position: "relative", borderRadius: 6, background: BOARD }}>
        <Img src={staticFile(`dt_transformer/img/${img}.jpg`)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%` }} />
      </div>
      {tape && <div style={{ position: "absolute", left: w / 2 - 70, top: -22, width: 140, height: 40, background: "rgba(255,226,122,0.78)", transform: "rotate(-3deg)" }} />}
    </div>
  );
};

/* ---------------- little chalk icons (all use an <Ink> parent) ---------------- */
export const Bulb: React.FC<{ cx: number; cy: number; s?: number; p: number; glow?: number }> = ({ cx, cy, s = 1, p, glow = 0 }) => (
  <g transform={`translate(${cx},${cy}) scale(${s})`}>
    {glow > 0 && Array.from({ length: 9 }).map((_, i) => {
      const a = (-90 + (i - 4) * 28) * (Math.PI / 180);
      return <line key={i} x1={Math.cos(a) * 118} y1={Math.sin(a) * 118} x2={Math.cos(a) * (118 + 52 * glow)} y2={Math.sin(a) * (118 + 52 * glow)} stroke={YEL} strokeWidth={9} strokeLinecap="round" />;
    })}
    <Stroke d="M -52 40 C -92 -4, -86 -96, 0 -102 C 86 -96, 92 -4, 52 40 C 40 58, 40 66, 40 82 L -40 82 C -40 66, -40 58, -52 40 Z" color={YEL} w={9} p={p} fill={glow > 0 ? "rgba(255,226,122,0.18)" : "none"} />
    <Stroke d="M -34 104 H 34" color={CHALK} w={9} p={clamp((p - 0.6) * 2.5)} />
    <Stroke d="M -22 126 H 22" color={CHALK} w={9} p={clamp((p - 0.7) * 3.3)} />
    <Stroke d="M -16 36 V -2 Q -16 -30 0 -30 Q 16 -30 16 -2 V 36" color={YEL} w={7} p={clamp((p - 0.4) * 2)} />
  </g>
);

/* ---------------- captions ---------------- */
const phrases = (() => {
  const out: typeof WORDS[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 4 || /[.?!]["”]?$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 2) || (nx && nx.start - wd.end > 0.5) || (nx && nx.line !== wd.line && cur.length >= 2);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
export const Caps: React.FC<{ t: number; top: number }> = ({ t, top }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.5) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.12));
  return (
    <div style={{ position: "absolute", left: 70, width: 940, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)`, filter: SOFT }}>
      {p.map((wd, k) => {
        const nx = p[k + 1];
        const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
        const spoken = tt >= wd.end;
        return <span key={k} style={{ display: "inline-block", margin: "2px 6px", padding: "0 14px", borderRadius: "14px 18px 12px 16px", fontFamily: CAV, fontWeight: 700, fontSize: 112, lineHeight: 1.12, color: on ? BOARD : CHALK, background: on ? YEL : "transparent", opacity: on || spoken ? 1 : 0.5 }}>{wd.word.replace(/^[“"]|[.,;:?!”"]+$/g, "")}</span>;
      })}
    </div>
  );
};
export { eb, eo, prog, clamp, lerp, getPointAtLength, MINT, PINK, BLUE };
