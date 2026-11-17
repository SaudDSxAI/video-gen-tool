import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { COND, HUD, TECH, loadGa2Fonts } from "./fonts";
import { AMBER, BG, CYAN, FPS, TOTAL, WHITE, WORDS, clamp, eo, lerp, prog, rnd, SOFT } from "./common";

loadGa2Fonts();
export const useT = () => useCurrentFrame() / FPS;

/** a full-bleed picture with a slow push (ken burns), optional tint, and quick glitch slices at given times */
export const Shot: React.FC<{
  t: number; img: string; from: number; to: number; z0?: number; z1?: number; px0?: number; px1?: number; py0?: number; py1?: number;
  filter?: string; glitch?: number[]; fade?: number; dim?: number; tintColor?: string; tintA?: number;
}> = ({ t, img, from, to, z0 = 1.04, z1 = 1.16, px0 = 0, px1 = 0, py0 = 0, py1 = 0, filter = "none", glitch = [], fade = 0.18, dim = 0, tintColor, tintA = 0 }) => {
  if (t < from - 0.02 || t > to + fade + 0.02) return null;
  const p = prog(t, from, to);
  const o = Math.min(prog(t, from, from + fade), 1 - prog(t, to, to + fade));
  const z = lerp(z0, z1, p);
  const src = staticFile(`gameai2/img/${img}.png`);
  const gl = glitch.find((g) => t >= g && t < g + 0.22);
  const k = gl !== undefined ? Math.floor((t - gl) * FPS) : -1;
  const base: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: 1080, height: 1920, objectFit: "cover", filter, transform: `translate(${lerp(px0, px1, p)}px, ${lerp(py0, py1, p)}px) scale(${z})` };
  return (
    <AbsoluteFill style={{ opacity: o, overflow: "hidden" }}>
      <Img src={src} style={base} />
      {k >= 0 && [0, 1, 2, 3, 4, 5].map((i) => {
        const y = Math.floor(rnd(i * 7 + k * 3) * 1500), h = 40 + Math.floor(rnd(i + k * 11) * 160), dx = (rnd(i * 13 + k) - 0.5) * 90;
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: y, width: 1080, height: h, overflow: "hidden" }}>
            <Img src={src} style={{ ...base, top: -y, transform: `translate(${dx + lerp(px0, px1, p)}px, ${lerp(py0, py1, p)}px) scale(${z})`, filter: `${filter} hue-rotate(${i % 2 ? 40 : -40}deg) saturate(1.8)` }} />
          </div>
        );
      })}
      {dim > 0 && <AbsoluteFill style={{ background: `rgba(4,6,10,${dim})` }} />}
      {tintColor && <AbsoluteFill style={{ background: tintColor, opacity: tintA, mixBlendMode: "color" }} />}
    </AbsoluteFill>
  );
};

