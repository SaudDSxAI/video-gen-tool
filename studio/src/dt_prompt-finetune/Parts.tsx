import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SANS, SERIF, loadFonts } from "./fonts";
import { C, FPS, WORDS, clamp, eb, eo, lerp, prog } from "./common";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export type Mode = "light" | "navy" | "green";

export const Scene: React.FC<{ t: number; from: number; to: number; mode: Mode; children: React.ReactNode }> = ({ t, from, to, mode, children }) => {
  const fade = 0.35;
  if (t < from - 0.02 || t > to + fade + 0.02) return null;
  const o = Math.min(prog(t, from, from + fade), 1 - prog(t, to, to + fade));
  const bg = mode === "light" ? C.bg : mode === "navy" ? `linear-gradient(160deg, ${C.navy} 0%, ${C.navyD} 100%)` : `linear-gradient(160deg, ${C.green} 0%, ${C.greenD} 100%)`;
  const dx = Math.sin((t - from) * 0.4) * 36, dy = Math.cos((t - from) * 0.3) * 30;
  const circ = (x: number, y: number, r: number, col: string, a: number) => (
    <div style={{ position: "absolute", left: x - r + dx, top: y - r + dy, width: r * 2, height: r * 2, borderRadius: "50%", background: col, opacity: a }} />
  );
  return (
    <AbsoluteFill style={{ opacity: o, background: bg, overflow: "hidden" }}>
      {mode === "light" && <>{circ(940, 230, 280, C.soft, 1)}{circ(60, 1080, 220, C.sun, 0.3)}</>}
      {mode === "navy" && <>{circ(960, 200, 300, C.green, 0.18)}{circ(80, 1100, 240, C.pink, 0.1)}</>}
      {mode === "green" && <>{circ(940, 220, 300, "#FFFFFF", 0.1)}{circ(80, 1100, 240, C.sun, 0.2)}</>}
      {children}
    </AbsoluteFill>
  );
};

/** serif title that slides in with a coloured underline */
export const Title: React.FC<{ t: number; at: number; text: string; color: string; line: string; y?: number; size?: number }> = ({ t, at, text, color, line, y = 170, size = 96 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.5)), q = eo(prog(t, at + 0.15, at + 0.75));
  return (
    <div style={{ position: "absolute", left: 60, top: y, width: 960, textAlign: "center", opacity: clamp(p), transform: `translateY(${(1 - p) * -40}px)` }}>
      <div style={{ fontFamily: SERIF, fontSize: size, lineHeight: 1.02, color }}>{text}</div>
      <div style={{ height: 8, width: 360 * q, background: line, borderRadius: 4, margin: "14px auto 0" }} />
    </div>
  );
};

export const Say: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; size: number; color: string; serif?: boolean; weight?: number; align?: "left" | "center" }> = ({ t, at, x, y, w, text, size, color, serif, weight = 700, align = "center" }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.5));
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: p, transform: `translateY(${(1 - p) * 34}px)`, fontFamily: serif ? SERIF : SANS, fontWeight: serif ? 400 : weight, fontSize: size, lineHeight: 1.1, color }}>{text}</div>;
};

export const Card: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; fill?: string; border?: string; children?: React.ReactNode; o?: number; dir?: "up" | "left" | "right" }> = ({ t, at, x, y, w, h, fill = C.white, border = "transparent", children, o = 1, dir = "up" }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.5));
  const tx = dir === "left" ? (1 - p) * -160 : dir === "right" ? (1 - p) * 160 : 0, ty = dir === "up" ? (1 - p) * 70 : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translate(${tx}px, ${ty}px) scale(${0.9 + 0.1 * p})`, background: fill, border: `6px solid ${border}`, borderRadius: 44, boxShadow: "0 22px 50px rgba(16,32,46,0.18)", boxSizing: "border-box" }}>{children}</div>
  );
};

export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; bg: string; color?: string; size?: number; pad?: number; o?: number; center?: boolean; strike?: boolean }> = ({ t, at, x, y, text, bg, color = "#fff", size = 40, pad = 34, o = 1, center, strike }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.4));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${center ? "-50%" : "0"}, ${(1 - p) * 26}px) scale(${0.8 + 0.2 * p})`, opacity: clamp(p) * o, background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, padding: `${size * 0.36}px ${pad}px`, borderRadius: 80, whiteSpace: "nowrap", boxShadow: "0 10px 24px rgba(16,32,46,0.2)", textDecoration: strike ? "line-through" : "none", textDecorationThickness: 6 }}>{text}</div>
  );
};

