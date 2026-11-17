import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { SANS, SERIF, loadDtFonts } from "./fonts";
import { C, FPS, Mode, TH, TOTAL, WORDS, appear, clamp, eb, eo, lerp, prog } from "./common";

loadDtFonts();
export const useT = () => useCurrentFrame() / FPS;
export type Th = (typeof TH)[Mode];

/** one scene = a time window with a background; children are positioned in 1920x1080 */
export const Scene: React.FC<{ t: number; from: number; to: number; mode: Mode; children: React.ReactNode }> = ({ t, from, to, mode, children }) => {
  const fade = 0.35;
  if (t < from - 0.02 || t > to + fade + 0.02) return null;
  const o = Math.min(prog(t, from, from + fade), 1 - prog(t, to, to + fade));
  const bg =
    mode === "light" ? C.bg
    : mode === "dark" ? `linear-gradient(135deg, ${C.dark} 0%, ${C.deep} 100%)`
    : `linear-gradient(135deg, ${C.teal} 0%, ${C.tealD} 100%)`;
  const dx = Math.sin((t - from) * 0.35) * 40, dy = Math.cos((t - from) * 0.28) * 30;
  const circ = (x: number, y: number, r: number, col: string, a: number) => (
    <div style={{ position: "absolute", left: x - r + dx, top: y - r + dy, width: r * 2, height: r * 2, borderRadius: "50%", background: col, opacity: a }} />
  );
  return (
    <AbsoluteFill style={{ opacity: o, background: bg, overflow: "hidden" }}>
      {mode === "light" && <>{circ(1700, 160, 330, C.soft, 1)}{circ(120, 980, 260, "#E9EEEE", 1)}</>}
      {mode === "dark" && <>{circ(1750, 120, 360, C.teal, 0.16)}{circ(100, 1000, 300, C.orange, 0.07)}</>}
      {mode === "teal" && <>{circ(1700, 140, 340, C.tealL, 0.35)}{circ(140, 980, 280, C.sand, 0.14)}</>}
      {children}
    </AbsoluteFill>
  );
};

/** section number + title, top-left */
export const Header: React.FC<{ t: number; at: number; no: string; title: string; th: Th }> = ({ t, at, no, title, th }) => {
  const p = eb(prog(t, at, at + 0.5)), q = eo(prog(t, at + 0.15, at + 0.7));
  return (
    <div style={{ position: "absolute", left: 80, top: 52, display: "flex", alignItems: "center", gap: 22, opacity: clamp(p), transform: `translateX(${(1 - p) * -50}px)` }}>
      <div style={{ width: 70, height: 70, borderRadius: 35, background: C.orange, color: "#fff", fontFamily: SERIF, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 8px 20px rgba(233,130,91,0.45)" }}>{no}</div>
      <div>
        <div style={{ fontFamily: SERIF, fontSize: 60, color: th.text, lineHeight: 1 }}>{title}</div>
        <div style={{ height: 5, width: 300 * q, background: th.accent, borderRadius: 3, marginTop: 8 }} />
      </div>
    </div>
  );
};

/** 3:2 picture card with slow push, sliding in from the right */
export const PictureCard: React.FC<{ t: number; at: number; to: number; img: string; x?: number; y?: number; w?: number; h?: number; th: Th; z1?: number; px?: number; py?: number }> = ({ t, at, to, img, x = 1130, y = 150, w = 720, h = 480, th, z1 = 1.1, px = 0, py = 0 }) => {
  const p = eb(prog(t, at, at + 0.6)), o = Math.min(clamp(p), 1 - prog(t, to - 0.1, to + 0.3));
  const z = lerp(1.02, z1, prog(t, at, to));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `translateX(${(1 - p) * 120}px) rotate(${(1 - p) * 2.5}deg)`, borderRadius: 38, overflow: "hidden", border: `7px solid ${th.accent}`, boxShadow: "0 28px 60px rgba(0,0,0,0.28)", background: C.bg }}>
      <Img src={staticFile(`dt_ai-engineer/img/${img}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, objectFit: "cover", transform: `translate(${px * prog(t, at, to)}px, ${py * prog(t, at, to)}px) scale(${z})` }} />
    </div>
  );
};

/** a rounded box in a diagram (pops in) */
export const Node: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; label: string; sub?: string; th: Th; fill?: string; color?: string; size?: number; border?: string; o?: number; glow?: boolean }> = ({ t, at, x, y, w, h, label, sub, th, fill, color, size = 34, border, o = 1, glow }) => {
  const p = eb(prog(t, at, at + 0.45));
  if (t < at) return null;
  const pulse = glow ? 1 + 0.025 * Math.sin((t - at) * 5) : 1;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `scale(${(0.6 + 0.4 * p) * pulse})`, background: fill ?? th.node, border: `3px solid ${border ?? th.nodeB}`, borderRadius: 26, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 14px", boxShadow: fill ? "0 14px 30px rgba(0,0,0,0.18)" : "0 10px 24px rgba(0,0,0,0.10)", fontFamily: SANS, fontWeight: 700, fontSize: size, color: color ?? th.text, lineHeight: 1.12 }}>
      <div>{label}</div>
      {sub && <div style={{ fontWeight: 500, fontSize: size * 0.62, marginTop: 6, opacity: 0.85 }}>{sub}</div>}
    </div>
  );
};

/** horizontal arrow that draws itself, with a travelling dot afterwards */
export const Arrow: React.FC<{ t: number; at: number; x1: number; x2: number; y: number; color: string; dot?: boolean }> = ({ t, at, x1, x2, y, color, dot = true }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.4));
  const len = (x2 - x1) * p;
  const d = (((t - at - 0.4) * 0.9) % 1 + 1) % 1;
  return (
    <div style={{ position: "absolute", left: x1, top: y - 4, width: x2 - x1, height: 8 }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: len, height: 8, background: color, borderRadius: 4 }} />
      {p > 0.95 && <div style={{ position: "absolute", left: x2 - x1 - 22, top: -10, width: 0, height: 0, borderTop: "14px solid transparent", borderBottom: "14px solid transparent", borderLeft: `24px solid ${color}` }} />}
      {dot && t > at + 0.5 && <div style={{ position: "absolute", left: (x2 - x1 - 30) * d, top: -4, width: 16, height: 16, borderRadius: 8, background: C.orange }} />}
    </div>
  );
};

export const VArrow: React.FC<{ t: number; at: number; x: number; y1: number; y2: number; color: string }> = ({ t, at, x, y1, y2, color }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.35));
  return (
    <div style={{ position: "absolute", left: x - 4, top: y1, width: 8, height: y2 - y1 }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 8, height: (y2 - y1) * p, background: color, borderRadius: 4 }} />
      {p > 0.95 && <div style={{ position: "absolute", left: -10, top: y2 - y1 - 18, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: `22px solid ${color}` }} />}
    </div>
  );
};

/** small pill */
export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; bg: string; color?: string; size?: number; pad?: number; o?: number }> = ({ t, at, x, y, text, bg, color = "#fff", size = 30, pad = 26, o = 1 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.4));
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 24}px) scale(${0.85 + 0.15 * p})`, background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, padding: `${size * 0.4}px ${pad}px`, borderRadius: 60, whiteSpace: "nowrap", boxShadow: "0 8px 20px rgba(0,0,0,0.16)" }}>{text}</div>
  );
};

