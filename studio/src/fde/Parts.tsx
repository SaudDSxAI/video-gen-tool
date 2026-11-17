import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { MONO, MONT, loadFdeFonts } from "./fonts";
import { COBALT, ENT, FPS, GREY, INK, LEMON, PAPER, TOTAL, WORDS, clamp, eb, eo, lerp, prog } from "./common";

loadFdeFonts();
export const useT = () => useCurrentFrame() / FPS;

/** paper background + chapter tag (kept below the top 150 px) */
export const Paper: React.FC<{ t: number; chapter: string }> = ({ t, chapter }) => (
  <AbsoluteFill style={{ background: PAPER }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.55) 0%, rgba(244,241,234,0) 60%, rgba(120,100,60,0.10) 100%)" }} />
    <div style={{ position: "absolute", left: 90, top: 158, fontFamily: MONO, fontWeight: 500, fontSize: 26, letterSpacing: 5, color: COBALT, textTransform: "uppercase" }}>Easy Go · {chapter}</div>
    <div style={{ position: "absolute", left: 90, top: 198, width: 900, height: 4, background: "rgba(17,17,17,0.12)" }}>
      <div style={{ width: `${(t / (TOTAL / FPS)) * 100}%`, height: 4, background: COBALT }} />
    </div>
  </AbsoluteFill>
);

/** scene wrapper with a short fade */
export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.2;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** an AI picture in an ink frame with a cobalt offset shadow; slow push; enters in ENT */
export const Frame: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; rot?: number; z0?: number; z1?: number; ox?: number; oy?: number; dur?: number; o?: number }> = ({ t, at, img, x, y, w, h, rot = -1.2, z0 = 1.02, z1 = 1.1, ox = 50, oy = 50, dur = 6, o = 1 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  const z = lerp(z0, z1, eo(prog(t, at, at + dur)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 60}px) rotate(${rot * p}deg)`, border: `8px solid ${INK}`, boxShadow: `16px 16px 0 ${COBALT}`, overflow: "hidden", background: "#fff" }}>
      <Img src={staticFile(`fde/img/${img}.jpg`)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%` }} />
    </div>
  );
};

/** lemon highlighter behind text, wipes in */
export const Mark: React.FC<{ t: number; at: number; x: number; y: number; w?: number; text: string; size: number; color?: string; align?: "left" | "center"; bg?: string }> = ({ t, at, x, y, w = 900, text, size, color = INK, align = "left", bg = LEMON }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align }}>
      <span style={{ position: "relative", display: "inline-block", fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.12, color, padding: "0 16px" }}>
        <span style={{ position: "absolute", left: 0, top: "8%", height: "86%", width: `${p * 100}%`, background: bg, zIndex: 0 }} />
        <span style={{ position: "relative", zIndex: 1, opacity: 0.2 + 0.8 * p }}>{text}</span>
      </span>
    </div>
  );
};

/** yellow sticky note */
export const Sticky: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; text: string; no?: string; rot?: number; size?: number }> = ({ t, at, x, y, w, h, text, no, rot = -3, size = 40 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p), transform: `rotate(${rot}deg) scale(${0.7 + 0.3 * p})`, background: LEMON, boxShadow: "6px 10px 0 rgba(17,17,17,0.18)", padding: "20px 22px", boxSizing: "border-box", fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.1, color: INK }}>
      {no && <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: 26, color: COBALT, marginBottom: 8 }}>{no}</div>}
      {text}
    </div>
  );
};

/** cobalt rubber stamp */
export const Stamp: React.FC<{ t: number; at: number; x: number; y: number; text: string; rot?: number; size?: number; color?: string }> = ({ t, at, x, y, text, rot = -10, size = 64, color = COBALT }) => {
  if (t < at) return null;
  const p = prog(t, at, at + 0.18);
  const sc = lerp(1.6, 1, eo(p));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`, opacity: clamp(p * 1.5), border: `7px solid ${color}`, borderRadius: 12, padding: "4px 22px", fontFamily: MONT, fontWeight: 800, fontSize: size, letterSpacing: 4, color, background: "rgba(244,241,234,0.85)", whiteSpace: "nowrap" }}>{text}</div>
  );
};

export const Small: React.FC<{ x: number; y: number; w?: number; text: string; o?: number; color?: string; size?: number; align?: "left" | "center" }> = ({ x, y, w = 900, text, o = 1, color = GREY, size = 22, align = "left" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, fontFamily: MONO, fontWeight: 500, fontSize: size, letterSpacing: 2, color, textTransform: "uppercase" }}>{text}</div>
);

/** captions: ink words, the spoken word on a lemon block */
const phrases = (() => {
  const out: typeof WORDS[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 4 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 2) || (nx && nx.start - wd.end > 0.5) || (nx && nx.line !== wd.line && cur.length >= 2);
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
    <div style={{ position: "absolute", left: 60, width: 960, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      {p.map((wd, k) => {
        const nx = p[k + 1];
        const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
        const spoken = tt >= wd.end;
        return (
          <span key={k} style={{ display: "inline-block", margin: "4px 6px", padding: "0 12px", fontFamily: MONT, fontWeight: 800, fontSize: 76, lineHeight: 1.15, textTransform: "uppercase", color: INK, background: on ? LEMON : "transparent", opacity: on || spoken ? 1 : 0.4, transform: on ? "rotate(-1deg)" : "none" }}>{wd.word.replace(/[.,;:?!]$/, "")}</span>
        );
      })}
    </div>
  );
};
export { eb };
