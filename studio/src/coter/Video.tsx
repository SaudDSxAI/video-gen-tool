import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Loop, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate } from "remotion";
import { CoterLogo } from "./Logo";
import { WHITE, BLUE, LOGO_W, LOGO_H } from "./logoPaths";
import { FONT, loadFonts } from "./fonts";

const FPS = 30, W = 1080, H = 1920;
export const VIDEO_TOTAL = Math.round(58.3 * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const mix = (a: string, b: string, k: number) => { const f = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return "#" + [0, 1, 2].map((i) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * k).toString(16).padStart(2, "0")).join(""); };
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const C = { white: "#F8F8F8", blue: "#68D1FF", red: "#EF2B3A", green: "#16B25E", flagGreen: "#00732F" };
const poly = (p: number[][]) => "M" + p.map((q) => `${q[0]},${q[1]}`).join("L") + "Z";
const WHITE_D = poly(WHITE), BLUE_D = poly(BLUE);

/* ---------- timeline (seconds, from the transcribed voice) ---------- */
type Sc = { a: number; b: number };
const S = {
  flag: { a: 0, b: 7.2 },
  logo: { a: 1.2, b: 11.6 },
  s0: { a: 10.7, b: 16.0 }, s1: { a: 15.8, b: 22.5 }, s2: { a: 22.3, b: 24.3 }, s3: { a: 24.3, b: 26.4 }, s4: { a: 26.4, b: 29.4 },
  s5: { a: 29.4, b: 34.5 }, s6: { a: 34.5, b: 41.1 }, s7: { a: 41.1, b: 46.9 }, s8: { a: 46.9, b: 49.5 },
  end: { a: 48.8, b: 58.3 },
};
const LOGO_SPEED = 1;                                // normal speed: every word and every movement stays clear
const RW = { red: "#EF2B3A", green: "#16B25E", white: "#F8F8F8" };
const KW: { w: string; a: number; b: number; c?: string }[] = [
  { w: "UNITY", a: 0.3, b: 1.65, c: RW.red }, { w: "STRENGTH", a: 1.7, b: 2.55, c: RW.green }, { w: "VISION", a: 2.6, b: 3.9, c: RW.white },
  { w: "UAE FLAG DAY", a: 5.0, b: 7.2 },
  { w: "WORLD-CLASS SAFETY", a: 10.9, b: 13.2 }, { w: "AROUND THE WORLD", a: 13.6, b: 15.9 },
  { w: "PEOPLE", a: 17.2, b: 19.2 }, { w: "BETTER FUTURE", a: 20.9, b: 22.4 },
  { w: "FIND", a: 22.9, b: 24.25 }, { w: "TRAIN", a: 24.3, b: 26.4 },
  { w: "ASSESS", a: 26.6, b: 28.25 }, { w: "RISKS", a: 28.3, b: 29.5 },
  { w: "SYSTEMS", a: 29.6, b: 32.1 }, { w: "INTERNATIONAL STANDARDS", a: 32.2, b: 34.5 },
  { w: "PEOPLE  →  PROCESSES", a: 34.7, b: 38.2 }, { w: "SAFER · PRODUCTIVE", a: 38.3, b: 41.0 },
  { w: "WHEN PEOPLE ARE SAFE", a: 42.0, b: 43.7 }, { w: "BUSINESSES GROW", a: 43.8, b: 45.4 }, { w: "COMMUNITIES THRIVE", a: 45.5, b: 47.0 },
  { w: "NATIONS MOVE FORWARD", a: 47.1, b: 48.8 },
];

const Fade: React.FC<{ sc: Sc; t: number; fi?: number; fo?: number; children: React.ReactNode }> = ({ sc, t, fi = 0.45, fo = 0.45, children }) => {
  const o = Math.min(prog(t, sc.a, sc.a + fi), 1 - prog(t, sc.b - fo, sc.b));
  if (t < sc.a - 0.01 || t > sc.b + 0.01) return null;
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
};

