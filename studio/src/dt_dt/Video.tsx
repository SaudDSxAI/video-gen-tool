import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { C, FPS, W, H, VOICE_END, TOTAL, CAPS, CUES, Q, sf, clamp, lerp, eo, eio, eb, prog } from "./common";
import { FONT, loadFonts } from "./fonts";
import { useCurrentFrame } from "remotion";

const useT = () => useCurrentFrame() / FPS;
const FF: React.CSSProperties = { fontFamily: FONT };
const INK = C.ink;
const END = VOICE_END + 0.6;
export const DT_DT_TOTAL = TOTAL;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- key times (from the transcribed voice) ---------- */
const T = {
  title: 0.7, series: 3.0, q: 6.0,
  think: 7.2, q1: 10.5, rain: 11.4, yes1: 12.2, stay1: 13.0, no1: 14.1, q2: 15.1, hot: 16.7, yes2: 17.5, stay2: 18.3, no2: 19.3, play: 20.0,
  works: 21.4, learns: 24.1, data: 25.3, builds: 26.2,
  root: 31.5, dnode: 34.6, leaf: 39.8,
  choose: 42.3, tries: 44.9, picks: 46.6, groups: 48.5, pure: 50.6,
  gini: 54.2, mix: 56.5, g05: 58.0, fully: 59.7, g0: 61.0, wins: 62.0, win2: 63.4,
  split: 64.7, big: 66.4, small: 69.2, answer: 71.2,
};
const SHAKES = [T.play + 0.2, T.pure, T.win2, T.answer + 0.3];

/* ---------- sound cues ---------- */
Q(T.title - 0.05, "swish_fast_1", 0.16); Q(T.title + 0.45, "impact_soft_1", 0.2);
Q(T.series, "ui_pop_1", 0.14); Q(T.q, "magic_sparkle_1", 0.1);
Q(T.q1 - 0.1, "whistle", 0.1); Q(T.rain, "rain", 0.16); Q(T.yes1, "ui_pop_2", 0.14); Q(T.stay1, "impact_soft_1", 0.18);
Q(T.no1, "ui_pop_1", 0.14); Q(T.q2 - 0.1, "whistle", 0.1); Q(T.hot, "magic_sparkle_1", 0.14); Q(T.yes2, "ui_pop_2", 0.14);
Q(T.stay2, "impact_soft_1", 0.18); Q(T.no2, "ui_pop_1", 0.14); Q(T.play - 0.1, "cheer", 0.15); Q(T.play, "success_chime_1", 0.1);
Q(T.works, "switch_click_1", 0.12); Q(T.data, "data_blips_1", 0.12);
for (let i = 0; i < 5; i++) Q(T.builds + i * 0.28, "tick", 0.3);
Q(T.root, "ui_confirm_1", 0.16); Q(T.dnode, "ui_confirm_1", 0.16); Q(T.leaf, "ui_confirm_1", 0.16);
Q(T.choose, "swish_fast_1", 0.14);
for (let i = 0; i < 4; i++) Q(T.tries + i * 0.4, "switch_click_1", 0.13);
Q(T.picks, "rating_ding_4", 0.12); Q(T.groups, "swish_fast_1", 0.14); Q(T.pure, "success_chime_1", 0.12);
Q(T.gini, "ui_pop_2", 0.14); Q(T.mix, "data_blips_1", 0.1); Q(T.g05, "ui_confirm_1", 0.16); Q(T.fully, "swish_fast_1", 0.14);
Q(T.g0, "success_chime_1", 0.12); Q(T.wins, "ui_pop_1", 0.14); Q(T.win2, "rating_ding_4", 0.14);
Q(T.split, "whistle", 0.1); Q(T.big, "ui_pop_2", 0.14);
for (let i = 0; i < 3; i++) Q(T.small + i * 0.4, "ui_pop_1", 0.14);
Q(T.answer, "cheer", 0.17); Q(T.answer + 0.1, "success_chime_1", 0.12);

