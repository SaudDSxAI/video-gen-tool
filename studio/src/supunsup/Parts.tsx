import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { MONT } from "../fonts";
import { BG, BG2, FPS, INK, clamp, eo, pop } from "./common";

export const useT = () => useCurrentFrame() / FPS;

/** deep indigo background with slow soft glows and a faint dot grid */
export const Bg: React.FC<{ t: number; tint?: string }> = ({ t, tint = "#7a4dff" }) => (
  <AbsoluteFill style={{ background: BG }}>
    <div style={{ position: "absolute", left: -200 + Math.sin(t * 0.5) * 60, top: 200 + Math.cos(t * 0.4) * 80, width: 900, height: 900, borderRadius: 900, background: `radial-gradient(circle, ${tint}55 0%, transparent 70%)` }} />
    <div style={{ position: "absolute", left: 500 + Math.cos(t * 0.45) * 70, top: 1000 + Math.sin(t * 0.35) * 90, width: 800, height: 800, borderRadius: 800, background: "radial-gradient(circle, #ff4fa044 0%, transparent 70%)" }} />
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: 0.35 }}>
      <defs><pattern id="dots" width="54" height="54" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2.2" fill="#3b2c78" /></pattern></defs>
      <rect width="1080" height="1920" fill="url(#dots)" />
    </svg>
  </AbsoluteFill>
);

/** a picture card. (x,y) = top-left; scale grows from the centre */
export const Tile: React.FC<{
  img: string; x: number; y: number; s: number; rot?: number; sc?: number; o?: number; ring?: string; ringW?: number; gray?: number; glow?: number; r?: number; dim?: number;
}> = ({ img, x, y, s, rot = 0, sc = 1, o = 1, ring = "#ffffff", ringW = 8, gray = 0, glow = 0, r = 30, dim = 0 }) => (
  <div style={{
    position: "absolute", left: x, top: y, width: s, height: s, opacity: o, transform: `rotate(${rot}deg) scale(${sc})`, borderRadius: r, border: `${ringW}px solid ${ring}`,
    boxShadow: `0 20px 44px rgba(0,0,0,0.5), 0 0 ${glow}px ${ring}`, overflow: "hidden", background: "#000",
  }}>
    <Img src={staticFile(`supunsup/${img}.png`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: `grayscale(${gray}) brightness(${1 - dim})` }} />
  </div>
);

/** label pill, centred on (x,y) */
export const Pill: React.FC<{ x: number; y: number; text: string; color: string; sc?: number; size?: number; rot?: number; textColor?: string; o?: number; strike?: number }> = ({
  x, y, text, color, sc = 1, size = 46, rot = 0, textColor = INK, o = 1, strike = 0,
}) => (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`, opacity: o, padding: `${size * 0.14}px ${size * 0.5}px`, borderRadius: size,
    background: color, color: textColor, fontFamily: MONT, fontWeight: 800, fontSize: size, letterSpacing: 2, whiteSpace: "nowrap", border: "5px solid #fff", boxShadow: "0 10px 26px rgba(0,0,0,0.45)",
  }}>
    {text}
    {strike > 0 && <div style={{ position: "absolute", left: -10, top: "50%", width: `${strike * 112}%`, height: 9, background: RED_, borderRadius: 5, transform: "rotate(-8deg)", boxShadow: "0 0 0 3px #fff" }} />}
  </div>
);
const RED_ = "#ff4d6d";

/** big headline text */
export const Big: React.FC<{ x: number; y: number; text: string; color: string; size?: number; align?: "left" | "center" | "right"; o?: number; sc?: number; rot?: number; w?: number }> = ({
  x, y, text, color, size = 90, align = "left", o = 1, sc = 1, rot = 0, w: width = 900,
}) => (
  <div style={{
    position: "absolute", left: align === "center" ? x - width / 2 : align === "right" ? x - width : x, top: y, width, textAlign: align, opacity: o, transform: `scale(${sc}) rotate(${rot}deg)`,
    fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.02, color, WebkitTextStroke: `${size * 0.11}px ${INK}`, paintOrder: "stroke fill", letterSpacing: 1, whiteSpace: "pre-line",
  }}>{text}</div>
);

/** mortarboard (teacher) icon, centred on (x,y), ~120 wide */
export const Cap: React.FC<{ x: number; y: number; s?: number; color?: string; o?: number; rot?: number; x_?: number }> = ({ x, y, s = 1, color = "#b6ff3b", o = 1, rot = 0, x_ = 0 }) => (
  <svg width={200} height={160} viewBox="-100 -80 200 160" style={{ position: "absolute", left: x - 100, top: y - 80, opacity: o, transform: `scale(${s}) rotate(${rot}deg)`, overflow: "visible" }}>
    <path d="M-64 14 V52 C-64 70 64 70 64 52 V14 L0 40 Z" fill="#241a55" stroke={color} strokeWidth={8} strokeLinejoin="round" />
    <path d="M0 -50 L92 -10 L0 30 L-92 -10 Z" fill="#241a55" stroke={color} strokeWidth={9} strokeLinejoin="round" />
    <path d="M70 -2 V50" stroke={color} strokeWidth={7} strokeLinecap="round" />
    <circle cx={70} cy={56} r={9} fill={color} />
    {x_ > 0 && <path d="M-80 -60 L80 70 M80 -60 L-80 70" stroke={RED_} strokeWidth={16} strokeLinecap="round" opacity={x_} />}
  </svg>
);

/** scene wrapper: fades in with a small punch-in, stays until `to` */
export const Scene: React.FC<React.PropsWithChildren<{ t: number; from: number; to: number; punch?: number; fade?: number }>> = ({ t, from, to, punch = 0.04, fade = 0.22, children }) => {
  if (t < from || t >= to) return null;
  const k = fade <= 0 ? 1 : eo(clamp((t - from) / fade));
  return <AbsoluteFill style={{ opacity: k, transform: `scale(${1 + punch * (1 - k)})` }}>{children}</AbsoluteFill>;
};
export { pop };