/* UAE-colour light lines that sweep across at every cut */
const Sweeps: React.FC<{ t: number }> = ({ t }) => {
  const cuts = [S.s0.a, S.s1.a, S.s2.a, S.s3.a, S.s4.a, S.s5.a, S.s6.a, S.s7.a, S.s8.a];
  const cols = [C.red, C.green, C.white];
  return <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
    <defs><linearGradient id="swG" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.7" stopColor="#fff" stopOpacity="0.9" /><stop offset="1" stopColor="#fff" stopOpacity="1" /></linearGradient>
      <filter id="swB" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="8" /></filter></defs>
    {cuts.map((c, ci) => cols.map((col, i) => {
      const p = prog(t, c - 0.1 + i * 0.07, c + 0.55 + i * 0.07); if (p <= 0 || p >= 1) return null;
      const x = -700 + 2300 * eo(p), y = 1300 + (i - 1) * 90 + (ci % 2) * 120;
      return <g key={ci + "_" + i} opacity={Math.sin(Math.PI * p)}>
        <rect x={x} y={y - 4} width={650} height={8} fill={col} filter="url(#swB)" />
        <rect x={x} y={y - 1.5} width={650} height={3} fill={col} />
      </g>;
    }))}
  </svg>;
};

const Keywords: React.FC<{ t: number }> = ({ t }) => (
  <>
    {KW.map((k, i) => {
      if (t < k.a - 0.01 || t > k.b + 0.3) return null;
      const pi = eo(prog(t, k.a, k.a + 0.35)), po = prog(t, k.b - 0.1, k.b + 0.25);
      const len = k.w.length, fs = len > 17 ? 62 : len > 14 ? 78 : len > 10 ? 96 : 120;
      return <div key={i} style={{ position: "absolute", left: 0, width: W, top: 1500, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: fs, color: k.c ?? C.white, letterSpacing: 6, opacity: pi * (1 - po), transform: `translate3d(0,${(1 - pi) * 36 - po * 20}px,0)`, textShadow: "0 0 40px rgba(104,209,255,.55), 0 4px 22px rgba(0,0,0,.8)", willChange: "transform, opacity" }}>
        {k.w}
        <div style={{ margin: "14px auto 0", height: 4, width: 220 * pi, background: k.c ? k.c : `linear-gradient(90deg, ${C.red}, ${C.white}, ${C.green})`, borderRadius: 2 }} />
      </div>;
    })}
  </>
);

/* ---------- common bits ---------- */
const RATE = 0.75, CLIP = Math.round(151 / 0.75);   // flag clip played ONCE, in gentle slow motion (no loop)
const FlagVideo: React.FC<{ from: number }> = ({ from }) => (
  <Sequence from={Math.round(from * FPS)} durationInFrames={CLIP}>
    <OffthreadVideo src={staticFile("coter/flag_motion.mp4")} muted volume={0} playbackRate={RATE} style={{ width: W, height: H, objectFit: "cover" }} />
  </Sequence>
);

/* opening: the waving UAE flag in a spotlight, then it dims while the three flag-coloured lines take over */
const FlagOpening: React.FC<{ t: number }> = ({ t }) => {
  if (t > S.flag.b + 0.05) return null;
  const o = eo(prog(t, 0.0, 1.4)) * (1 - 0.75 * eio(prog(t, 1.3, 3.4))) * (1 - eio(prog(t, 5.4, 7.0)));
  return <AbsoluteFill style={{ opacity: o }}>
    <FlagVideo from={0} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,.05) 0%, rgba(0,0,0,.45) 65%, rgba(0,0,0,.8) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,.8) 100%)" }} />
  </AbsoluteFill>;
};