/* ---------- small pieces ---------- */
const Pop: React.FC<{ t: number; a: number; o0?: number; o1?: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({ t, a, o0, o1, children, style, from = 0.8 }) => {
  const p = eb(prog(t, a, a + 0.38));
  const out = o0 !== undefined && o1 !== undefined ? 1 - prog(t, o0, o1) : 1;
  const o = clamp(prog(t, a, a + 0.16)) * out;
  if (o <= 0.001) return null;
  return <div style={{ position: "absolute", opacity: o, transform: `scale(${lerp(from, 1, p)})`, transformOrigin: "50% 50%", ...style }}>{children}</div>;
};
const Box: React.FC<{ children?: React.ReactNode; bg?: string; style?: React.CSSProperties; sh?: number }> = ({ children, bg = "#fff", style, sh = 8 }) => (
  <div style={{ background: bg, border: `6px solid ${INK}`, borderRadius: 26, boxShadow: `${sh}px ${sh}px 0 ${INK}`, ...FF, ...style }}>{children}</div>
);
const Tag: React.FC<{ children: React.ReactNode; bg?: string; fg?: string; size?: number; style?: React.CSSProperties }> = ({ children, bg = C.green, fg = "#fff", size = 44, style }) => (
  <div style={{ display: "inline-block", background: bg, color: fg, fontWeight: 700, fontSize: size, padding: "6px 22px", borderRadius: 14, border: `5px solid ${INK}`, whiteSpace: "nowrap", ...FF, ...style }}>{children}</div>
);
const Rubber: React.FC<{ text: string; t: number; a: number; size: number; color?: string; style?: React.CSSProperties }> = ({ text, t, a, size, color = INK, style }) => {
  const sh = Array.from({ length: 8 }, (_, i) => `${(i + 1) * 2}px ${(i + 1) * 2}px 0 ${C.green}`).concat([`18px 18px 0 ${INK}`]).join(",");
  return (
    <div style={{ display: "flex", justifyContent: "center", ...FF, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: -2, color, textShadow: sh, ...style }}>
      {[...text].map((ch, i) => {
        const s = t - (a + i * 0.045), p = clamp(s / 0.55);
        const sx = s < 0 ? 0 : 1 + (1 - p) * 1.6 * Math.cos(p * 9) * Math.exp(-p * 3);
        const sy = s < 0 ? 0 : 1 - (1 - p) * 0.55 * Math.cos(p * 9) * Math.exp(-p * 3);
        const dy = s < 0 ? -80 : -(1 - eo(p)) * 80;
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transform: `translateY(${dy}px) scale(${Math.max(0.001, sx)}, ${Math.max(0.001, sy)})`, transformOrigin: "50% 100%", opacity: s < 0 ? 0 : 1 }}>{ch}</span>;
      })}
    </div>
  );
};

