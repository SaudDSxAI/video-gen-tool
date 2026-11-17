import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { SANS, SERIF, loadFonts } from "./fonts";
import { C, ENT, FPS, WORDS, clamp, eb, eo, lerp, prog } from "./common";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;

export const Bg: React.FC<{ t: number }> = ({ t }) => {
  const dx = Math.sin(t * 0.15) * 40, dy = Math.cos(t * 0.12) * 30;
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <div style={{ position: "absolute", right: -160 + dx, top: -220 + dy, width: 700, height: 700, borderRadius: "50%", background: C.soft }} />
      <div style={{ position: "absolute", left: -180 - dx, bottom: -260 - dy, width: 600, height: 600, borderRadius: "50%", background: C.orangeL, opacity: 0.55 }} />
    </AbsoluteFill>
  );
};

export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.3;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/** fade a group out after `to` */
export const Ph: React.FC<{ t: number; to: number; children: React.ReactNode }> = ({ t, to, children }) => {
  if (t > to + 0.3) return null;
  return <AbsoluteFill style={{ opacity: 1 - prog(t, to, to + 0.25) }}>{children}</AbsoluteFill>;
};

/** section header: number badge + serif title + small subtitle */
export const Header: React.FC<{ t: number; at: number; no?: string; title: string; sub?: string; color?: string }> = ({ t, at, no, title, sub, color = C.orange }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT)), q = eo(prog(t, at + 0.15, at + 0.6));
  return (
    <div style={{ position: "absolute", left: 70, top: 165, display: "flex", alignItems: "center", gap: 24, opacity: clamp(p), transform: `translateX(${(1 - p) * -40}px)` }}>
      {no && <div style={{ width: 92, height: 92, borderRadius: 46, background: color, color: "#fff", fontFamily: SERIF, fontSize: 64, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 10px 22px rgba(31,42,36,0.2)" }}>{no}</div>}
      <div>
        <div style={{ fontFamily: SERIF, fontSize: 74, lineHeight: 1, color: C.navy }}>{title}</div>
        {sub && <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, color: C.grey, marginTop: 8, opacity: q }}>{sub}</div>}
      </div>
    </div>
  );
};

/** AI picture card */
export const Pic: React.FC<{ t: number; at: number; img: string; x: number; y: number; w: number; h: number; o?: number; z0?: number; z1?: number; ox?: number; oy?: number; dur?: number }> = ({ t, at, img, x, y, w, h, o = 1, z0 = 1.02, z1 = 1.1, ox = 50, oy = 50, dur = 10 }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const z = lerp(z0, z1, eo(prog(t, at, at + dur)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 34, overflow: "hidden", opacity: clamp(p) * o, transform: `translateY(${(1 - p) * 40}px) scale(${0.96 + 0.04 * p})`, boxShadow: "0 24px 50px rgba(31,42,36,0.18)", border: `8px solid ${C.white}`, background: C.white }}>
      <Img src={staticFile(`dt_vectordb/img/${img}.jpg`)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover", objectPosition: `${ox}% ${oy}%`, transform: `scale(${z})`, transformOrigin: `${ox}% ${oy}%` }} />
    </div>
  );
};

/** white card that pops in */
export const Card: React.FC<{ t: number; at: number; x: number; y: number; w: number; h?: number; border?: string; bg?: string; o?: number; children?: React.ReactNode; center?: boolean; rot?: number; pad?: number }> = ({ t, at, x, y, w, h, border = "transparent", bg = C.white, o = 1, children, center, rot = 0, pad = 26 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: clamp(p) * o, transform: `translate(${center ? "-50%" : "0"}, ${(1 - p) * 24}px) scale(${0.85 + 0.15 * p}) rotate(${rot}deg)`, background: bg, border: `5px solid ${border}`, borderRadius: 28, boxShadow: "0 14px 34px rgba(31,42,36,0.14)", padding: pad, boxSizing: "border-box", fontFamily: SANS, color: C.navy }}>{children}</div>
  );
};

