import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SANS, SERIF, loadFonts } from "./fonts";
import { C, ENT, FPS, WORDS, clamp, eb, eo, prog } from "./common";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export type Mode = "cream" | "indigo" | "coral";

export const Scene: React.FC<{ t: number; from: number; to: number; mode: Mode; children: React.ReactNode }> = ({ t, from, to, mode, children }) => {
  const fade = 0.3;
  if (t < from - 0.02 || t > to + fade + 0.02) return null;
  const o = Math.min(prog(t, from, from + fade), 1 - prog(t, to, to + fade));
  const bg = mode === "cream" ? C.bg : mode === "indigo" ? `linear-gradient(160deg, ${C.indigo} 0%, ${C.indigoD} 100%)` : `linear-gradient(160deg, ${C.coral} 0%, #D65A41 100%)`;
  const dx = Math.sin((t - from) * 0.4) * 36, dy = Math.cos((t - from) * 0.3) * 30;
  const circ = (x: number, y: number, r: number, col: string, a: number) => (
    <div style={{ position: "absolute", left: x - r + dx, top: y - r + dy, width: r * 2, height: r * 2, borderRadius: "50%", background: col, opacity: a }} />
  );
  return (
    <AbsoluteFill style={{ opacity: o, background: bg, overflow: "hidden" }}>
      {mode === "cream" && <>{circ(950, 240, 290, C.soft, 1)}{circ(50, 1120, 230, C.sun, 0.28)}</>}
      {mode === "indigo" && <>{circ(960, 200, 300, C.coral, 0.16)}{circ(80, 1100, 240, C.mint, 0.12)}</>}
      {mode === "coral" && <>{circ(940, 220, 300, "#FFFFFF", 0.12)}{circ(80, 1100, 240, C.sun, 0.22)}</>}
      {children}
    </AbsoluteFill>
  );
};

/** number badge + serif title, centred, slides in */
export const NumTitle: React.FC<{ t: number; at: number; no: string; text: string; color: string; badge?: string; y?: number; size?: number }> = ({ t, at, no, text, color, badge = C.coral, y = 165, size = 92 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT)), q = eo(prog(t, at + 0.1, at + 0.5));
  return (
    <div style={{ position: "absolute", left: 40, top: y, width: 1000, opacity: clamp(p), transform: `translateY(${(1 - p) * -36}px)` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 26 }}>
        <div style={{ width: 112, height: 112, borderRadius: 56, background: badge, color: "#fff", fontFamily: SERIF, fontSize: 76, display: "flex", alignItems: "center", justifyContent: "center", flex: "none", boxShadow: "0 12px 26px rgba(0,0,0,0.25)" }}>{no}</div>
        <div style={{ fontFamily: SERIF, fontSize: size, lineHeight: 1.02, color }}>{text}</div>
      </div>
      <div style={{ height: 8, width: 520 * q, background: C.sun, borderRadius: 4, margin: "16px auto 0" }} />
    </div>
  );
};

export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; bg: string; color?: string; size?: number; pad?: number; o?: number; center?: boolean; icon?: React.ReactNode }> = ({ t, at, x, y, text, bg, color = "#fff", size = 46, pad = 34, o = 1, center, icon }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${center ? "-50%" : "0"}, ${(1 - p) * 26}px) scale(${0.8 + 0.2 * p})`, opacity: clamp(p) * o, background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, padding: `${size * 0.34}px ${pad}px`, borderRadius: 80, whiteSpace: "nowrap", boxShadow: "0 10px 24px rgba(30,27,46,0.22)", display: "flex", alignItems: "center", gap: 14 }}>{icon}{text}</div>
  );
};

export const Bubble: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; bg?: string; color?: string; size?: number; tail?: "left" | "right" }> = ({ t, at, x, y, w, text, bg = C.white, color = C.ink, size = 44, tail = "left" }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p), transform: `scale(${0.7 + 0.3 * p})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
      <div style={{ background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, lineHeight: 1.18, padding: "22px 30px", borderRadius: 38, boxShadow: "0 16px 34px rgba(30,27,46,0.22)", textAlign: "center" }}>{text}</div>
      <div style={{ position: "absolute", bottom: -20, [tail]: 46, width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderTop: `24px solid ${bg}` }} />
    </div>
  );
};

/** small white card (a question, an answer, an option) */
export const MiniCard: React.FC<{ x: number; y: number; w: number; h: number; head: string; headColor: string; line?: string; bg?: string; o?: number; scale?: number; rot?: number; border?: string; check?: boolean }> = ({ x, y, w, h, head, headColor, line, bg = "#fff", o = 1, scale = 1, rot = 0, border = "transparent", check }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `rotate(${rot}deg) scale(${scale})`, background: bg, border: `6px solid ${border}`, borderRadius: 30, boxSizing: "border-box", boxShadow: "0 14px 30px rgba(30,27,46,0.25)", padding: "16px 22px", fontFamily: SANS }}>
    <div style={{ fontWeight: 700, fontSize: Math.min(40, h * 0.3), color: headColor, display: "flex", alignItems: "center", gap: 10 }}>{head}{check && <span style={{ color: C.mintD }}>✓</span>}</div>
    {line && <div style={{ height: 12, width: w * 0.62, background: C.soft, borderRadius: 6, marginTop: 12 }} />}
    {line && <div style={{ height: 12, width: w * 0.4, background: C.soft, borderRadius: 6, marginTop: 8 }} />}
  </div>
);

export const Bolt: React.FC<{ s?: number; c?: string }> = ({ s = 40, c = "#fff" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z" fill={c} /></svg>
);
export const Coin: React.FC<{ s?: number }> = ({ s = 40 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill={C.sun} stroke="#fff" strokeWidth="2" /><text x="12" y="17" textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize="13" fill={C.ink}>$</text></svg>
);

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
    <div style={{ position: "absolute", left: 0, width: 1080, top: 1340, display: "flex", justifyContent: "center", opacity: inP, transform: `translateY(${(1 - inP) * 14}px)` }}>
      <div style={{ background: "#FFFFFF", borderRadius: 36, padding: "20px 30px", maxWidth: 960, textAlign: "center", boxShadow: "0 16px 38px rgba(30,27,46,0.3)" }}>
        {p.map((wd, k) => {
          const nx = p[k + 1];
          const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
          const spoken = tt >= wd.end;
          return (
            <span key={k} style={{ display: "inline-block", margin: "4px 6px", padding: "2px 14px", borderRadius: 18, fontFamily: SANS, fontWeight: 700, fontSize: 62, lineHeight: 1.25, color: C.indigoD, background: on ? C.sun : "transparent", opacity: on || spoken ? 1 : 0.45 }}>{wd.word.replace(/[.,;:]$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
};
