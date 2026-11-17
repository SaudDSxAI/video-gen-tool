import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BRUSH, HAND, MONO, loadFonts } from "./fonts";
import { C, FPS, H, W, clamp, eb, eo, prog } from "./common";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export const img = (n: string) => staticFile(`dt_ard_reel_tinyml/img/${n}`);
const WOB = { filter: "url(#wob)" } as const;

export const WobbleDefs: React.FC<{ t: number }> = ({ t }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="wob" x="-4%" y="-4%" width="108%" height="108%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={2} seed={Math.floor(t * 4) % 6} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={7} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

/** deep PCB green with faint grid and a few copper traces */
export const Background: React.FC = () => (
  <AbsoluteFill style={{
    background: C.bg,
    backgroundImage: "linear-gradient(rgba(124,255,178,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(124,255,178,0.05) 1px, transparent 1px)",
    backgroundSize: "60px 60px",
  }}>
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: 0.16 }}>
      <g stroke={C.copper} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 1800 H180 L230 1850 H520" />
        <path d="M700 1920 V1860 L750 1810 H1080" />
        <path d="M0 120 H90 L140 70 H340" />
        <path d="M800 0 V50 L850 100 H1080" />
      </g>
      <g fill={C.copper}>{[[520, 1850], [1080, 1810], [340, 70], [1080, 100], [0, 1800]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} />)}</g>
    </svg>
  </AbsoluteFill>
);

export const Deco: React.FC<{ t: number; end: number }> = ({ t, end }) => {
  const o = prog(t, 0.9, 1.5) * (1 - prog(t, end - 6.0, end - 5.6));
  return (
    <>
      <div style={{ position: "absolute", right: 70, top: 56, opacity: o, ...WOB }}>
        <div style={{ position: "absolute", right: 38, top: 0, width: 26, height: 26, background: C.mint, borderRadius: 4 }} />
        <div style={{ position: "absolute", right: 0, top: 30, width: 26, height: 26, background: C.copper, borderRadius: 4 }} />
      </div>
      <Img src={staticFile("dt_ard_reel_tinyml/logo.png")} style={{ position: "absolute", right: 64, bottom: 40, width: 96, mixBlendMode: "lighten", opacity: o }} />
    </>
  );
};

export const Sc: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  if (t < from - 0.02 || t > to + 0.4) return null;
  const o = Math.min(prog(t, from, from + 0.3), 1 - prog(t, to - 0.05, to + 0.3));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

export const Pop: React.FC<{ t: number; at: number; x: number; y: number; w?: number; h?: number; rot?: number; out?: number; dy?: number; children?: React.ReactNode; style?: React.CSSProperties }> = ({ t, at, x, y, w, h, rot = 0, out, dy = 22, children, style }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.45));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `translateY(${(1 - p) * dy}px) scale(${0.9 + 0.1 * p}) rotate(${rot}deg)`, ...style }}>{children}</div>
  );
};

export const Sketch: React.FC<{ w: number; h: number; color?: string; dash?: boolean; fill?: string; sw?: number; r?: number }> = ({ w, h, color = C.ink, dash, fill, sw = 5, r = 30 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, boxSizing: "border-box", border: `${sw}px ${dash ? "dashed" : "solid"} ${color}`, borderRadius: `${r}px ${r + 8}px ${r - 2}px ${r + 10}px / ${r + 6}px ${r - 4}px ${r + 8}px ${r}px`, background: fill ?? "transparent", ...WOB }} />
);

export const T: React.FC<{ size: number; color?: string; font?: "brush" | "hand" | "mono"; children: React.ReactNode; style?: React.CSSProperties }> = ({ size, color = C.ink, font = "brush", children, style }) => (
  <div style={{ fontFamily: font === "brush" ? BRUSH : font === "hand" ? HAND : MONO, fontWeight: font === "brush" ? 400 : font === "hand" ? 700 : 500, fontSize: size, color, lineHeight: 1.05, ...style }}>{children}</div>
);

export const Arrow: React.FC<{ t: number; at: number; x1: number; y1: number; x2: number; y2: number; color?: string; dur?: number; sw?: number; head?: boolean }> = ({ t, at, x1, y1, x2, y2, color = C.mint, dur = 0.5, sw = 6, head = true }) => {
  const p = eo(prog(t, at, at + dur));
  if (p <= 0) return null;
  const a = Math.atan2(y2 - y1, x2 - x1), L = 34;
  const hx = (d: number) => `M${x2} ${y2} L${x2 - L * Math.cos(a + d)} ${y2 - L * Math.sin(a + d)}`;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, ...WOB }}>
      <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
        <path d={`M${x1} ${y1} L${x2} ${y2}`} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
        {head && p > 0.85 && <><path d={hx(0.45)} /><path d={hx(-0.45)} /></>}
      </g>
    </svg>
  );
};

export const Under: React.FC<{ t: number; at: number; x: number; y: number; w: number; color?: string }> = ({ t, at, x, y, w, color = C.mint }) => {
  const p = eo(prog(t, at, at + 0.5));
  return (
    <svg width={w + 20} height={30} style={{ position: "absolute", left: x, top: y, ...WOB }}>
      <path d={`M6 18 Q${w / 2} 4 ${w} 14`} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
    </svg>
  );
};