/* surprise: three rings in the UAE colours spread out from Abu Dhabi to the world, lighting up city points */
const NODES = Array.from({ length: 22 }, (_, i) => { const r = rnd(900 + i); return { a: r() * Math.PI * 2, d: 260 + r() * 900, s: 5 + r() * 6, col: [RW.red, RW.green, RW.white][i % 3] }; });
function rnd(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const WorldArcs: React.FC<{ t: number }> = ({ t }) => {
  const lt = t - S.end.a; if (lt < 0.2 || lt > 5) return null;
  const CX = 540, CY = 1250;
  const rings = [RW.red, RW.green, RW.white].map((col, i) => ({ col, r: 1500 * eo(prog(lt, 0.4 + i * 0.35, 3.4 + i * 0.35)), p: prog(lt, 0.4 + i * 0.35, 3.4 + i * 0.35) }));
  return <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
    <defs><filter id="wB" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="7" /></filter></defs>
    <circle cx={CX} cy={CY} r={14 * eo(prog(lt, 0.2, 0.7))} fill="#fff" />
    {rings.map((g, i) => g.p > 0 && g.p < 1 && <g key={i} opacity={1 - g.p}>
      <circle cx={CX} cy={CY} r={g.r} fill="none" stroke={g.col} strokeWidth={10} filter="url(#wB)" />
      <circle cx={CX} cy={CY} r={g.r} fill="none" stroke={g.col} strokeWidth={3} />
    </g>)}
    {NODES.map((n, i) => { const r = rings[i % 3].r, hit = (r - n.d) > 0 ? Math.exp(-(r - n.d) / 420) : 0, vis = (r > n.d) ? hit * (1 - prog(lt, 3.8, 4.8)) : 0; if (vis <= 0.01) return null;
      return <circle key={i} cx={CX + Math.cos(n.a) * n.d} cy={CY + Math.sin(n.a) * n.d * 0.85} r={n.s} fill={n.col} opacity={vis} style={{ filter: `drop-shadow(0 0 10px ${n.col})` }} />; })}
  </svg>;
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const lt = t - S.end.a, p = eo(prog(lt, 2.7, 3.7)), tg = eo(prog(lt, 4.3, 5.1)), url = eo(prog(lt, 5.7, 6.5));
  const peak = Math.exp(-Math.pow(Math.max(0, lt - 3.3) / 1.5, 2)) * (lt >= 2.7 ? 1 : 0);   // glow: bursts when the logo appears, then slowly dims
  const pulse = 0.35 + 0.25 * Math.sin(t * 2.2) * 0.5 + 1.6 * peak;
  return <AbsoluteFill>
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ opacity: eo(prog(lt, 1.2, 3.2)) * (0.8 + 0.2 * Math.sin(t)) }}><Img src={staticFile("coter/img/c7_night.png")} style={{ width: W, height: H, objectFit: "cover", transform: `scale(${1.04 + 0.01 * lt})` }} /></AbsoluteFill>
      <AbsoluteFill style={{ opacity: eo(prog(lt, 0, 0.8)) * (1 - eo(prog(lt, 3.4, 5.0))) * 0.95 }}><FlagVideo from={S.end.a} /></AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, rgba(0,0,0,.1) 0%, rgba(0,0,0,.5) 60%, rgba(0,0,0,.8) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,.7) 75%, rgba(0,0,0,.85) 100%)", opacity: 0.6 + 0.4 * p }} />
    </AbsoluteFill>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs><radialGradient id="eAura"><stop offset="0" stopColor="#68D1FF" stopOpacity="0.5" /><stop offset="1" stopColor="#68D1FF" stopOpacity="0" /></radialGradient>
        <linearGradient id="eRay" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#CFF0FF" stopOpacity="0.9" /><stop offset="1" stopColor="#68D1FF" stopOpacity="0" /></linearGradient>
        <filter id="eBlur3" filterUnits="userSpaceOnUse" x="-400" y="-400" width="1880" height="2720"><feGaussianBlur stdDeviation="80" /></filter>
        <filter id="eBlur2" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="30" /></filter>
        <filter id="eBlur" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="9" /></filter></defs>
      
      <g opacity={p} transform={`translate(540,610) scale(${2.25 * (0.96 + 0.04 * p)}) translate(${-LOGO_W / 2},${-LOGO_H / 2})`}>
        <g filter="url(#eBlur3)" opacity={0.75 * peak} style={{ mixBlendMode: "screen" }}><path d={WHITE_D} fill="#BFEAFF" /><path d={BLUE_D} fill={C.blue} /></g>
        <g filter="url(#eBlur2)" opacity={Math.min(1, peak * 1.0)} style={{ mixBlendMode: "screen" }}><path d={WHITE_D} fill="#fff" /><path d={BLUE_D} fill="#9EE3FF" /></g>
        <g filter="url(#eBlur)" opacity={Math.min(1, pulse)}><path d={WHITE_D} fill={C.blue} /><path d={BLUE_D} fill={C.blue} /></g>
        <path d={WHITE_D} fill={C.white} /><path d={BLUE_D} fill={mix(C.blue, "#E6F8FF", Math.min(1, peak * 0.9))} />
      </g>
    </svg>
    <div style={{ position: "absolute", left: 0, width: W, top: 1010, textAlign: "center", color: C.white, fontFamily: FONT, fontWeight: 700, fontSize: 168, letterSpacing: 14, paddingLeft: 14, lineHeight: 1, opacity: p, transform: `translate3d(0,${(1 - p) * 40}px,0)` }}>COTER</div>
    <div style={{ position: "absolute", left: 0, width: W, top: 1200, textAlign: "center", color: C.blue, fontFamily: FONT, fontWeight: 500, fontSize: 78, letterSpacing: 6, lineHeight: 1, opacity: p, transform: `translate3d(0,${(1 - p) * 30}px,0)` }}>GLOBAL</div>
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1330, height: 3, background: `linear-gradient(90deg, rgba(104,209,255,0), ${C.blue}, rgba(104,209,255,0))`, opacity: tg, transform: `scaleX(${tg})` }} />
    <div style={{ position: "absolute", left: 0, width: W, top: 1370, textAlign: "center", color: C.white, fontFamily: FONT, fontWeight: 500, fontSize: 44, letterSpacing: 8, opacity: tg, transform: `translate3d(0,${(1 - tg) * 14}px,0)` }}>YOUR GROWTH.  OUR COMMITMENT.</div>
    <div style={{ position: "absolute", left: 0, width: W, top: 1500, display: "flex", justifyContent: "center", opacity: url, transform: `translate3d(0,${(1 - url) * 14}px,0)` }}>
      <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 46, color: C.white, letterSpacing: 4, padding: "16px 44px", border: `2px solid ${C.blue}`, borderRadius: 60, boxShadow: "0 0 36px rgba(104,209,255,.35)" }}>coterglobal.com</div>
    </div>
  </AbsoluteFill>;
};