export const Chip: React.FC<{ t: number; at: number; x: number; y: number; text: string; bg?: string; color?: string; size?: number; center?: boolean; o?: number; icon?: string }> = ({ t, at, x, y, text, bg = C.blue, color = "#fff", size = 34, center, o = 1, icon }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: clamp(p) * o, transform: `translate(${center ? "-50%" : "0"}, ${(1 - p) * 18}px) scale(${0.8 + 0.2 * p})`, background: bg, color, fontFamily: SANS, fontWeight: 700, fontSize: size, padding: `${size * 0.32}px ${size * 0.8}px`, borderRadius: 60, whiteSpace: "nowrap", boxShadow: "0 10px 22px rgba(31,42,36,0.16)" }}>{icon ? <span style={{ marginRight: 12 }}>{icon}</span> : null}{text}</div>
  );
};

export const Stamp: React.FC<{ t: number; at: number; x: number; y: number; text: string; color?: string; rot?: number; size?: number }> = ({ t, at, x, y, text, color = C.orange, rot = -10, size = 46 }) => {
  if (t < at) return null;
  const p = prog(t, at, at + 0.18);
  return <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(1.6, 1, eo(p))})`, opacity: clamp(p * 1.6), border: `6px solid ${color}`, color, borderRadius: 14, padding: "4px 20px", fontFamily: SANS, fontWeight: 800, fontSize: size, letterSpacing: 3, background: "rgba(255,255,255,0.85)", whiteSpace: "nowrap" }}>{text}</div>;
};

/** chat bubble whose text types in */
export const Bubble: React.FC<{ t: number; at: number; x: number; y: number; w: number; text: string; bg?: string; color?: string; size?: number; tail?: "left" | "right"; cps?: number; italic?: boolean }> = ({ t, at, x, y, w, text, bg = C.white, color = C.navy, size = 38, tail = "left", cps = 45 }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  const shown = text.slice(0, Math.max(1, Math.floor((t - at) * cps)));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: clamp(p), transform: `scale(${0.8 + 0.2 * p})`, transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}>
      <div style={{ background: bg, color, fontFamily: SANS, fontWeight: 600, fontSize: size, lineHeight: 1.28, padding: "22px 30px", borderRadius: 30, boxShadow: "0 14px 30px rgba(31,42,36,0.16)" }}>
        <span>{shown}</span><span style={{ opacity: 0 }}>{text.slice(shown.length)}</span>
      </div>
      <div style={{ position: "absolute", bottom: -18, [tail]: 40, width: 0, height: 0, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `22px solid ${bg}` }} />
    </div>
  );
};

/** arrow that draws itself (straight or curved) */
export const Arrow: React.FC<{ t: number; at: number; x1: number; y1: number; x2: number; y2: number; color?: string; bend?: number; dur?: number; width?: number; dash?: boolean; o?: number }> = ({ t, at, x1, y1, x2, y2, color = C.blue, bend = 0, dur = 0.35, width = 7, dash, o = 1 }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + dur));
  const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
  const d = `M${x1},${y1} Q${mx},${my} ${x2},${y2}`;
  const L = Math.hypot(x2 - x1, y2 - y1) * (1 + Math.abs(bend));
  const ang = Math.atan2(y2 - my, x2 - mx);
  const hx = x2, hy = y2, s = 18;
  return (
    <svg width="1080" height="1920" style={{ position: "absolute", left: 0, top: 0, opacity: o, overflow: "visible" }}>
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash ? "14 14" : `${L}`} strokeDashoffset={dash ? 0 : L * (1 - p)} opacity={dash ? p : 1} />
      {p > 0.9 && <path d={`M${hx - s * Math.cos(ang - 0.5)},${hy - s * Math.sin(ang - 0.5)} L${hx},${hy} L${hx - s * Math.cos(ang + 0.5)},${hy - s * Math.sin(ang + 0.5)}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
};

