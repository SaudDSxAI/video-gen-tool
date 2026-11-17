import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { getLength, getPointAtLength } from "@remotion/paths";
import { MONT, PLEX, loadFdFonts } from "./fonts";
import { ENT, FPS, INK, OLIVE, ORANGE, PAPER, PAPER2, RED, TOTAL, WHITE, WORDS, clamp, eb, eo, lerp, prog, rnd } from "./common";

loadFdFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };

/* ---------------- page ---------------- */
/** khaki field-manual paper with a faint grid, header rule and a page-progress rule */
export const Paper: React.FC<{ t: number; fig: string }> = ({ t, fig }) => (
  <AbsoluteFill style={{ background: PAPER }}>
    <svg width={1080} height={1920} style={FILL}>
      {Array.from({ length: 28 }).map((_, i) => <line key={"v" + i} x1={i * 40} y1={0} x2={i * 40} y2={1920} stroke={INK} strokeWidth={1} opacity={i % 5 === 0 ? 0.1 : 0.05} />)}
      {Array.from({ length: 49 }).map((_, i) => <line key={"h" + i} x1={0} y1={i * 40} x2={1080} y2={i * 40} stroke={INK} strokeWidth={1} opacity={i % 5 === 0 ? 0.1 : 0.05} />)}
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(60,45,10,0.18) 100%)" }} />
    <div style={{ position: "absolute", left: 70, top: 150, right: 70, display: "flex", justifyContent: "space-between", fontFamily: PLEX, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: INK }}>
      <span>EASY GO · FIELD NOTES</span><span style={{ color: OLIVE }}>{fig}</span>
    </div>
    <div style={{ position: "absolute", left: 70, top: 200, width: 940, height: 5, background: INK }} />
    <div style={{ position: "absolute", left: 70, top: 212, width: 940 * (t / (TOTAL / FPS)), height: 3, background: ORANGE }} />
  </AbsoluteFill>
);

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.2;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/* ---------------- photo taped into the manual ---------------- */
export const Photo: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; rot?: number; ox?: number; oy?: number; z0?: number; z1?: number; dur?: number; o?: number; caption?: string }> = ({
  t, at, img, x, y, w, h, rot = -2, ox = 50, oy = 50, z0 = 1.02, z1 = 1.12, dur = 7, o = 1, caption,
}) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const z = lerp(z0, z1, eo(prog(t, at, at + dur)));
  const bh = caption ? 70 : 22;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w + 44, height: h + 22 + bh, opacity: clamp(p) * o, transform: `rotate(${rot + (1 - p) * 4}deg) scale(${1.08 - 0.08 * p})`, background: WHITE, boxShadow: "0 14px 30px rgba(40,30,5,0.28)", padding: "22px 22px 0" }}>
      <div style={{ width: w, height: h, overflow: "hidden", position: "relative", background: PAPER2 }}>
        <Img src={staticFile(`fiberdrone/img/${img}.jpg`)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%` }} />
      </div>
      {caption && <div style={{ fontFamily: PLEX, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: INK, paddingTop: 14, textTransform: "uppercase" }}>{caption}</div>}
      <div style={{ position: "absolute", left: -30, top: -14, width: 150, height: 44, background: "rgba(216,207,180,0.85)", transform: "rotate(-32deg)" }} />
      <div style={{ position: "absolute", right: -30, top: -14, width: 150, height: 44, background: "rgba(216,207,180,0.85)", transform: "rotate(32deg)" }} />
    </div>
  );
};

/* ---------------- type ---------------- */
/** big field-manual headline; words wrapped in [..] get the orange marker */
export const Head: React.FC<{ t: number; at: number; x: number; y: number; w?: number; text: string; size?: number; color?: string; align?: "left" | "center" }> = ({ t, at, x, y, w = 940, text, size = 96, color = INK, align = "left" }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const parts = text.split(/(\[[^\]]+\])/);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p), transform: `translateY(${(1 - p) * 24}px)`, fontFamily: MONT, fontWeight: 900, fontSize: size, lineHeight: 1.02, color, textTransform: "uppercase" }}>
      {parts.map((s, i) => s.startsWith("[")
        ? <span key={i} style={{ background: ORANGE, color: WHITE, padding: "0 12px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{s.slice(1, -1)}</span>
        : <span key={i}>{s}</span>)}
    </div>
  );
};

/** rubber stamp: lands big and settles with a thunk */
export const Stamp: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; size?: number; rot?: number; out?: number }> = ({ t, at, x, y, text, color = RED, size = 76, rot = -8, out }) => {
  if (t < at || (out !== undefined && t > out + 0.2)) return null;
  const p = eo(prog(t, at, at + 0.2));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${1.7 - 0.7 * p})`, opacity: clamp(p * 1.4) * o * 0.92, border: `8px solid ${color}`, borderRadius: 10, padding: "6px 26px 2px", color, fontFamily: MONT, fontWeight: 900, fontSize: size, letterSpacing: 3, whiteSpace: "nowrap", mixBlendMode: "multiply" }}>{text}</div>
  );
};