/* ===================== VARIANT 1: AI images ===================== */
const Photo: React.FC<{ sc: Sc; t: number; src: string; z0?: number; z1?: number; x0?: number; x1?: number; flip?: boolean; children?: React.ReactNode }> = ({ sc, t, src, z0 = 1.04, z1 = 1.16, x0 = 0, x1 = 0, flip, children }) => {
  const p = prog(t, sc.a, sc.b), z = z0 + (z1 - z0) * p, x = x0 + (x1 - x0) * p;
  return <Fade sc={sc} t={t}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={staticFile(`coter/img/${src}`)} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover", transform: `translate3d(${x}px,0,0) scale(${z * 1.0}) scaleX(${flip ? -1 : 1})`, filter: "saturate(1.05) contrast(1.05)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 52%, rgba(0,0,0,.88) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.55) 100%)" }} />
      {children}
    </AbsoluteFill>
  </Fade>;
};
const Scan: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const p = prog(t, a, b); if (p <= 0 || p >= 1) return null;
  const y = 250 + 1100 * eio(p);
  return <div style={{ position: "absolute", left: 0, top: y, width: W, height: 4, background: `linear-gradient(90deg, transparent, ${C.blue}, transparent)`, boxShadow: `0 0 40px 10px rgba(104,209,255,.5)`, opacity: Math.sin(Math.PI * p) }} />;
};
const Net: React.FC<{ t: number }> = ({ t }) => {
  const p = eo(prog(t, S.s6.a + 0.3, S.s6.a + 2.4));
  const pts = [[200, 700], [380, 520], [560, 760], [760, 560], [880, 820], [330, 930], [700, 960]];
  const edges = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 6], [5, 0], [6, 4], [1, 3]];
  return <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
    {edges.map(([a, b], i) => { const q = clamp(p * 1.6 - i * 0.12); return <line key={i} x1={pts[a][0]} y1={pts[a][1]} x2={pts[a][0] + (pts[b][0] - pts[a][0]) * q} y2={pts[a][1] + (pts[b][1] - pts[a][1]) * q} stroke={[C.red, C.green, C.white][i % 3]} strokeWidth={3} opacity={0.85} />; })}
    {pts.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={12 * clamp(p * 2 - i * 0.1)} fill="#fff" style={{ filter: `drop-shadow(0 0 12px ${C.blue})` }} />)}
  </svg>;
};
const VariantImages: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Photo sc={S.s0} t={t} src="c7_night.png" z0={1.12} z1={1.02} />
    <Photo sc={S.s1} t={t} src="c1_skyline.png" z0={1.02} z1={1.14} />
    <Photo sc={S.s2} t={t} src="c2_team.png" z0={1.08} z1={1.0} x0={-30} x1={30} />
    <Photo sc={S.s3} t={t} src="c3_training.png" z0={1.0} z1={1.12} x0={20} x1={-20} />
    <Photo sc={S.s4} t={t} src="c4_inspect.png" z0={1.12} z1={1.02}><Scan t={t} a={S.s4.a + 0.4} b={S.s4.b - 0.4} /></Photo>
    <Photo sc={S.s5} t={t} src="c5_hands.png" z0={1.02} z1={1.15} />
    <Photo sc={S.s6} t={t} src="c2_team.png" z0={1.16} z1={1.04} flip x0={20} x1={-20}><Net t={t} /></Photo>
    <IconScene sc={S.s7} t={t}>{GrowthWrap}</IconScene>
    <Photo sc={S.s8} t={t} src="c6_sunrise.png" z0={1.1} z1={1.0} />
  </>
);