/** small flat icons */
export type IconName = "doc" | "db" | "spark" | "chat" | "search" | "brain" | "person" | "folder" | "dept" | "chart" | "tool" | "check" | "x" | "clock" | "coin" | "gear" | "lock" | "road";
export const Icon: React.FC<{ n: IconName; s: number; c?: string; c2?: string }> = ({ n, s, c = C.blue, c2 = C.aqua }) => (
  <svg width={s} height={s} viewBox="0 0 64 64">
    {n === "doc" && <><path d="M16 6h22l12 12v40H16z" fill="#fff" stroke={c} strokeWidth="4" strokeLinejoin="round" /><path d="M38 6v12h12" fill="none" stroke={c} strokeWidth="4" /><path d="M23 30h20M23 38h20M23 46h13" stroke={c2} strokeWidth="4" strokeLinecap="round" /></>}
    {n === "db" && <><ellipse cx="32" cy="14" rx="20" ry="7" fill={c2} stroke={c} strokeWidth="4" /><path d="M12 14v36c0 4 9 7 20 7s20-3 20-7V14" fill="#fff" stroke={c} strokeWidth="4" /><path d="M12 32c0 4 9 7 20 7s20-3 20-7" fill="none" stroke={c} strokeWidth="4" /></>}
    {n === "spark" && <><circle cx="32" cy="32" r="26" fill={c} /><path d="M32 14l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill={c2} /></>}
    {n === "chat" && <><path d="M8 12h48v30H28l-12 10V42H8z" fill="#fff" stroke={c} strokeWidth="4" strokeLinejoin="round" /><path d="M18 24h28M18 32h18" stroke={c2} strokeWidth="4" strokeLinecap="round" /></>}
    {n === "search" && <><circle cx="27" cy="27" r="16" fill="#fff" stroke={c} strokeWidth="5" /><path d="M39 39l15 15" stroke={c} strokeWidth="7" strokeLinecap="round" /></>}
    {n === "brain" && <><rect x="8" y="10" width="48" height="44" rx="14" fill={c} /><circle cx="24" cy="30" r="5" fill="#fff" /><circle cx="40" cy="30" r="5" fill="#fff" /><path d="M24 42q8 6 16 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="32" cy="6" r="4" fill={c2} /></>}
    {n === "person" && <><circle cx="32" cy="20" r="12" fill={c2} /><path d="M10 58c0-14 10-22 22-22s22 8 22 22z" fill={c} /></>}
    {n === "folder" && <><path d="M6 16h20l6 6h26v32H6z" fill={c2} stroke={c} strokeWidth="4" strokeLinejoin="round" /></>}
    {n === "dept" && <><rect x="10" y="14" width="44" height="42" rx="4" fill="#fff" stroke={c} strokeWidth="4" /><path d="M20 24h8M36 24h8M20 34h8M36 34h8M28 56V46h8v10" stroke={c} strokeWidth="4" /></>}
    {n === "chart" && <><path d="M8 56h50" stroke={c} strokeWidth="4" /><rect x="14" y="30" width="9" height="24" fill={c2} /><rect x="28" y="20" width="9" height="34" fill={c} /><rect x="42" y="38" width="9" height="16" fill={C.orange} /></>}
    {n === "tool" && <><path d="M40 8a14 14 0 0 0-12 20L8 48l8 8 20-20a14 14 0 0 0 20-12l-8 6-8-2-2-8z" fill={c2} stroke={c} strokeWidth="4" strokeLinejoin="round" /></>}
    {n === "check" && <><circle cx="32" cy="32" r="26" fill={c} /><path d="M20 33l8 8 16-17" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></>}
    {n === "x" && <><circle cx="32" cy="32" r="26" fill={C.orange} /><path d="M22 22l20 20M42 22L22 42" stroke="#fff" strokeWidth="6" strokeLinecap="round" /></>}
    {n === "clock" && <><circle cx="32" cy="32" r="24" fill="#fff" stroke={c} strokeWidth="5" /><path d="M32 18v15l10 6" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" /></>}
    {n === "coin" && <><circle cx="32" cy="32" r="24" fill={c2} stroke={c} strokeWidth="4" /><text x="32" y="42" textAnchor="middle" fontFamily={SANS} fontWeight={800} fontSize="28" fill={c}>$</text></>}
    {n === "gear" && <><circle cx="32" cy="32" r="10" fill="#fff" stroke={c} strokeWidth="5" /><path d="M32 8v8M32 48v8M8 32h8M48 32h8M15 15l6 6M43 43l6 6M15 49l6-6M43 21l6-6" stroke={c} strokeWidth="5" strokeLinecap="round" /></>}
    {n === "lock" && <><rect x="14" y="28" width="36" height="28" rx="6" fill={c2} stroke={c} strokeWidth="4" /><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke={c} strokeWidth="5" /></>}
    {n === "road" && <><path d="M24 58L30 6h4l6 52z" fill={c} /><path d="M32 12v8M32 28v8M32 44v8" stroke="#fff" strokeWidth="3" /></>}
  </svg>
);

/** node: icon in a white rounded square + label */
export const Node: React.FC<{ t: number; at: number; x: number; y: number; icon: IconName; label: string; size?: number; border?: string; glow?: number; o?: number; sub?: string }> = ({ t, at, x, y, icon, label, size = 150, border = C.blue, glow = 0, o = 1, sub }) => {
  if (t < at) return null;
  const p = eb(prog(t, at, at + ENT));
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, opacity: clamp(p) * o, transform: `scale(${(0.6 + 0.4 * p) * (1 + 0.04 * glow)})`, textAlign: "center" }}>
      <div style={{ width: size, height: size, borderRadius: size * 0.24, background: C.white, border: `6px solid ${border}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: glow > 0 ? `0 0 ${20 + 30 * glow}px ${border}` : "0 12px 26px rgba(31,42,36,0.14)" }}><Icon n={icon} s={size * 0.56} /></div>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: Math.max(24, size * 0.2), color: C.navy, marginTop: 10, whiteSpace: "nowrap", marginLeft: -100, marginRight: -100 }}>{label}</div>
      {sub && <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: Math.max(20, size * 0.15), color: C.grey, whiteSpace: "nowrap", marginLeft: -100, marginRight: -100 }}>{sub}</div>}
    </div>
  );
};

/** captions: white pill at the bottom, spoken word on a mustard chip */
const phrases = (() => {
  const out: (typeof WORDS)[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 4 || /[.?!:”]$/.test(wd.word) || (/[,;]$/.test(wd.word) && cur.length >= 3) || (nx && nx.start - wd.end > 0.6) || (nx && nx.line !== wd.line);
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
    <div style={{ position: "absolute", left: 0, width: 1080, top: 1370, display: "flex", justifyContent: "center", opacity: inP, transform: `translateY(${(1 - inP) * 12}px)` }}>
      <div style={{ background: "#FFFFFF", borderRadius: 34, padding: "14px 24px", maxWidth: 960, textAlign: "center", boxShadow: "0 14px 32px rgba(18,48,90,0.22)" }}>
        {p.map((wd, k) => {
          const nx = p[k + 1];
          const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
          const spoken = tt >= wd.end;
          return <span key={k} style={{ display: "inline-block", margin: "3px 5px", padding: "0 12px", borderRadius: 14, fontFamily: SANS, fontWeight: 700, fontSize: 60, lineHeight: 1.22, color: C.navy, background: on ? C.orange : "transparent", opacity: on || spoken ? 1 : 0.42 }}>{wd.word.replace(/[“”]/g, "").replace(/[.,;:]$/, "")}</span>;
        })}
      </div>
    </div>
  );
};