/** chat bubble (customer message), pops in with a small tail */
export const Bubble: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; bg?: string; color?: string; size?: number; tail?: "left" | "right" }> = ({ t, at, x, y, w, text, bg = C.white, color = C.ink, size = 36, tail = "left" }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.45));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p), transform: `scale(${0.7 + 0.3 * p})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
      <div style={{ background: bg, color, fontFamily: SANS, fontWeight: 600, fontSize: size, lineHeight: 1.2, padding: "22px 30px", borderRadius: 30, boxShadow: "0 12px 26px rgba(0,0,0,0.18)" }}>{text}</div>
      <div style={{ position: "absolute", bottom: -16, [tail]: 34, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `20px solid ${bg}` }} />
    </div>
  );
};

/** big text that rises in */
export const Say: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; size: number; color: string; serif?: boolean; weight?: number; align?: "left" | "center"; to?: number }> = ({ t, at, x, y, w, text, size, color, serif, weight = 700, align = "left", to }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.5));
  const o = to !== undefined ? Math.min(p, 1 - prog(t, to, to + 0.3)) : p;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, transform: `translateY(${(1 - p) * 30}px)`, fontFamily: serif ? SERIF : SANS, fontWeight: serif ? 400 : weight, fontSize: size, lineHeight: 1.12, color }}>{text}</div>
  );
};

/** a check mark badge that pops in */
export const Check: React.FC<{ t: number; at: number; x: number; y: number; r?: number; color?: string; bad?: boolean }> = ({ t, at, x, y, r = 26, color = C.green, bad }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + 0.35));
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: bad ? C.orange : color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 800, fontSize: r * 1.2, transform: `scale(${clamp(p)})` }}>{bad ? "!" : "✓"}</div>
  );
};

/** captions: pill at the bottom, current word underlined in orange */
const phrases = (() => {
  const out: (typeof WORDS)[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 8 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 4) || (nx && nx.start - wd.end > 0.6) || (nx && nx.line !== wd.line);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
export const Caps: React.FC<{ t: number }> = ({ t }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.45) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.14));
  return (
    <div style={{ position: "absolute", left: 0, width: 1920, top: 902, display: "flex", justifyContent: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      <div style={{ background: "rgba(36,51,56,0.93)", borderRadius: 24, padding: "14px 34px", maxWidth: 1500, textAlign: "center", boxShadow: "0 14px 34px rgba(0,0,0,0.28)" }}>
        {p.map((wd, k) => {
          const nx = p[k + 1];
          const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
          const spoken = tt >= wd.end;
          return (
            <span key={k} style={{ display: "inline-block", margin: "0 8px", fontFamily: SANS, fontWeight: 600, fontSize: 48, lineHeight: 1.3, color: on || spoken ? "#FFFFFF" : "rgba(255,255,255,0.5)", borderBottom: `6px solid ${on ? C.orange : "transparent"}` }}>{wd.word.replace(/[.,;:]$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
};

/** slim progress line at the very top */
export const TopLine: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 8, background: "rgba(0,0,0,0.12)" }}>
    <div style={{ width: `${(t / (TOTAL / FPS)) * 100}%`, height: 8, background: C.orange }} />
  </div>
);
