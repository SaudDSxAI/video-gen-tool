import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BOARDS } from "./boards";
import { SERIF, MONO, loadMcuFonts } from "./fonts";
import { BoardId, theme } from "./theme";
import { FPS, clamp, prog } from "./common";

loadMcuFonts();
export const useT = () => useCurrentFrame() / FPS;

/** midnight gradient + faint bronze grid, slowly drifting. No glows. */
export const Bg: React.FC<{ t: number }> = ({ t }) => {
  const dx = Math.sin(t * 0.12) * 18, dy = Math.cos(t * 0.1) * 12;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${theme.bg} 0%, #0F121A 55%, ${theme.panel} 100%)` }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: 0.42 }}>
        <defs>
          <pattern id="mcugrid" width="96" height="96" patternUnits="userSpaceOnUse" patternTransform={`translate(${dx} ${dy})`}>
            <path d="M96 0 H0 V96" fill="none" stroke={theme.line} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width="1920" height="1080" fill="url(#mcugrid)" />
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.38) 100%)" }} />
    </AbsoluteFill>
  );
};

/** a board photo (cut-out) with soft shadow, thin gold edge and a one-time light sweep.
 *  (x,y) = top-left, w = width px. */
export const Photo: React.FC<{
  id: BoardId; x: number; y: number; w: number; o?: number; sc?: number; rot?: number; dim?: number;
  glow?: number; sweep?: number; t?: number; children?: React.ReactNode;
}> = ({ id, x, y, w, o = 1, sc = 1, rot = 0, dim = 0, glow = 0, sweep = -1, t = 0, children }) => {
  const b = BOARDS[id];
  const h = w / b.ar;
  const col = theme.boards[id];
  const sp = sweep >= 0 ? clamp((t - sweep) / 1.3) : 0;
  const src = staticFile(`mcu/boards/${id}.png`);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `scale(${sc}) rotate(${rot}deg)`, transformOrigin: "50% 50%" }}>
      <div style={{ position: "absolute", left: "-12%", top: "-12%", width: "124%", height: "124%", background: `radial-gradient(ellipse at 50% 50%, ${col}${Math.round(46 * glow).toString(16).padStart(2, "0")} 0%, transparent 68%)` }} />
      <div style={{ position: "absolute", left: "6%", right: "6%", bottom: -h * 0.07, height: h * 0.12, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.55), transparent 70%)", filter: "blur(8px)" }} />
      <Img src={src} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", filter: `brightness(${1 - dim * 0.55}) saturate(${1 - dim * 0.4}) drop-shadow(0 0 0.7px ${theme.gold}) drop-shadow(0 14px 22px rgba(0,0,0,0.55))` }} />
      {sp > 0 && sp < 1 && (
        <div style={{
          position: "absolute", inset: 0, WebkitMaskImage: `url(${src})`, maskImage: `url(${src})`, WebkitMaskSize: "100% 100%", maskSize: "100% 100%",
          background: `linear-gradient(105deg, transparent 0%, transparent 42%, ${theme.gold}cc 50%, transparent 58%, transparent 100%)`,
          backgroundSize: "300% 100%", backgroundPosition: `${100 - sp * 100}% 0`, mixBlendMode: "screen", opacity: 0.8,
        }} />
      )}
      {children}
    </div>
  );
};