/* ===================== VARIANT 2: glowing line-art icons ===================== */
const GLOW = { filter: `drop-shadow(0 0 10px rgba(104,209,255,.8))` } as React.CSSProperties;
const Draw: React.FC<{ d: string; p: number; col?: string; w?: number; fill?: string }> = ({ d, p, col = C.blue, w = 5, fill }) => (
  <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(p)} stroke={col} strokeWidth={w} fill={fill ?? "none"} strokeLinecap="round" strokeLinejoin="round" />
);
const SHIELD = "M100 18 L172 44 V104 C172 152 140 178 100 194 C60 178 28 152 28 104 V44 Z";
const Person: React.FC<{ x: number; y: number; s: number; p: number; col?: string; hat?: boolean }> = ({ x, y, s, p, col = C.white, hat }) => (
  <g transform={`translate(${x},${y}) scale(${s}) translate(-100,-110)`} style={GLOW}>
    <Draw d="M100 48 a24 24 0 1 0 0.1 0" p={p} col={col} />
    <Draw d="M52 176 C52 128 148 128 148 176" p={p} col={col} />
    {hat && <><Draw d="M66 56 C66 22 134 22 134 56 Z" p={p} col={C.blue} /><Draw d="M56 56 H144" p={p} col={C.blue} /></>}
  </g>
);
const IconScene: React.FC<{ sc: Sc; t: number; children: (lt: number) => React.ReactNode }> = ({ sc, t, children }) => (
  <Fade sc={sc} t={t}><AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #07131c 0%, #000 70%)" }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>{children(t - sc.a)}</svg>
  </AbsoluteFill></Fade>
);
const Grid: React.FC<{ o?: number }> = ({ o = 0.12 }) => <g stroke={C.blue} strokeWidth={1} opacity={o}>{Array.from({ length: 13 }, (_, i) => <line key={"v" + i} x1={i * 90} y1={250} x2={i * 90} y2={1450} />)}{Array.from({ length: 14 }, (_, i) => <line key={"h" + i} x1={0} y1={250 + i * 92} x2={W} y2={250 + i * 92} />)}</g>;

const GrowthScene = (lt: number) => <g>
      <g transform="translate(540,1100)" style={GLOW}>
        {[0, 1, 2, 3, 4].map((i) => { const hh = (150 + i * 120) * eo(prog(lt, 0.4 + i * 0.3, 1.4 + i * 0.3)); return <rect key={i} x={-300 + i * 120} y={-hh} width={80} height={hh} rx={10} fill={[C.red, C.white, C.green, C.white, C.blue][i]} opacity={0.92} />; })}
        <path d="M-310 -120 L-190 -250 L-70 -230 L50 -420 L170 -520 L300 -700" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={1} pathLength={1} strokeDashoffset={1 - prog(lt, 1.4, 3.0)} />
      </g>
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 6.283, r = 190 + (i % 3) * 70, q = eo(prog(lt, 3.0 + (i % 6) * 0.1, 3.8 + (i % 6) * 0.1)); return <circle key={i} cx={540 + Math.cos(a) * r * q} cy={520 + Math.sin(a) * r * q * 0.8} r={9} fill={[C.red, C.white, C.green, C.blue][i % 4]} style={GLOW} opacity={q} />; })}
    </g>;

const GrowthWrap = (lt: number) => <g>
  <g transform="translate(540,780)" opacity={1 - prog(lt, 2.3, 2.9)} style={GLOW}>
    <g transform="scale(3.3) translate(-100,-106)"><Draw d={SHIELD} p={prog(lt, 0.2, 1.8)} w={4} /></g>
    <g transform="translate(0,-10) scale(2.2) translate(-100,-100)"><Draw d="M65 105 L92 132 L140 78" p={prog(lt, 1.7, 2.4)} col={C.green} w={7} /></g>
  </g>
  {GrowthScene(lt - 2.2)}
