import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { MONO, MONT, loadCgFonts } from "./fonts";
import { BG, BLUE, ENT, FPS, GREEN, GREY, TOTAL, WHITE, WORDS, clamp, eb, eo, lerp, prog } from "./common";

loadCgFonts();
export const useT = () => useCurrentFrame() / FPS;

/** dark arena: blue glow on the left, green glow on the right; `side` -1 = CPU only, 1 = GPU only, 0 = both */
export const Arena: React.FC<{ t: number; side: number; chapter: string }> = ({ t, side, chapter }) => {
  const l = side <= 0 ? 1 : 0.15, r = side >= 0 ? 1 : 0.15;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: `radial-gradient(ellipse at 15% 25%, rgba(0,113,197,${0.42 * l}) 0%, rgba(0,113,197,0) 55%)` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, background: `radial-gradient(ellipse at 85% 25%, rgba(118,185,0,${0.36 * r}) 0%, rgba(118,185,0,0) 55%)` }} />
      <div style={{ position: "absolute", left: 90, top: 160, fontFamily: MONO, fontWeight: 500, fontSize: 26, letterSpacing: 5, color: GREY, textTransform: "uppercase" }}>Easy Go · {chapter}</div>
      <div style={{ position: "absolute", left: 90, top: 200, width: 900, height: 4, background: "rgba(255,255,255,0.12)" }}>
        <div style={{ width: `${(t / (TOTAL / FPS)) * 100}%`, height: 4, background: `linear-gradient(90deg, ${BLUE}, ${GREEN})` }} />
      </div>
    </AbsoluteFill>
  );
};

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.2;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** AI picture in a glowing frame, slow push */
export const Pic: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; color: string; z0?: number; z1?: number; ox?: number; oy?: number; dur?: number; o?: number; from?: "up" | "left" | "right" }> = ({ t, at, img, x, y, w, h, color, z0 = 1.04, z1 = 1.14, ox = 50, oy = 50, dur = 6, o = 1, from = "up" }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const dx = from === "left" ? -80 : from === "right" ? 80 : 0, dy = from === "up" ? 60 : 0;
  const z = lerp(z0, z1, eo(prog(t, at, at + dur)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translate(${(1 - p) * dx}px, ${(1 - p) * dy}px)`, border: `4px solid ${color}`, borderRadius: 18, overflow: "hidden", boxShadow: `0 0 40px ${color}66` }}>
      <Img src={staticFile(`cpugpu/img/${img}.jpg`)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%` }} />
    </div>
  );
};

export const Big: React.FC<{ t: number; at: number; x: number; y: number; w?: number; text: string; size: number; color: string; align?: "left" | "center" | "right"; glow?: boolean }> = ({ t, at, x, y, w = 900, text, size, color, align = "left", glow }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: clamp(p), transform: `scale(${0.75 + 0.25 * p})`, transformOrigin: align === "left" ? "0% 50%" : align === "right" ? "100% 50%" : "50% 50%", fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1, color, textShadow: glow ? `0 0 30px ${color}88` : "none", whiteSpace: "nowrap" }}>{text}</div>;
};

export const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string; color: string; dark?: boolean; size?: number; center?: boolean }> = ({ t, at, x, y, text, color, dark, size = 38, center }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(${center ? "-50%" : "0"}, ${(1 - p) * 20}px) scale(${0.8 + 0.2 * p})`, opacity: clamp(p), background: dark ? "transparent" : color, border: `4px solid ${color}`, color: dark ? color : BG, fontFamily: MONT, fontWeight: 800, fontSize: size, padding: "8px 22px", borderRadius: 10, whiteSpace: "nowrap", letterSpacing: 1 }}>{text}</div>;
};

export const Small: React.FC<{ x: number; y: number; w?: number; text: string; o?: number; color?: string; size?: number; align?: "left" | "center" }> = ({ x, y, w = 900, text, o = 1, color = GREY, size = 22, align = "left" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, fontFamily: MONO, fontWeight: 500, fontSize: size, letterSpacing: 2, color, textTransform: "uppercase" }}>{text}</div>
);

/** captions: white words, the spoken word on a block (blue in CPU parts, green in GPU parts) */
const phrases = (() => {
  const out: typeof WORDS[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 4 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 2) || (nx && nx.start - wd.end > 0.5) || (nx && nx.line !== wd.line && cur.length >= 2);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
export const Caps: React.FC<{ t: number; top: number; accent: (t: number, word: string) => string }> = ({ t, top, accent }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.5) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.12));
  return (
    <div style={{ position: "absolute", left: 60, width: 960, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      {p.map((wd, k) => {
        const nx = p[k + 1];
        const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
        const spoken = tt >= wd.end;
        const ac = accent(t, wd.word);
        return <span key={k} style={{ display: "inline-block", margin: "4px 6px", padding: "0 12px", borderRadius: 8, fontFamily: MONT, fontWeight: 800, fontSize: 76, lineHeight: 1.15, textTransform: "uppercase", color: on ? (ac === GREEN ? BG : WHITE) : WHITE, background: on ? ac : "transparent", opacity: on || spoken ? 1 : 0.45 }}>{wd.word.replace(/[.,;:?!]$/, "")}</span>;
      })}
    </div>
  );
};