/** small mono label, with an optional leader line to (lx, ly) */
export const Label: React.FC<{ t: number; at: number; x: number; y: number; text: string; size?: number; color?: string; lx?: number; ly?: number; w?: number; bold?: boolean; align?: "left" | "center" | "right" }> = ({
  t, at, x, y, text, size = 30, color = INK, lx, ly, w = 600, bold = true, align = "left",
}) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  return (
    <>
      {lx !== undefined && ly !== undefined && (
        <svg width={1080} height={1920} style={FILL}>
          <line x1={x - 10} y1={y + size * 0.6} x2={lerp(x - 10, lx, p)} y2={lerp(y + size * 0.6, ly, p)} stroke={INK} strokeWidth={3} />
          <circle cx={lx} cy={ly} r={8 * p} fill={INK} />
        </svg>
      )}
      <div style={{ position: "absolute", left, top: y, width: w, textAlign: align, opacity: clamp(p), fontFamily: PLEX, fontWeight: bold ? 700 : 400, fontSize: size, lineHeight: 1.3, letterSpacing: 2, color, whiteSpace: "pre-line" }}>{text}</div>
    </>
  );
};

/* ---------------- icons (SVG, used inside an <svg>) ---------------- */
/** quadcopter, top view; `spin` rotates the props */
export const Drone: React.FC<{ x: number; y: number; s?: number; t: number; fill?: string; antenna?: boolean; spool?: boolean; o?: number; rot?: number }> = ({ x, y, s = 1, t, fill = OLIVE, antenna, spool, o = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy], i) => (
      <g key={i}>
        <line x1={0} y1={0} x2={dx * 70} y2={dy * 50} stroke={INK} strokeWidth={12} strokeLinecap="round" />
        <ellipse cx={dx * 70} cy={dy * 50} rx={46 * Math.abs(Math.cos(t * 40 + i))} ry={10} fill={PAPER2} stroke={INK} strokeWidth={3} opacity={0.9} />
        <circle cx={dx * 70} cy={dy * 50} r={7} fill={INK} />
      </g>
    ))}
    <rect x={-34} y={-22} width={68} height={44} rx={10} fill={fill} stroke={INK} strokeWidth={4} />
    {antenna && <><line x1={20} y1={-20} x2={36} y2={-62} stroke={INK} strokeWidth={5} strokeLinecap="round" /><circle cx={36} cy={-64} r={6} fill={INK} /></>}
    {spool && <><rect x={-20} y={24} width={40} height={22} rx={5} fill={PAPER2} stroke={INK} strokeWidth={4} /><line x1={-12} y1={30} x2={12} y2={30} stroke={ORANGE} strokeWidth={3} /><line x1={-12} y1={38} x2={12} y2={38} stroke={ORANGE} strokeWidth={3} /></>}
  </g>
);

/** ground station: an operator box with goggles + controller */
export const Station: React.FC<{ x: number; y: number; s?: number; o?: number; label?: string }> = ({ x, y, s = 1, o = 1, label = "OPERATOR" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <circle cx={0} cy={-70} r={34} fill={PAPER2} stroke={INK} strokeWidth={5} />
    <rect x={-30} y={-82} width={60} height={20} rx={8} fill={INK} />
    <path d="M -54 40 Q -54 -26 0 -26 Q 54 -26 54 40 Z" fill={OLIVE} stroke={INK} strokeWidth={5} />
    <rect x={-40} y={-6} width={80} height={36} rx={10} fill={PAPER2} stroke={INK} strokeWidth={4} />
    <circle cx={-20} cy={12} r={6} fill={INK} /><circle cx={20} cy={12} r={6} fill={INK} />
    <text x={0} y={84} textAnchor="middle" fontFamily={PLEX} fontWeight={700} fontSize={26} letterSpacing={3} fill={INK}>{label}</text>
  </g>
);

/** portable jammer: box + antennas */
export const Jammer: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    {[-30, 0, 30].map((dx, i) => <line key={i} x1={dx} y1={-30} x2={dx * 1.6} y2={-110 + Math.abs(dx)} stroke={INK} strokeWidth={7} strokeLinecap="round" />)}
    <rect x={-60} y={-34} width={120} height={70} rx={8} fill={RED} stroke={INK} strokeWidth={5} />
    <line x1={-60} y1={36} x2={-80} y2={96} stroke={INK} strokeWidth={6} /><line x1={60} y1={36} x2={80} y2={96} stroke={INK} strokeWidth={6} /><line x1={0} y1={36} x2={0} y2={96} stroke={INK} strokeWidth={6} />
    <text x={0} y={10} textAnchor="middle" fontFamily={PLEX} fontWeight={700} fontSize={22} fill={WHITE}>JAM</text>
  </g>
);