</g>;

const VariantIcons: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* 1 protect people: shield with people inside */}
    <IconScene sc={S.s1} t={t}>{(lt) => <g transform="translate(540,780)">
      <circle r={430} fill="none" stroke={C.blue} strokeWidth={2} opacity={0.15 + 0.1 * Math.sin(lt * 2)} />
      <g transform="scale(3.3) translate(-100,-106)" style={GLOW}><Draw d={SHIELD} p={prog(lt, 0.3, 1.8)} w={4} /></g>
      <Person x={-95} y={50} s={1.0} p={prog(lt, 1.4, 2.4)} /><Person x={0} y={20} s={1.25} p={prog(lt, 1.7, 2.7)} /><Person x={95} y={50} s={1.0} p={prog(lt, 2.0, 3.0)} />
      <g transform="translate(0,-210) scale(2.2) translate(-100,-100)" opacity={eo(prog(lt, 3.6, 4.3))} style={GLOW}><Draw d="M65 105 L92 132 L140 78" p={prog(lt, 3.6, 4.4)} col={C.green} w={7} /></g>
    </g>}</IconScene>
    {/* 2 professionals: three hard-hat people light up */}
    <IconScene sc={S.s2} t={t}>{(lt) => <g>
      {[0, 1, 2].map((i) => <g key={i}><Person x={230 + i * 310} y={800} s={1.7} p={prog(lt, 0.1 + i * 0.35, 0.9 + i * 0.35)} hat col={[C.red, C.white, C.green][i]} />
        <rect x={140 + i * 310} y={1010} width={180} height={64} rx={14} fill="none" stroke={C.blue} strokeWidth={4} opacity={eo(prog(lt, 0.9 + i * 0.3, 1.4 + i * 0.3))} style={GLOW} />
        <line x1={170 + i * 310} y1={1042} x2={290 + i * 310} y2={1042} stroke={C.white} strokeWidth={5} opacity={eo(prog(lt, 1.0 + i * 0.3, 1.5 + i * 0.3))} /></g>)}
    </g>}</IconScene>
    {/* 3 train and equip: certificate + knowledge bar */}
    <IconScene sc={S.s3} t={t}>{(lt) => <g>
      <g transform="translate(540,700) scale(3.2) translate(-100,-100)" style={GLOW}>
        <Draw d="M30 50 H170 V150 H30 Z" p={prog(lt, 0.2, 1.4)} /><Draw d="M52 78 H148 M52 98 H128 M52 118 H108" p={prog(lt, 1.0, 2.2)} col={C.white} w={4} />
        <circle cx={140} cy={128} r={16} fill="none" stroke={C.green} strokeWidth={5} strokeDasharray={1} opacity={eo(prog(lt, 2.4, 3.0))} /><Draw d="M132 128 L138 134 L150 120" p={prog(lt, 2.7, 3.3)} col={C.green} w={5} />
      </g>
      <g transform="translate(540,1180)"><rect x={-340} y={-16} width={680} height={32} rx={16} fill="none" stroke={C.blue} strokeWidth={3} opacity={0.6} />
        <rect x={-336} y={-12} width={672 * eo(prog(lt, 1.0, 5.2))} height={24} rx={12} fill={`url(#gradBar)`} /></g>
      <defs><linearGradient id="gradBar" x1="0" x2="1"><stop offset="0" stopColor={C.red} /><stop offset="0.5" stopColor={C.white} /><stop offset="1" stopColor={C.green} /></linearGradient></defs>
    </g>}</IconScene>
    {/* 4 assess: blueprint + scan + risk markers */}
    <IconScene sc={S.s4} t={t}>{(lt) => <g>
      <Grid />
      <g transform="translate(540,780) scale(3.4) translate(-100,-100)" style={GLOW}>
        <Draw d="M30 170 V70 L100 30 L170 70 V170 Z M30 110 H170 M80 170 V110 M120 170 V110 M100 30 V110" p={prog(lt, 0.2, 1.8)} w={3} />
      </g>
      <rect x={0} y={300 + 940 * eio(prog(lt, 0.6, 4.2))} width={W} height={5} fill={C.blue} opacity={0.8 * Math.sin(Math.PI * prog(lt, 0.6, 4.2))} style={{ filter: "drop-shadow(0 0 20px #68D1FF)" }} />
      {[[400, 760, 2.6], [690, 640, 3.0], [560, 930, 3.4]].map(([x, y, a], i) => { const q = eo(prog(lt, a as number, (a as number) + 0.4)), ok = prog(lt, (a as number) + 1.0, (a as number) + 1.5);
        return <g key={i} transform={`translate(${x},${y}) scale(${q})`} style={{ filter: `drop-shadow(0 0 14px ${ok > 0.5 ? C.green : C.red})` }}>
          <path d="M0 -40 L38 26 H-38 Z" fill="none" stroke={ok > 0.5 ? C.green : C.red} strokeWidth={6} strokeLinejoin="round" />
          {ok > 0.5 ? <path d="M-14 6 L-4 16 L16 -8" fill="none" stroke={C.green} strokeWidth={6} strokeLinecap="round" /> : <path d="M0 -14 V6 M0 14 V16" stroke={C.red} strokeWidth={6} strokeLinecap="round" />}</g>; })}
    </g>}</IconScene>
    {/* 5 systems + compliance: gears, checklist, badge */}
    <IconScene sc={S.s5} t={t}>{(lt) => { const gear = (r: number) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.283; return `M${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}L${(Math.cos(a) * (r + 16)).toFixed(1)},${(Math.sin(a) * (r + 16)).toFixed(1)}`; }).join(" ");
      return <g>
        <g transform={`translate(400,640) rotate(${lt * 28})`} style={GLOW} opacity={eo(prog(lt, 0.1, 0.8))}><circle r={90} fill="none" stroke={C.blue} strokeWidth={6} /><circle r={34} fill="none" stroke={C.white} strokeWidth={5} /><path d={gear(90)} stroke={C.blue} strokeWidth={14} strokeLinecap="round" /></g>
        <g transform={`translate(640,800) rotate(${-lt * 28 + 15})`} style={GLOW} opacity={eo(prog(lt, 0.3, 1.0))}><circle r={64} fill="none" stroke={C.white} strokeWidth={6} /><circle r={24} fill="none" stroke={C.blue} strokeWidth={5} /><path d={gear(64)} stroke={C.white} strokeWidth={12} strokeLinecap="round" /></g>
        {[0, 1, 2].map((i) => <g key={i} transform={`translate(250,${1060 + i * 100})`} opacity={eo(prog(lt, 1.6 + i * 0.5, 2.1 + i * 0.5))} style={GLOW}>
          <rect x={0} y={-30} width={60} height={60} rx={12} fill="none" stroke={C.blue} strokeWidth={4} /><path d="M12 0 L26 14 L48 -14" fill="none" stroke={C.green} strokeWidth={6} strokeLinecap="round" />
          <rect x={90} y={-6} width={420 - i * 70} height={12} rx={6} fill={C.white} opacity={0.75} /></g>)}
        <g transform="translate(850,1130) scale(1.2) translate(-100,-106)" opacity={eo(prog(lt, 3.4, 4.2))} style={GLOW}><Draw d={SHIELD} p={prog(lt, 3.4, 4.6)} col={C.green} w={6} /><Draw d="M65 105 L92 132 L140 78" p={prog(lt, 4.3, 5.2)} col={C.white} w={8} /></g>
      </g>; }}</IconScene>
    {/* 6 people -> processes converge */}
    <IconScene sc={S.s6} t={t}>{(lt) => { const L = [[200, 560], [200, 760], [200, 960]], R = [[880, 560], [880, 760], [880, 960]]; const q = eo(prog(lt, 1.2, 3.4));
      return <g>
        {L.map((a, i) => <g key={i}><line x1={a[0]} y1={a[1]} x2={a[0] + (540 - a[0]) * q} y2={a[1] + (760 - a[1]) * q} stroke={[C.red, C.white, C.green][i]} strokeWidth={4} /><Person x={a[0]} y={a[1]} s={0.75} p={prog(lt, 0.1 + i * 0.25, 0.9 + i * 0.25)} hat col={[C.red, C.white, C.green][i]} /></g>)}
        {R.map((a, i) => <g key={i}><line x1={a[0]} y1={a[1]} x2={a[0] + (540 - a[0]) * q} y2={a[1] + (760 - a[1]) * q} stroke={C.blue} strokeWidth={4} /><g transform={`translate(${a[0]},${a[1]})`} opacity={eo(prog(lt, 0.5 + i * 0.25, 1.1 + i * 0.25))} style={GLOW}><rect x={-60} y={-44} width={120} height={88} rx={16} fill="none" stroke={C.blue} strokeWidth={5} /><path d="M-30 -10 H30 M-30 14 H10" stroke={C.white} strokeWidth={5} strokeLinecap="round" /></g></g>)}
        <g transform="translate(540,760)" style={GLOW}><circle r={150 * eo(prog(lt, 3.2, 4.4))} fill="none" stroke={C.white} strokeWidth={34 * eo(prog(lt, 3.4, 4.4))} strokeDasharray={`${2 * Math.PI * 150 * 0.8} 9999`} transform="rotate(-70)" opacity={eo(prog(lt, 3.2, 4.0))} /><circle r={26 * eo(prog(lt, 3.8, 4.6))} fill={C.blue} cx={120} cy={-120} /></g>
      </g>; }}</IconScene>
    {/* 7 growth + communities */}
    <IconScene sc={S.s7} t={t}>{GrowthWrap}</IconScene>
    {/* 8 nation moves forward: flag of light */}
    <IconScene sc={S.s8} t={t}>{(lt) => { const q = eo(prog(lt, 0.1, 1.2)); return <g transform="translate(540,780)" style={GLOW}>
      <rect x={-330} y={-220} width={110 * q} height={440} fill={C.red} />
      {[C.green, C.white].map((c, i) => <rect key={i} x={-200} y={-220 + i * 147} width={540 * q} height={140} fill={c} />)}
      <rect x={-200} y={-220 + 294} width={540 * q} height={146} fill="#050505" stroke={C.white} strokeWidth={3} opacity={0.9} />
      <path d="M-120 380 L0 300 L120 380 M0 300 V470" stroke={C.blue} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={eo(prog(lt, 1.0, 1.7))} transform={`translate(0,${-40 * eo(prog(lt, 1.0, 2.0))})`} />
    </g>; }}</IconScene>
  </>
);