/** football ball svg */
const Ball: React.FC<{ x: number; y: number; r?: number; rot?: number }> = ({ x, y, r = 50, rot = 0 }) => {
  const pent = (cx: number, cy: number, s: number) => Array.from({ length: 5 }, (_, i) => `${cx + Math.cos((i / 5) * 6.2832 - 1.5708) * s},${cy + Math.sin((i / 5) * 6.2832 - 1.5708) * s}`).join(" ");
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`}>
      <ellipse cx={0} cy={r * 1.02} rx={r * 0.8} ry={r * 0.18} fill="rgba(0,0,0,0.16)" transform={`rotate(${-rot})`} />
      <circle r={r} fill="#fff" stroke={INK} strokeWidth={r * 0.1} />
      <polygon points={pent(0, 0, r * 0.38)} fill={INK} />
      {Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 6.2832 - 1.5708; return <g key={i}><line x1={Math.cos(a) * r * 0.38} y1={Math.sin(a) * r * 0.38} x2={Math.cos(a) * r * 0.72} y2={Math.sin(a) * r * 0.72} stroke={INK} strokeWidth={r * 0.06} /><polygon points={pent(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.2)} fill={INK} /></g>; })}
    </g>
  );
};
const House: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <polygon points="-48,-6 0,-52 48,-6" fill={C.red} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={-36} y={-6} width={72} height={52} fill="#fff" stroke={INK} strokeWidth={6} />
    <rect x={-10} y={14} width={20} height={32} fill={C.yellow} stroke={INK} strokeWidth={5} />
  </g>
);
const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M-50,20 a28,28 0 0 1 8,-54 a38,38 0 0 1 70,-8 a30,30 0 0 1 24,62 z" fill="#fff" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
  </g>
);
const Sun: React.FC<{ x: number; y: number; t: number; a: number }> = ({ x, y, t, a }) => {
  const p = eb(prog(t, a, a + 0.5));
  return (
    <g transform={`translate(${x},${y}) scale(${p}) rotate(${(t - a) * 60})`}>
      {Array.from({ length: 10 }, (_, i) => <line key={i} x1={Math.cos(i * 0.6283) * 46} y1={Math.sin(i * 0.6283) * 46} x2={Math.cos(i * 0.6283) * 68} y2={Math.sin(i * 0.6283) * 68} stroke={INK} strokeWidth={7} strokeLinecap="round" />)}
      <circle r={36} fill={C.yellow} stroke={INK} strokeWidth={6} />
    </g>
  );
};
const Rain: React.FC<{ x: number; y: number; t: number; a: number; b: number }> = ({ x, y, t, a, b }) => {
  if (t < a || t > b + 0.4) return null;
  const o = clamp(prog(t, a, a + 0.2)) * (1 - prog(t, b, b + 0.4));
  return (
    <g opacity={o}>
      {Array.from({ length: 14 }, (_, i) => {
        const ph = ((t * 1.6 + i * 0.37) % 1);
        const dx = x - 150 + (i % 7) * 50 + (i > 6 ? 25 : 0);
        return <line key={i} x1={dx} y1={y + ph * 150} x2={dx - 8} y2={y + ph * 150 + 32} stroke="#2F7DE1" strokeWidth={7} strokeLinecap="round" opacity={1 - ph * 0.6} />;
      })}
    </g>
  );
};
const Confetti: React.FC<{ x: number; y: number; age: number }> = ({ x, y, age }) => {
  if (age < 0 || age > 1.4) return null;
  const cols = [C.green, C.yellow, C.red, INK, "#2F7DE1"];
  return (
    <g>
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * 6.2832 + i * 0.7, v = 260 + (i % 5) * 70;
        const px = x + Math.cos(a) * v * eo(age / 1.4), py = y + Math.sin(a) * v * eo(age / 1.4) + 260 * age * age;
        return <rect key={i} x={px} y={py} width={16} height={26} fill={cols[i % 5]} stroke={INK} strokeWidth={3} transform={`rotate(${age * 400 + i * 40} ${px} ${py})`} opacity={1 - age / 1.4} />;
      })}
    </g>
  );
};
const Dot: React.FC<{ x: number; y: number; play: boolean; r?: number; o?: number }> = ({ x, y, play, r = 26, o = 1 }) => (
  <g opacity={o}><circle cx={x} cy={y} r={r} fill={play ? C.green : C.red} stroke={INK} strokeWidth={5} />{play ? <polyline points={`${x - r * 0.45},${y} ${x - r * 0.1},${y + r * 0.35} ${x + r * 0.5},${y - r * 0.35}`} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /> : <><line x1={x - r * 0.4} y1={y - r * 0.4} x2={x + r * 0.4} y2={y + r * 0.4} stroke="#fff" strokeWidth={5} strokeLinecap="round" /><line x1={x + r * 0.4} y1={y - r * 0.4} x2={x - r * 0.4} y2={y + r * 0.4} stroke="#fff" strokeWidth={5} strokeLinecap="round" /></>}</g>
);

/* ---------- background: tactics board ---------- */
const Background: React.FC<{ t: number }> = ({ t }) => {
  const dr = (t * 8) % 120;
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g stroke={C.green} strokeWidth={4} fill="none" opacity={0.16}>
          <circle cx={540} cy={960 + Math.sin(t * 0.4) * 20} r={230} />
          <line x1={0} y1={960 + Math.sin(t * 0.4) * 20} x2={W} y2={960 + Math.sin(t * 0.4) * 20} />
          <rect x={160} y={-40 + dr * 0} width={760} height={260} />
          <rect x={160} y={1700} width={760} height={260} />
        </g>
        {Array.from({ length: 6 }, (_, i) => <text key={i} x={80 + i * 190} y={((i * 331 + t * 14) % 2100) - 80} fontSize={54} fontWeight={700} fill={C.green} opacity={0.1} style={FF}>{i % 2 ? "×" : "○"}</text>)}
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- the football tree ---------- */
const Q1 = { x: 540, y: 330 }, Q2 = { x: 700, y: 790 }, H1 = { x: 270, y: 800 }, H2 = { x: 470, y: 1250 }, F1 = { x: 840, y: 1250 };
const Edge: React.FC<{ a: { x: number; y: number }; b: { x: number; y: number }; t: number; s: number; label: string; col: string }> = ({ a, b, t, s, label, col }) => {
  const p = eo(prog(t, s, s + 0.45));
  if (p <= 0) return null;
  const x2 = lerp(a.x, b.x, p), y2 = lerp(a.y, b.y, p);
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={x2} y2={y2} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <g opacity={clamp(p * 2 - 0.6)} transform={`translate(${(a.x + b.x) / 2},${(a.y + b.y) / 2})`}>
        <rect x={-48} y={-24} width={96} height={48} rx={14} fill={col} stroke={INK} strokeWidth={5} />
        <text x={0} y={11} textAnchor="middle" fontSize={30} fontWeight={700} fill="#fff" style={FF}>{label}</text>
      </g>
    </g>
  );
};
const QCard: React.FC<{ p: { x: number; y: number }; t: number; a: number; text: string; w?: number; pulse?: number }> = ({ p, t, a, text, w = 470, pulse = 0 }) => (
  <Pop t={t} a={a} style={{ left: p.x - w / 2, top: p.y - 70, width: w }}>
    <Box bg={C.yellow} style={{ height: 124, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 52, transform: `scale(${1 + pulse * 0.08})` }}>{text}</Box>
  </Pop>
);
const Leaf: React.FC<{ p: { x: number; y: number }; t: number; a: number; kind: "stay" | "play"; pulse?: number }> = ({ p, t, a, kind, pulse = 0 }) => (
  <Pop t={t} a={a} style={{ left: p.x - 160, top: p.y - 100, width: 320 }}>
    <Box bg={kind === "stay" ? C.pink : C.lime} style={{ height: 200, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: `scale(${1 + pulse * 0.08})` }}>
      <svg width={120} height={96} viewBox="-60 -60 120 120" style={{ overflow: "visible" }}>{kind === "stay" ? <House x={0} y={8} s={0.95} /> : <Ball x={0} y={0} r={46} rot={(t - a) * 120} />}</svg>
      <div style={{ fontWeight: 700, fontSize: 44, marginTop: 4 }}>{kind === "stay" ? "Stay inside" : "Go play!"}</div>
    </Box>
  </Pop>
);

const TreeScene: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.think - 0.1 || t > T.choose + 0.5) return null;
  const outA = 1 - prog(t, T.choose, T.choose + 0.5);
  const thinkIn = prog(t, T.think, T.think + 0.4), thinkOut = prog(t, T.q1 - 0.15, T.q1 + 0.1);
  const pulseAt = (a: number) => { const d = t - a; return d > 0 && d < 0.4 ? Math.sin((d / 0.4) * Math.PI) : 0; };
  const treePulse = [0, 1, 2, 3, 4].map((i) => pulseAt(T.builds + i * 0.28));
  const bounce = Math.abs(Math.sin((t - T.think) * 5)) * 60;
  return (
    <AbsoluteFill style={{ opacity: outA }}>
      {t < T.q1 + 0.2 && (
        <AbsoluteFill style={{ opacity: eo(thinkIn) * (1 - thinkOut) }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}><Ball x={540} y={900 - bounce} r={130} rot={(t - T.think) * 200} /></svg>
          <div style={{ position: "absolute", left: 90, top: 330, width: 900 }}>
            <Box bg={C.yellow} style={{ padding: "34px 30px", textAlign: "center", fontWeight: 700, fontSize: 72, lineHeight: 1.1 }}>Play football outside today?</Box>
          </div>
        </AbsoluteFill>
      )}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Edge a={Q1} b={H1} t={t} s={T.yes1} label="YES" col={C.red} />
        <Edge a={Q1} b={Q2} t={t} s={T.no1} label="NO" col={C.green} />
        <Edge a={Q2} b={H2} t={t} s={T.yes2} label="YES" col={C.red} />
        <Edge a={Q2} b={F1} t={t} s={T.no2} label="NO" col={C.green} />
        <Rain x={Q1.x - 100} y={Q1.y - 250} t={t} a={T.rain} b={T.yes1 + 0.9} />
        {t > T.rain && t < T.yes1 + 1.6 && <g opacity={eo(prog(t, T.rain - 0.1, T.rain + 0.3)) * (1 - prog(t, T.yes1 + 1, T.yes1 + 1.6))}><Cloud x={Q1.x - 100} y={Q1.y - 150} s={1.4} /></g>}
        <g opacity={1 - prog(t, T.play + 1.2, T.play + 1.8)}><Sun x={Q2.x + 190} y={Q2.y - 170} t={t} a={T.hot} /></g>
        <Confetti x={F1.x} y={F1.y} age={t - T.play} />
      </svg>
      <QCard p={Q1} t={t} a={T.q1} text="Is it raining?" pulse={Math.max(treePulse[0], pulseAt(T.root))} />
      <Leaf p={H1} t={t} a={T.stay1} kind="stay" pulse={Math.max(treePulse[2], pulseAt(T.leaf))} />
      <QCard p={Q2} t={t} a={T.q2} text="Too hot?" w={380} pulse={Math.max(treePulse[1], pulseAt(T.dnode))} />
      <Leaf p={H2} t={t} a={T.stay2} kind="stay" pulse={Math.max(treePulse[3], pulseAt(T.leaf + 0.3))} />
      <Leaf p={F1} t={t} a={T.play} kind="play" pulse={Math.max(treePulse[4], pulseAt(T.leaf + 0.6))} />
      {/* works + learns from data */}
      <Pop t={t} a={T.works} o0={T.data + 4} o1={T.data + 4.4} style={{ left: 40, top: 150 }}>
        <Tag bg={C.yellow} fg={INK} size={42}>decision tree ✔</Tag>
      </Pop>
      <Pop t={t} a={T.data} o0={T.root - 0.4} o1={T.root + 0.1} style={{ left: 40, top: 1372, width: 340 }}>
        <Box bg="#fff" style={{ padding: "14px 18px", borderRadius: 22 }}>
          <div style={{ fontWeight: 700, fontSize: 30, marginBottom: 6 }}>DATA</div>
          {[["Rain", "Hot", "Played"], ["Yes", "No", "No"], ["No", "No", "Yes"], ["No", "Yes", "No"]].map((r, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 24, fontWeight: i ? 500 : 700, borderTop: i ? `2px solid ${C.soft}` : "none", padding: "3px 0", opacity: clamp(prog(t, T.data + 0.2 + i * 0.25, T.data + 0.5 + i * 0.25)) }}>{r.map((c, j) => <span key={j} style={{ width: 96, textAlign: "center" }}>{c}</span>)}</div>
          ))}
        </Box>
      </Pop>
      {/* labels */}
      <NodeLabel t={t} a={T.root} text="ROOT NODE" style={{ left: 70, top: 120 }} arrow={{ x1: 290, y1: 170, x2: 320, y2: 285 }} bg={C.green} />
      <NodeLabel t={t} a={T.dnode} text="DECISION NODES" style={{ left: 640, top: 610 }} arrow={{ x1: 820, y1: 675, x2: 780, y2: 722 }} bg={C.yellow} fg={INK} />
      <NodeLabel t={t} a={T.leaf} text="LEAF NODES" style={{ left: 330, top: 1390 }} arrow={{ x1: 540, y1: 1390, x2: 520, y2: 1355 }} bg={C.red} />
    </AbsoluteFill>
  );
};
const NodeLabel: React.FC<{ t: number; a: number; text: string; style: React.CSSProperties; arrow: { x1: number; y1: number; x2: number; y2: number }; bg: string; fg?: string }> = ({ t, a, text, style, arrow, bg, fg = "#fff" }) => {
  const o = clamp(prog(t, a, a + 0.2)) * (1 - prog(t, a + 2.6, a + 3.0));
  if (o <= 0) return null;
  const k = eo(prog(t, a + 0.2, a + 0.6));
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o }}>
        <line x1={arrow.x1} y1={arrow.y1} x2={lerp(arrow.x1, arrow.x2, k)} y2={lerp(arrow.y1, arrow.y2, k)} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <circle cx={arrow.x2} cy={arrow.y2} r={10 * k} fill={INK} />
      </svg>
      <Pop t={t} a={a} o0={a + 2.6} o1={a + 3.0} style={style}><Tag bg={bg} fg={fg} size={46}>{text}</Tag></Pop>
    </>
  );
};

/* ---------- title ---------- */
const Title: React.FC<{ t: number }> = ({ t }) => {
  if (t > 7.6) return null;
  const out = 1 - prog(t, 6.7, 7.3);
  const bounce = Math.abs(Math.sin(t * 4.2)) * 130;
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 300 }}><Rubber text="DECISION" t={t} a={T.title} size={176} /></div>
      <div style={{ position: "absolute", left: 0, width: W, top: 500 }}><Rubber text="TREE" t={t} a={T.title + 0.4} size={250} color={C.green} /></div>
      <Pop t={t} a={T.series} style={{ left: 0, width: W, top: 880, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={44}>AI ALGORITHMS · ONE AT A TIME</Tag></Pop>
      {/* mini tree */}
      <Pop t={t} a={T.q} style={{ left: 0, top: 0, width: W, height: H }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <g stroke={INK} strokeWidth={9} strokeLinecap="round"><line x1={540} y1={1060} x2={400} y2={1190} /><line x1={540} y1={1060} x2={680} y2={1190} /><line x1={680} y1={1190} x2={600} y2={1310} /><line x1={680} y1={1190} x2={780} y2={1310} /></g>
          {[[540, 1060, C.yellow], [400, 1190, C.red], [680, 1190, C.yellow], [600, 1310, C.red], [780, 1310, C.green]].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r={36} fill={c as string} stroke={INK} strokeWidth={7} />)}
          <text x={540} y={1074} textAnchor="middle" fontSize={44} fontWeight={700} style={FF}>?</text>
          <text x={680} y={1204} textAnchor="middle" fontSize={44} fontWeight={700} style={FF}>?</text>
        </svg>
      </Pop>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}><Ball x={190} y={1500 - bounce} r={80} rot={t * 220} /></svg>
    </AbsoluteFill>
  );
};

/* ---------- which question first ---------- */
const CANDS = [["Is it raining?", true], ["Is it Monday?", false], ["Is it too hot?", false], ["Likes pizza?", false]] as const;
const Choose: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.choose - 0.1 || t > T.gini - 0.3) return null;
  const inO = clamp(prog(t, T.choose, T.choose + 0.4)), outO = 1 - prog(t, T.gini - 0.7, T.gini - 0.3);
  const scan = clamp((t - T.tries) / 1.6) * 3.99;
  const picked = prog(t, T.picks, T.picks + 0.4);
  const split = eio(prog(t, T.groups, T.groups + 0.9));
  // 10 days: 4 rain days (all stay), 6 no-rain days (5 play, 1 stay)
  const days = [false, false, false, false, true, true, true, true, true, false];
  const cell = (i: number, base: { x: number; y: number }, n: number) => ({ x: base.x + (i % 3) * 66 - 66, y: base.y + Math.floor(i / 3) * 66 });
  const Lg = { x: 300, y: 1330 }, Rg = { x: 760, y: 1330 };
  const rainIdx = [0, 1, 2, 3], dryIdx = [4, 5, 6, 7, 8, 9];
  const mixPos = (i: number) => ({ x: 340 + (i % 5) * 100, y: 1180 + Math.floor(i / 5) * 90 });
  return (
    <AbsoluteFill style={{ opacity: inO * outO }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 130, textAlign: "center", ...FF, fontWeight: 700, fontSize: 74, lineHeight: 1.05 }}>Which question<br />goes <span style={{ color: C.green }}>first</span>?</div>
      {CANDS.map(([q, win], i) => {
        const a = T.tries - 0.5 + i * 0.12;
        const hot = Math.abs(scan - i - 0.5) < 0.5 && picked < 0.1;
        const isWin = win && picked > 0;
        return (
          <Pop key={i} t={t} a={a} from={0.6} style={{ left: 110 + (i % 2) * 450, top: 400 + Math.floor(i / 2) * 170, width: 420 }}>
            <Box bg={isWin ? C.green : hot ? C.yellow : "#fff"} sh={isWin ? 14 : 8} style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 40, color: isWin ? "#fff" : INK, transform: `scale(${isWin ? 1 + 0.08 * Math.sin(picked * Math.PI) + 0.04 : hot ? 1.06 : 1}) ${hot ? `translateY(-6px)` : ""}`, opacity: picked > 0 && !win ? 0.35 : 1 }}>{q}</Box>
          </Pop>
        );
      })}
      <Pop t={t} a={T.picks + 0.2} style={{ left: 0, width: W, top: 760, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={42}>cleanest groups ✔</Tag></Pop>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {days.map((play, i) => {
          const rainy = i < 4;
          const idx = rainy ? rainIdx.indexOf(i) : dryIdx.indexOf(i);
          const ma = mixPos(i), g = cell(idx, rainy ? Lg : Rg, 0);
          const a0 = T.groups - 0.5 + i * 0.03;
          return <Dot key={i} x={lerp(ma.x, g.x, split)} y={lerp(ma.y, g.y, split)} play={play} o={clamp(prog(t, a0, a0 + 0.2))} />;
        })}
        {split > 0.02 && [Lg, Rg].map((b, i) => (
          <g key={i} opacity={split}>
            <rect x={b.x - 130} y={b.y - 60} width={260} height={i ? 190 : 190} rx={22} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="14 10" />
            <text x={b.x} y={b.y - 80} textAnchor="middle" fontSize={34} fontWeight={700} style={FF}>{i ? "No rain" : "Rain"}</text>
          </g>
        ))}
      </svg>
      <Pop t={t} a={T.pure} o0={T.gini - 1.1} o1={T.gini - 0.7} style={{ left: 40, top: 1560, width: 560 }}><Tag bg={C.green} size={36}>PURE = all the same</Tag></Pop>
      {/* glow for pure group */}
      {t > T.pure && <div style={{ position: "absolute", left: Lg.x - 130, top: Lg.y - 60, width: 260, height: 190, borderRadius: 22, boxShadow: `0 0 0 ${8 + 8 * Math.sin((t - T.pure) * 8)}px rgba(31,162,74,0.35)` }} />}
    </AbsoluteFill>
  );
};

/* ---------- Gini ---------- */
const Gini: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.gini - 0.2 || t > T.split + 0.3) return null;
  const inO = clamp(prog(t, T.gini, T.gini + 0.3)), outO = 1 - prog(t, T.split - 0.3, T.split + 0.2);
  const val = t < T.fully ? lerp(0, 0.5, eo(prog(t, T.mix, T.g05))) : lerp(0.5, 0, eio(prog(t, T.fully + 0.1, T.g0)));
  const wob = t > T.g05 && t < T.fully ? Math.sin((t - T.g05) * 9) * 0.008 * (1 - prog(t, T.g05, T.fully)) : 0;
  const ang = Math.PI - ((val + wob) / 0.5) * Math.PI; // 0.5 -> left... map 0->right(0 rad) 0.5->left(pi)? we draw 0 on left
  const needleAng = Math.PI * (1 - (val + wob) / 0.5); // 0 => pi (left), 0.5 => 0 (right)
  void ang;
  const cx = 540, cy = 640, R = 280;
  const arc = (a0: number, a1: number, col: string) => {
    const p = (a: number) => `${cx + Math.cos(a) * R},${cy - Math.sin(a) * R}`;
    return <path d={`M${p(a0)} A${R},${R} 0 0 1 ${p(a1)}`} fill="none" stroke={col} strokeWidth={46} />;
  };
  const mixed = t < T.fully;
  const dots = Array.from({ length: 10 }, (_, i) => ({ x: 270 + (i % 5) * 135, y: 860 + Math.floor(i / 5) * 84, play: mixed ? i % 2 === 0 : true }));
  const flip = (i: number) => { const d = t - (T.fully + i * 0.06); return d > 0 && d < 0.35 ? Math.sin((d / 0.35) * Math.PI) * 0.3 : 0; };
  const formula = mixed ? "1 − (0.5² + 0.5²) = 0.50" : "1 − (1² + 0²) = 0";
  const barsIn = T.wins;
  const bars = [["No question", 0.5, C.soft], ["Bad question", 0.48, C.soft], ["Good question", 0.17, C.green]] as const;
  return (
    <AbsoluteFill style={{ opacity: inO * outO }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 120 }}><Rubber text="GINI SCORE" t={t} a={T.gini} size={110} /></div>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {arc(Math.PI, Math.PI * 0.667, C.green)}{arc(Math.PI * 0.667, Math.PI * 0.333, C.yellow)}{arc(Math.PI * 0.333, 0.001, C.red)}
        <text x={cx - R} y={cy + 56} textAnchor="middle" fontSize={40} fontWeight={700} style={FF}>0</text>
        <text x={cx + R} y={cy + 56} textAnchor="middle" fontSize={40} fontWeight={700} style={FF}>0.5</text>
        <g transform={`translate(${cx},${cy}) rotate(${-needleAng * 180 / Math.PI})`}>
          <line x1={0} y1={0} x2={R - 40} y2={0} stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <circle r={26} fill={INK} />
        </g>
        {dots.map((d, i) => { const f = flip(i); return <g key={i} transform={`translate(${d.x},${d.y}) scale(${1 + f}) translate(${-d.x},${-d.y})`}><Dot x={d.x} y={d.y} play={d.play} o={clamp(prog(t, T.mix - 0.3 + i * 0.05, T.mix - 0.1 + i * 0.05)) * (i < 10 ? 1 : 0)} /></g>; })}
      </svg>
      <div style={{ position: "absolute", left: 0, width: W, top: 672, textAlign: "center", ...FF, fontWeight: 700, fontSize: 96, color: val > 0.3 ? C.red : val > 0.1 ? "#C98F00" : C.green }}>{val.toFixed(2)}</div>
      <Pop t={t} a={mixed ? T.mix + 0.3 : T.g0 - 1.2} style={{ left: 60, width: 960, top: 1040 }}>
        <Box bg={C.card} style={{ padding: "18px 10px", textAlign: "center", fontWeight: 700, fontSize: 48 }}>{formula}</Box>
      </Pop>
      <Pop t={t} a={T.mix} o0={T.fully} o1={T.fully + 0.3} style={{ left: 0, width: W, top: 1200, textAlign: "center" }}><Tag bg={C.red} size={44}>50-50 mix</Tag></Pop>
      <Pop t={t} a={T.fully + 0.3} o0={T.wins - 0.1} o1={T.wins + 0.1} style={{ left: 0, width: W, top: 1200, textAlign: "center" }}><Tag bg={C.green} size={44}>fully pure</Tag></Pop>
      {/* bars */}
      <Pop t={t} a={barsIn} style={{ left: 60, top: 1250, width: 960 }}>
        <Box bg="#fff" style={{ padding: "16px 22px" }}>
          {bars.map(([lab, v, col], i) => {
            const k = eo(prog(t, barsIn + 0.2 + i * 0.25, barsIn + 0.9 + i * 0.25));
            const win = i === 2 && t > T.win2;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", height: 74 }}>
                <div style={{ width: 260, fontWeight: 700, fontSize: 32 }}>{lab}</div>
                <div style={{ position: "relative", flex: 1, height: 46, background: C.card, borderRadius: 12, border: `4px solid ${INK}` }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(v / 0.5) * 100 * k}%`, background: win ? C.green : col === C.green ? C.green : "#B9C0B3", borderRadius: 8 }} />
                </div>
                <div style={{ width: 120, textAlign: "right", fontWeight: 700, fontSize: 36 }}>{(v * k).toFixed(2)}</div>
              </div>
            );
          })}
        </Box>
      </Pop>
      <Pop t={t} a={T.win2} style={{ left: 600, top: 1170 }}><Tag bg={C.yellow} fg={INK} size={38}>LOWEST WINS</Tag></Pop>
    </AbsoluteFill>
  );
};

