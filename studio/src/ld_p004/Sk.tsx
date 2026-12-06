import React from "react";
import { AbsoluteFill } from "remotion";
import { BRUSH, C, MONO, clamp, eb, eo, prog } from "./common";

export const WobbleDefs: React.FC<{ t: number }> = ({ t }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="wob" x="-4%" y="-4%" width="108%" height="108%">
        <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves={2} seed={Math.floor(t * 4) % 6} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={6} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>
);

export const Background: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg, backgroundImage: "linear-gradient(rgba(240,239,237,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(240,239,237,0.045) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
);

export const Draw: React.FC<{ d: string; t: number; a: number; b: number; color?: string; w?: number; op?: number; dash?: string }> = ({ d, t, a, b, color = C.ink, w = 6, op = 1, dash }) => {
  const p = eo(prog(t, a, b)); if (p <= 0) return null;
  return (
    <g filter="url(#wob)" opacity={op}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={dash ?? "1 1"} strokeDashoffset={dash ? 0 : 1 - p} style={dash ? { opacity: p } : undefined} />
    </g>
  );
};

export const Label: React.FC<{ text: string; t: number; at: number; x: number; y: number; size?: number; color?: string; align?: "start" | "middle" | "end"; underline?: number }> = ({ text, t, at, x, y, size = 64, color = C.ink, align = "middle", underline = 0 }) => {
  const p = eb(prog(t, at, at + 0.4)); if (p <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * p})`} opacity={clamp(p * 1.4)} filter="url(#wob)">
      <text textAnchor={align} fontFamily={BRUSH} fontSize={size} fill={color}>{text}</text>
      {underline > 0 && <path d={`M${-underline / 2} ${size * 0.22} q${underline * 0.25} -8 ${underline * 0.5} 0 t${underline * 0.5} 0`} stroke={C.mint} strokeWidth={6} fill="none" strokeLinecap="round" />}
    </g>
  );
};

export const PartTag: React.FC<{ text: string; t: number }> = ({ text, t }) => (
  <div style={{ position: "absolute", left: 60, top: 80, fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: C.mint, opacity: prog(t, 0.2, 0.7) }}>{text}</div>
);