/** thin rectangle drawn on a photo (normalised 0..1 coords), draws on with p (0..1) */
export const Hi: React.FC<{ r: [number, number, number, number]; p: number; color?: string; label?: string; pw: number; ph: number }> = ({ r, p, color = theme.gold, label, pw, ph }) => {
  if (p <= 0) return null;
  const [x, y, w, h] = r;
  return (
    <svg width={pw} height={ph} viewBox={`0 0 ${pw} ${ph}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <rect x={x * pw} y={y * ph} width={w * pw} height={h * ph} rx={6} fill="none" stroke={color} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} style={{ filter: `drop-shadow(0 0 5px ${color})` }} />
      {label && p > 0.6 && <text x={x * pw} y={y * ph - 12} fill={color} fontFamily={MONO} fontWeight={500} fontSize={22} letterSpacing={2} opacity={clamp((p - 0.6) * 4)}>{label}</text>}
    </svg>
  );
};

/** serif scene title with a thin gold line growing under it */
export const Title: React.FC<{ x: number; y: number; text: string; sub?: string; p: number; w?: number; color?: string; size?: number; align?: "left" | "center" }> = ({ x, y, text, sub, p, w = 900, color = theme.text, size = 72, align = "left" }) => (
  <div style={{ position: "absolute", left: align === "center" ? x - w / 2 : x, top: y, width: w, textAlign: align, opacity: clamp(p * 1.6), transform: `translateY(${(1 - p) * 14}px)` }}>
    <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: size, color, letterSpacing: 0.5, lineHeight: 1.05 }}>{text}</div>
    <div style={{ height: 2, background: theme.gold, width: `${p * 100}%`, marginTop: 16, marginLeft: align === "center" ? `${(1 - p) * 50}%` : 0, opacity: 0.9 }} />
    {sub && <div style={{ fontFamily: MONO, fontWeight: 400, fontSize: 24, color: theme.textSoft, letterSpacing: 3, marginTop: 14, textTransform: "uppercase", opacity: clamp((p - 0.4) * 2) }}>{sub}</div>}
  </div>
);

/** one spec row: small label left, big gold value right, thin line under */
export const SpecRow: React.FC<{ x: number; y: number; w?: number; label: string; value: string; unit?: string; color: string; p: number; hot?: number; dim?: number; vsize?: number }> = ({ x, y, w = 600, label, value, unit, color, p, hot = 0, dim = 0, vsize = 60 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 92, opacity: clamp(p * 2) * (1 - dim * 0.65), transform: `translateX(${(1 - p) * 26}px)` }}>
    <div style={{ position: "absolute", left: 0, top: 18, width: 5, height: 56, background: color, opacity: 0.75 + 0.25 * hot }} />
    <div style={{ position: "absolute", left: 26, top: 36, fontFamily: MONO, fontWeight: 400, fontSize: 24, letterSpacing: 3, color: theme.text, opacity: 0.8, textTransform: "uppercase" }}>{label}</div>
    <div style={{ position: "absolute", right: 0, top: 6 + (60 - vsize) * 0.6, fontFamily: MONO, fontWeight: 500, fontSize: vsize, color: theme.gold, textAlign: "right", whiteSpace: "nowrap", textShadow: hot > 0 ? `0 0 ${24 * hot}px ${theme.gold}88` : "none" }}>
      {value}{unit && <span style={{ fontSize: 28, color: theme.textSoft, marginLeft: 12, letterSpacing: 2 }}>{unit}</span>}
    </div>
    <div style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: 1.5, background: theme.line }} />
    <div style={{ position: "absolute", left: 0, bottom: 0, width: `${p * 100}%`, height: 1.5, background: color }} />
  </div>
);

/** amber caution badge */
export const Badge: React.FC<{ x: number; y: number; text: string; p: number; align?: "left" | "right" | "center" }> = ({ x, y, text, p, align = "left" }) => (
  <div style={{
    position: "absolute", left: align === "right" ? undefined : x, right: align === "right" ? 1920 - x : undefined, top: y, opacity: clamp(p * 2), transform: `scale(${0.94 + 0.06 * p})`, transformOrigin: align === "right" ? "100% 50%" : "0% 50%",
    display: "flex", alignItems: "center", gap: 14, padding: "10px 24px", border: `2px solid ${theme.caution}`, borderRadius: 40, background: "rgba(227,162,59,0.10)", whiteSpace: "nowrap",
  }}>
    <svg width={26} height={26} viewBox="0 0 26 26"><path d="M13 3 L24 22 H2 Z" fill="none" stroke={theme.caution} strokeWidth={2.4} strokeLinejoin="round" /><path d="M13 10 V16 M13 19 v0.5" stroke={theme.caution} strokeWidth={2.4} strokeLinecap="round" /></svg>
    <span style={{ fontFamily: MONO, fontWeight: 500, fontSize: 28, letterSpacing: 2, color: theme.caution }}>{text}</span>
  </div>
);

/** neutral gold-outline badge (non-caution fact) */
export const Tag: React.FC<{ x: number; y: number; text: string; p: number; color?: string }> = ({ x, y, text, p, color = theme.gold }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: clamp(p * 2), transform: `scale(${0.94 + 0.06 * p})`, transformOrigin: "0% 50%", padding: "10px 24px", border: `2px solid ${color}`, borderRadius: 40, whiteSpace: "nowrap", fontFamily: MONO, fontWeight: 500, fontSize: 28, letterSpacing: 2, color }}>{text}</div>
);

/** application tag: line icon + serif label */
import { Icon } from "./Icons";
export const AppTag: React.FC<{ x: number; y: number; icon: string; label: string; p: number; color: string; w?: number }> = ({ x, y, icon, label, p, color, w = 360 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p * 2), transform: `translateY(${(1 - p) * 18}px)`, display: "flex", alignItems: "center", gap: 20, padding: "18px 22px", border: `1.5px solid ${theme.line}`, borderTop: `2px solid ${color}`, borderRadius: 10, background: "rgba(20,24,36,0.75)" }}>
    <Icon name={icon} size={62} color={theme.gold} p={clamp(p * 1.5)} sw={3} />
    <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: 32, color: theme.text, lineHeight: 1.12 }}>{label}</div>
  </div>
);

/** scene wrapper: fades in/out, shows only between from and to */
export const Scene: React.FC<React.PropsWithChildren<{ t: number; from: number; to: number; fadeIn?: number; fadeOut?: number }>> = ({ t, from, to, fadeIn = 0.5, fadeOut = 0.45, children }) => {
  if (t < from || t >= to) return null;
  const a = fadeIn <= 0 ? 1 : prog(t, from, from + fadeIn);
  const b = fadeOut <= 0 ? 1 : 1 - prog(t, to - fadeOut, to);
  return <AbsoluteFill style={{ opacity: a * b }}>{children}</AbsoluteFill>;
};