/** persistent game-HUD frame: corner brackets, chapter tag, segmented match timeline, scanlines, vignette */
export const HudFrame: React.FC<{ t: number; chapter: string; chapterNo: string; accent: string }> = ({ t, chapter, chapterNo, accent }) => {
  const total = TOTAL / FPS;
  const segs = 24, done = (t / total) * segs;
  const corner = (style: React.CSSProperties) => <div style={{ position: "absolute", width: 56, height: 56, borderColor: accent, borderStyle: "solid", borderWidth: 0, opacity: 0.9, ...style }} />;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 48%, transparent 52%, rgba(0,0,0,0.62) 100%)" }} />
      <AbsoluteFill style={{ opacity: 0.16, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0px, rgba(0,0,0,0.9) 1px, transparent 1px, transparent 4px)" }} />
      {corner({ left: 34, top: 34, borderLeftWidth: 4, borderTopWidth: 4 })}
      {corner({ right: 34, top: 34, borderRightWidth: 4, borderTopWidth: 4 })}
      {corner({ left: 34, bottom: 34, borderLeftWidth: 4, borderBottomWidth: 4 })}
      {corner({ right: 34, bottom: 34, borderRightWidth: 4, borderBottomWidth: 4 })}
      <div style={{ position: "absolute", left: 104, top: 52, display: "flex", alignItems: "center", gap: 16, fontFamily: HUD, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: WHITE }}>
        <span style={{ fontFamily: TECH, color: accent, fontSize: 28 }}>{chapterNo}</span><span>{chapter}</span>
      </div>
      <div style={{ position: "absolute", left: 104, right: 104, top: 108, display: "flex", gap: 5 }}>
        {Array.from({ length: segs }, (_, i) => (
          <div key={i} style={{ flex: 1, height: 8, background: i + 1 <= done ? accent : "rgba(255,255,255,0.16)", opacity: i + 1 <= done ? 1 : 0.8 }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** big number with a unit, condensed esports style */
export const Big: React.FC<{ x: number; y: number; w?: number; text: string; size: number; color: string; o?: number; align?: "left" | "center"; glow?: number }> = ({ x, y, w = 900, text, size, color, o = 1, align = "left", glow = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, fontFamily: COND, fontWeight: 800, fontSize: size, lineHeight: 0.9, color, letterSpacing: 1, textTransform: "uppercase", textShadow: glow > 0 ? `0 0 ${40 * glow}px ${color}aa, 0 0 ${10 * glow}px ${color}88` : "none" }}>{text}</div>
);

export const Label: React.FC<{ x: number; y: number; w?: number; text: string; color?: string; size?: number; o?: number; align?: "left" | "center" | "right"; mono?: boolean; ls?: number }> = ({ x, y, w = 900, text, color = WHITE, size = 34, o = 1, align = "left", mono = false, ls = 4 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, opacity: o, fontFamily: mono ? TECH : HUD, fontWeight: 700, fontSize: size, letterSpacing: ls, color, textTransform: "uppercase", lineHeight: 1.15 }}>{text}</div>
);

/** HUD panel with an accent edge and a clipped corner */
export const Panel: React.FC<{ x: number; y: number; w: number; h: number; accent: string; o?: number; children?: React.ReactNode }> = ({ x, y, w, h, accent, o = 1, children }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, background: "rgba(7,11,19,0.84)", borderLeft: `6px solid ${accent}`, clipPath: "polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 0 100%)", boxShadow: "0 12px 40px rgba(0,0,0,0.5)" }}>{children}</div>
);

/** custom captions: the phrase stays up, the spoken word is a solid block */
const phrases = (() => {
  const out: typeof WORDS[] = []; let cur: typeof WORDS = [];
  WORDS.forEach((wd, i) => {
    cur.push(wd); const nx = WORDS[i + 1];
    const end = !nx || cur.length >= 5 || /[.?!]$/.test(wd.word) || (/[,;:]$/.test(wd.word) && cur.length >= 3) || (nx && nx.start - wd.end > 0.5) || (nx && nx.line !== wd.line && cur.length >= 3);
    if (end) { out.push(cur); cur = []; }
  });
  return out;
})();
export const Caps: React.FC<{ t: number; top: number; accent: (t: number) => string }> = ({ t, top, accent }) => {
  const tt = t + 0.04;
  const i = phrases.findIndex((p, k) => tt >= p[0].start && (k === phrases.length - 1 || tt < phrases[k + 1][0].start));
  if (i < 0) return null;
  const p = phrases[i], last = p[p.length - 1];
  if (tt > last.end + 0.5) return null;
  const inP = eo(prog(tt, p[0].start, p[0].start + 0.12));
  const ac = accent(t);
  return (
    <div style={{ position: "absolute", left: 70, width: 940, top, textAlign: "center", opacity: inP, transform: `translateY(${(1 - inP) * 16}px)` }}>
      {p.map((wd, k) => {
        const nx = p[k + 1];
        const on = tt >= wd.start && (nx ? tt < Math.max(nx.start, wd.start + 0.08) : tt < wd.end + 0.3);
        const spoken = tt >= wd.end;
        return (
          <span key={k} style={{ display: "inline-block", margin: "4px 7px", padding: "0 12px", fontFamily: COND, fontWeight: 800, fontSize: 92, lineHeight: 1.06, textTransform: "uppercase", letterSpacing: 1,
            background: on ? ac : "transparent", color: on ? BG : spoken ? WHITE : "rgba(242,245,247,0.62)", WebkitTextStroke: on ? "0px" : "8px rgba(4,6,10,0.92)", paintOrder: "stroke fill",
            transform: on ? "skewX(-6deg)" : "none", clipPath: on ? "polygon(0 0, 100% 0, calc(100% - 10px) 100%, 0 100%)" : "none" }}>{wd.word.replace(/[.,;:?!]$/, "")}</span>
        );
      })}
    </div>
  );
};

export const fadeScene = (t: number, a: number, b: number, f = 0.18) => Math.min(prog(t, a, a + f), 1 - prog(t, b, b + f));
export { SOFT, AMBER, CYAN };