export const Bubble: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; bg?: string; color?: string; size?: number; tail?: "left" | "right" }> = ({ t, at, x, y, w, text, bg = C.white, color = C.ink, size = 44, tail = "left" }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.45));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p), transform: `scale(${0.7 + 0.3 * p})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
      <div style={{ background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, lineHeight: 1.18, padding: "26px 34px", borderRadius: 40, boxShadow: "0 16px 34px rgba(16,32,46,0.2)", textAlign: "center" }}>{text}</div>
      <div style={{ position: "absolute", bottom: -20, [tail]: 46, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderTop: `24px solid ${bg}` }} />
    </div>
  );
};

export const Check: React.FC<{ t: number; at: number; x: number; y: number; r?: number; color?: string }> = ({ t, at, x, y, r = 34, color = C.green }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.35));
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: r * 1.2, transform: `scale(${clamp(p)})` }}>✓</div>;
};

/** the friendly robot (the AI model). cx,cy = centre of the head */
export const Robot: React.FC<{ t: number; at: number; cx: number; cy: number; s?: number; body?: string; glow?: string; mouth?: "smile" | "o" | "think"; light?: string }> = ({ t, at, cx, cy, s = 1, body = C.navy, glow = C.sun, mouth = "smile", light = C.white }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.55));
  const blink = (t % 3.2) > 3.08 ? 0.15 : 1;
  const bob = Math.sin(t * 2.4) * 8 * s;
  return (
    <div style={{ position: "absolute", left: cx - 150 * s, top: cy - 150 * s + bob, width: 300 * s, height: 400 * s, opacity: clamp(p), transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: "50% 40%" }}>
      <svg width={300 * s} height={400 * s} viewBox="0 0 300 400">
        <rect x="140" y="6" width="20" height="42" fill={body} />
        <circle cx="150" cy="-4" r="22" fill={glow} />
        <rect x="20" y="40" width="260" height="230" rx="62" fill={body} />
        <rect x="52" y="80" width="196" height="140" rx="38" fill={light} />
        <ellipse cx="108" cy="140" rx="19" ry={19 * blink} fill={C.ink} />
        <ellipse cx="192" cy="140" rx="19" ry={19 * blink} fill={C.ink} />
        {mouth === "smile" && <path d="M112 182 q38 28 76 0" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round" />}
        {mouth === "o" && <ellipse cx="150" cy="190" rx="14" ry="16" fill={C.ink} />}
        {mouth === "think" && <path d="M120 192 h60" stroke={C.ink} strokeWidth="9" fill="none" strokeLinecap="round" />}
        <rect x="70" y="282" width="160" height="104" rx="34" fill={C.green} />
        <circle cx="150" cy="334" r="26" fill="#fff" />
      </svg>
    </div>
  );
};

/** captions: white pill in the safe zone, current word on a yellow chip */
const phrases = (() => {
  const out: (typeof WORDS)[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 5 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 3) || (nx && nx.start - wd.end > 0.6) || (nx && nx.line !== wd.line);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
export const Caps: React.FC<{ t: number }> = ({ t }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.4) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.12));
  return (
    <div style={{ position: "absolute", left: 0, width: 1080, top: 1330, display: "flex", justifyContent: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      <div style={{ background: "#FFFFFF", borderRadius: 36, padding: "20px 30px", maxWidth: 960, textAlign: "center", boxShadow: "0 16px 38px rgba(16,32,46,0.28)" }}>
        {p.map((wd, k) => {
          const nx = p[k + 1];
          const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
          const spoken = tt >= wd.end;
          return (
            <span key={k} style={{ display: "inline-block", margin: "4px 6px", padding: "2px 14px", borderRadius: 18, fontFamily: SANS, fontWeight: 700, fontSize: 62, lineHeight: 1.25, color: C.navy, background: on ? C.sun : "transparent", opacity: on || spoken ? 1 : 0.45 }}>{wd.word.replace(/[.,;:]$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
};
export { lerp };