export const Title: React.FC<{ t: number; at: number; text: string; color?: string; w?: number }> = ({ t, at, text, color = C.ink, w = 700 }) => {
  const p = eb(prog(t, at, at + 0.5));
  return (
    <>
      <div style={{ position: "absolute", left: 100, top: 50, opacity: clamp(p * 2), transform: `translateX(${(1 - p) * -40}px) rotate(-1deg)` }}>
        <T size={84} color={color}>{text}</T>
      </div>
      <Under t={t} at={at + 0.2} x={100} y={140} w={w} />
    </>
  );
};

export const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string }> = ({ t, at, x, y, text, color = C.dim }) => (
  <Pop t={t} at={at} x={x} y={y} dy={8}>
    <T size={22} font="mono" color={color} style={{ letterSpacing: 2, border: `2px dashed ${color}`, padding: "6px 14px", borderRadius: 8, whiteSpace: "nowrap" }}>{text}</T>
  </Pop>
);

/** a real board photo with a rounded frame; `zoom` crops to a region (fractions of the image) */
export const Photo: React.FC<{ t: number; at: number; src: string; x: number; y: number; w: number; aspect?: number; out?: number; rot?: number; children?: React.ReactNode }> = ({ t, at, src, x, y, w, aspect = 4 / 3, out, rot = 0, children }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const h = w / aspect;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `translateY(${(1 - p) * 28}px) scale(${0.92 + 0.08 * p}) rotate(${rot}deg)` }}>
      <Img src={img(src)} style={{ width: w, height: h, borderRadius: 22, objectFit: "cover", display: "block", boxShadow: "0 10px 40px rgba(0,0,0,0.45)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, borderRadius: 22, boxSizing: "border-box", border: `4px solid ${C.ink}`, ...WOB }} />
      {children}
    </div>
  );
};

/** a callout that sits on a photo: ring at (px,py) in photo pixels (fractions 0..1), label with a leader line */
export const Callout: React.FC<{ t: number; at: number; w: number; h: number; px: number; py: number; rw: number; rh: number; lx: number; ly: number; text: string; sub?: string; color?: string }> = ({ t, at, w, h, px, py, rw, rh, lx, ly, text, sub, color = C.mint }) => {
  const p = eo(prog(t, at, at + 0.5));
  if (p <= 0) return null;
  const cx = px * w, cy = py * h;
  return (
    <>
      <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...WOB }}>
        <rect x={cx - rw / 2} y={cy - rh / 2} width={rw} height={rh} rx={14} fill="none" stroke={color} strokeWidth={6} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
        <path d={`M${cx} ${cy + (ly > cy ? rh / 2 : -rh / 2)} L${lx} ${ly}`} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - clamp((p - 0.4) / 0.6)} />
      </svg>
      <div style={{ position: "absolute", left: lx, top: ly, transform: "translate(-50%,0)", opacity: clamp((p - 0.5) * 2), textAlign: "center", whiteSpace: "nowrap" }}>
        <div style={{ background: C.bg, border: `4px solid ${color}`, borderRadius: 14, padding: "8px 22px", ...WOB }}>
          <T size={46} color={color}>{text}</T>
          {sub && <T size={22} font="mono" color={C.grey} style={{ marginTop: 4 }}>{sub}</T>}
        </div>
      </div>
    </>
  );
};

/** statement card used for quotes */
export const Card: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; color?: string; out?: number; children: React.ReactNode }> = ({ t, at, x, y, w, h, color = C.ink, out, children }) => (
  <Pop t={t} at={at} x={x} y={y} w={w} h={h} out={out}>
    <Sketch w={w} h={h} color={color} fill="rgba(7,38,28,0.88)" />
    <div style={{ position: "absolute", left: 50, top: 40, right: 50, bottom: 30 }}>{children}</div>
  </Pop>
);

export const Credit: React.FC<{ t: number; at: number; text: string }> = ({ t, at, text }) => (
  <div style={{ position: "absolute", left: 100, bottom: 38, opacity: prog(t, at, at + 0.4) * 0.8 }}>
    <T size={20} font="mono" color={C.dim} style={{ letterSpacing: 1 }}>{text}</T>
  </div>
);

export const LogoBig: React.FC<{ t: number; from: number; to: number; size?: number; keep?: boolean; dy?: number }> = ({ t, from, to, size = 300, keep, dy = 0 }) => {
  const o = keep ? prog(t, from, from + 0.5) : Math.min(prog(t, from, from + 0.2), 1 - prog(t, to, to + 0.4));
  if (o <= 0) return null;
  return <Img src={staticFile("dt_ard_reel_tinyml/logo.png")} style={{ position: "absolute", left: W / 2 - size / 2, top: H / 2 - size * 0.45 + dy, width: size, mixBlendMode: "lighten", opacity: o, transform: `scale(${0.94 + 0.06 * o})` }} />;
};

export const Pic: React.FC<{ t: number; at: number; name: string; x: number; y: number; w: number; out?: number; rot?: number; to?: number }> = ({ t, at, name, x, y, w, out, rot = 0, to }) => {
  if (t < at - 0.01) return null;
  const p = eb(prog(t, at, at + 0.5));
  let o = clamp(p * 2);
  if (out !== undefined) o *= 1 - prog(t, out, out + 0.3);
  const z = 1 + 0.04 * prog(t, at, to ?? at + 8);
  return <Img src={img(name)} style={{ position: "absolute", left: x, top: y, width: w, opacity: o, transform: `translateY(${(1 - p) * 26}px) scale(${(0.9 + 0.1 * p) * z}) rotate(${rot}deg)` }} />;
};