/** radio waves: arcs travelling from (x1,y1) toward (x2,y2); `broken` > 0 makes them scatter and fade */
export const Radio: React.FC<{ t: number; x1: number; y1: number; x2: number; y2: number; broken?: number; o?: number; color?: string }> = ({ t, x1, y1, x2, y2, broken = 0, o = 1, color = INK }) => {
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <g opacity={o}>
      {Array.from({ length: 5 }).map((_, i) => {
        const ph = (t * 0.9 + i / 5) % 1;
        const d = ph * len;
        const jx = broken * (rnd(i * 7 + Math.floor(t * 12)) - 0.5) * 60, jy = broken * (rnd(i * 13 + Math.floor(t * 12)) - 0.5) * 60;
        const op = Math.sin(ph * Math.PI) * (1 - broken * Math.min(1, ph * 1.8));
        return <path key={i} transform={`translate(${x1 + jx},${y1 + jy}) rotate(${ang})`} d={`M ${d} -34 Q ${d + 22} 0 ${d} 34`} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" opacity={op} />;
      })}
    </g>
  );
};

/** jamming noise: jagged red zigzags that grow from (x,y) */
export const Noise: React.FC<{ t: number; x: number; y: number; r: number; p: number; dir?: number; spread?: number }> = ({ t, x, y, r, p, dir = -90, spread = 70 }) => {
  if (p <= 0) return null;
  const k = Math.floor(t * 15);
  return (
    <g opacity={Math.min(1, p * 1.5)}>
      {Array.from({ length: 7 }).map((_, i) => {
        const a = ((dir - spread / 2 + (spread * i) / 6) * Math.PI) / 180;
        const pts: string[] = [];
        const n = 9;
        for (let j = 0; j <= n; j++) {
          const d = 70 + (r * p * j) / n;
          const off = (j % 2 ? 1 : -1) * (10 + rnd(i * 31 + j * 7 + k) * 22);
          pts.push(`${x + Math.cos(a) * d - Math.sin(a) * off},${y + Math.sin(a) * d + Math.cos(a) * off}`);
        }
        return <polyline key={i} points={pts.join(" ")} fill="none" stroke={RED} strokeWidth={5} strokeLinejoin="round" opacity={0.85} />;
      })}
    </g>
  );
};

/** fiber cable drawn along `d`; `draw` 0..1 reveals it; pulses travel along it (dir 1 = start->end, -1 = back) */
export const Fiber: React.FC<{ t: number; d: string; draw?: number; pulses?: { dir: number; from: number; to?: number; color?: string; n?: number; speed?: number; shape?: "dot" | "dash" }[]; w?: number; glow?: number; snapAt?: number }> = ({
  t, d, draw = 1, pulses = [], w = 6, glow = 0.25, snapAt,
}) => {
  const L = getLength(d);
  const shown = L * clamp(draw);
  return (
    <g>
      <path d={d} fill="none" stroke={ORANGE} strokeWidth={w * 4} opacity={glow * draw} strokeDasharray={`${shown} ${L}`} strokeLinecap="round" />
      <path d={d} fill="none" stroke={INK} strokeWidth={w} strokeDasharray={snapAt !== undefined ? `${snapAt * L - 6} 26 ${L}` : `${shown} ${L}`} strokeLinecap="round" />
      {pulses.map((pp, k) => {
        if (t < pp.from || (pp.to !== undefined && t > pp.to)) return null;
        const n = pp.n ?? 4, sp = pp.speed ?? 0.8;
        return Array.from({ length: n }).map((_, i) => {
          let ph = ((t - pp.from) * sp + i / n) % 1;
          if (pp.dir < 0) ph = 1 - ph;
          if (ph * L > shown) return null;
          const pt = getPointAtLength(d, ph * L);
          if (!pt) return null;
          const fade = Math.min(1, (t - pp.from) / 0.2);
          const c = pp.color ?? ORANGE;
          return pp.shape === "dash"
            ? <rect key={k + "-" + i} x={pt.x - 13} y={pt.y - 9} width={26} height={18} rx={4} fill={c} stroke={INK} strokeWidth={3} opacity={fade} />
            : <g key={k + "-" + i} opacity={fade}><circle cx={pt.x} cy={pt.y} r={20} fill={c} opacity={0.3} /><circle cx={pt.x} cy={pt.y} r={11} fill={c} stroke={INK} strokeWidth={3} /></g>;
        });
      })}
    </g>
  );
};

/* ---------------- captions ---------------- */
const phrases = (() => {
  const out: typeof WORDS[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 4 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 2) || (nx && nx.start - wd.end > 0.5) || (nx && nx.line !== wd.line && cur.length >= 2);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
/** ink words on a paper strip; the spoken word sits on an orange marker */
export const Caps: React.FC<{ t: number; top: number }> = ({ t, top }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.5) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.12));
  return (
    <div style={{ position: "absolute", left: 50, width: 980, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      {p.map((wd, k) => {
        const nx = p[k + 1];
        const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
        const spoken = tt >= wd.end;
        return <span key={k} style={{ display: "inline-block", margin: "4px 5px", padding: "0 12px", fontFamily: MONT, fontWeight: 900, fontSize: 74, lineHeight: 1.16, textTransform: "uppercase", color: on ? WHITE : INK, background: on ? ORANGE : "transparent", opacity: on || spoken ? 1 : 0.4 }}>{wd.word.replace(/[.,;:?!]$/, "")}</span>;
      })}
    </div>
  );
};
export { eb, eo, prog, clamp, lerp };