/* ---------- splitting ---------- */
const Splitting: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.split - 0.1) return null;
  const crack = eio(prog(t, T.split + 0.4, T.split + 1.1));
  const mergeOut = prog(t, T.big - 0.3, T.big);
  const bigP = eb(prog(t, T.big, T.big + 0.5));
  const bigSplit = eio(prog(t, T.small, T.small + 0.5));
  const ans = eb(prog(t, T.answer, T.answer + 0.5));
  const cards = ["Question 1", "Question 2", "Question 3"];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 0, width: W, top: 150 }}><Rubber text="SPLITTING" t={t} a={T.split} size={140} /></div>
      {/* data card cracks in two */}
      {mergeOut < 1 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: 1 - mergeOut }}>
          {[0, 1].map((h) => (
            <div key={h} style={{ position: "absolute", left: 190 + h * 350 + (h ? 1 : -1) * crack * 80, top: 700 + (h ? 1 : -1) * crack * 20, width: 350, height: 420, overflow: "hidden", transform: `rotate(${(h ? 1 : -1) * crack * 6}deg)` }}>
              <div style={{ position: "absolute", left: h ? -350 : 0, top: 0, width: 700, height: 420 }}>
                <Box bg={C.lime} style={{ width: 700, height: 420, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 80, boxSizing: "border-box" }}>ALL DATA</Box>
              </div>
            </div>
          ))}
        </div>
      )}
      {/* big decision */}
      {t >= T.big && (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
          <div style={{ position: "absolute", left: 140, top: 600 - bigSplit * 200, width: 800, opacity: 1 - bigSplit * 0.0, transform: `scale(${lerp(0.6, 1, bigP)})`, transformOrigin: "50% 50%" }}>
            <Box bg={C.yellow} style={{ padding: "50px 20px", textAlign: "center", fontWeight: 700, fontSize: 92 }}>BIG DECISION</Box>
          </div>
          {cards.map((c, i) => {
            const a = T.small + i * 0.4;
            const p = eb(prog(t, a, a + 0.4));
            return p > 0 ? <div key={i} style={{ position: "absolute", left: 90 + i * 300, top: 700 + (i % 2) * 90, width: 260, transform: `scale(${p})` }}><Box bg="#fff" style={{ padding: "30px 8px", textAlign: "center", fontWeight: 700, fontSize: 36 }}>{c}</Box></div> : null;
          })}
          {/* edges from big to smalls */}
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            {cards.map((_, i) => { const a = T.small + i * 0.4, p = eo(prog(t, a - 0.1, a + 0.3)); return <line key={i} x1={540} y1={600 - bigSplit * 200 + 265} x2={lerp(540, 220 + i * 300, p)} y2={lerp(600 - bigSplit * 200 + 265, 700 + (i % 2) * 90, p)} stroke={INK} strokeWidth={8} strokeLinecap="round" />; })}
            <Confetti x={540} y={1180} age={t - T.answer} />
          </svg>
          {ans > 0 && (
            <div style={{ position: "absolute", left: 190, top: 1090, width: 700, transform: `scale(${ans})` }}>
              <Box bg={C.green} sh={12} style={{ padding: "28px 10px", textAlign: "center", fontWeight: 700, fontSize: 84, color: "#fff" }}>ANSWER ✔</Box>
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- captions + sound + root ---------- */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x, i) => t >= (i === 0 ? 0.5 : x.t0) - 0.05 && t < x.t1 + 0.05);
  if (!c) return null;
  const s = Math.max(c.t0, 0.5), a = eo(prog(t, s, s + 0.15));
  return (
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1690, textAlign: "center", ...FF, fontWeight: 700, fontSize: 58, color: INK, opacity: a, lineHeight: 1.15 }}>
      <span style={{ background: "rgba(255,255,255,0.96)", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "4px 18px", borderRadius: 18 }}>{c.text}</span>
    </div>
  );
};
const Sound: React.FC = () => {
  const sorted = [...CUES].sort((a, b) => a.at - b.at);
  const lvl = (f: number) => { const t = f / FPS; return 0.09 * interpolate(t, [0, 1.2, END - 1.5, END - 0.05], [0.3, 1, 1, 0], cl) * (t > VOICE_END ? 1.4 : 0.6); };
  return (
    <>
      <Audio src={staticFile("dt_dt/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(80)} layout="none"><Audio src={staticFile("dt_dt/music.mp3")} volume={(f) => lvl(f) * interpolate(f / FPS, [77, 80], [1, 0], cl)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.3)} layout="none">
          <Audio src={staticFile(`dt_dt/sfx/${c.file}.wav`)} volume={(f) => c.vol * interpolate(f / FPS, [0.9, 1.3], [1, 0], cl)} />
        </Sequence>
      ))}
    </>
  );
};

export const DtDtVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  const sh = SHAKES.reduce((a, s) => { const d = t - s; return d >= 0 && d < 0.5 ? a + Math.exp(-d * 9) * Math.sin(d * 70) : a; }, 0);
  // 3D camera: gentle orbit + push-ins per scene
  const rx = 4 * Math.sin(t * 0.55), ry = 5 * Math.sin(t * 0.37 + 1);
  const zoom = 1 + 0.05 * Math.sin(t * 0.3) + (t > T.root && t < T.leaf + 2 ? 0.04 : 0) + 0.06 * eo(prog(t, T.answer, END));
  return (
    <AbsoluteFill style={{ background: C.white, overflow: "hidden", fontFamily: FONT }}>
      <Background t={t} />
      <AbsoluteFill style={{ perspective: 1900, transform: `translate(${sh * 7}px, ${sh * -5}px)` }}>
        <AbsoluteFill style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg) scale(${zoom})`, transformOrigin: "50% 45%" }}>
          <Title t={t} /><TreeScene t={t} /><Choose t={t} /><Gini t={t} /><Splitting t={t} />
        </AbsoluteFill>
      </AbsoluteFill>
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.white, opacity: prog(t, END - 0.5, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
void eb; void H; void lerp;