/* ===================== sound mix ===================== */
const VOICE: [number, number][] = [[0.3, 2.7], [2.9, 7.1], [7.4, 15.1], [16.0, 22.1], [22.5, 33.9], [34.7, 48.2], [48.9, 55.8]];
const musicVol = (t: number) => {
  // anthem = soft bed: ducks under the voice, small lift in the gaps, soft swell after the last word
  let talk = 0;
  for (const [a, b] of VOICE) talk = Math.max(talk, prog(t, a - 0.25, a + 0.25) * (1 - prog(t, b - 0.1, b + 0.5)));
  const bed = 0.115 - 0.072 * talk;     // anthem: 0.115 in gaps, 0.043 under the voice (voice stays on top)
  const end = 0.22 * prog(t, 55.9, 57.1);
  return Math.max(bed, end) * prog(t, 0, 1.5) * (1 - prog(t, 56.9, 58.3));
};

const Common: React.FC<{ t: number; children: React.ReactNode }> = ({ t, children }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <FlagOpening t={t} />
    <Fade sc={S.logo} t={t} fi={0.01} fo={0.7}><Sequence from={Math.round(S.logo.a * FPS)}><CoterLogo sfxVol={0.3} bare speed={LOGO_SPEED} /></Sequence></Fade>
    {children}
    <Keywords t={t} />
    <Sweeps t={t} />
    <Fade sc={S.end} t={t} fi={0.5} fo={0.01}><EndCard t={t} /></Fade>
    <Audio src={staticFile("coter/voice.mp3")} volume={1} />
    <Audio src={staticFile("coter/anthem_soft.mp3")} volume={(f) => musicVol(f / FPS)} />
    <Audio src={staticFile("coter/cuts.wav")} volume={0.3} />
    <Audio src={staticFile("coter/flag_wave.wav")} volume={0.05} />
  </AbsoluteFill>
);

export const CoterVideoImages: React.FC = () => { loadFonts(); const t = useCurrentFrame() / FPS; return <Common t={t}><VariantImages t={t} /></Common>; };
export const CoterVideoIcons: React.FC = () => { loadFonts(); const t = useCurrentFrame() / FPS; return <Common t={t}><VariantIcons t={t} /></Common>; };
