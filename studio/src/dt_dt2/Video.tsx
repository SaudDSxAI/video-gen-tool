import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { C, FPS, W, H, VOICE_END, TOTAL, CAPS, CUES, Q, sf, clamp, lerp, eo, eio, eb, prog } from "./common";
import { FONT, loadFonts } from "./fonts";
import { useCurrentFrame } from "remotion";

const useT = () => useCurrentFrame() / FPS;
const FF: React.CSSProperties = { fontFamily: FONT };
const INK = C.ink;
const END = VOICE_END + 0.6;
export const DT_DT2_TOTAL = TOTAL;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- key times (from the transcribed voice) ---------- */
const T = {
  title: 0.7, series: 3.0, q: 6.0,
  think: 7.2, q1: 10.5, rain: 11.4, yes1: 12.0, stay1: 12.9, no1: 14.0, q2: 15.0, hot: 16.6, yes2: 17.4, stay2: 18.2, no2: 19.2, play: 19.9,
  said: 21.0, learnIn: 23.6, manual: 25.2, algo: 28.1, tree3: 28.9, data3: 29.5,
  ds: 31.5, answers: 34.0, feats: 37.2, temp: 37.9, played: 39.5, pat: 43.2, newrow: 45.6, pred: 46.6,
  build: 47.3, root: 54.0, dnode: 57.2, leaf: 62.9,
  which: 66.3, tries: 70.2, split0: 72.5, splitting: 77.4, goal: 78.4, pure: 83.5,
  gHead: 84.5, gTitle: 88.8, gauge: 90.8, tag10: 92.0, ten: 96.7, five: 98.6, up: 103.4, flip: 106.2, down: 108.6, pureTag: 110.8, lower: 112.9,
  wTitle: 117.4, wGroups: 118.6, wFormula: 120.4, bars: 122.3, win: 124.9,
  rq1: 126.0, ryes1: 126.5, rstay1: 126.9, rno1: 127.4, rq2: 128.3, ryes2: 129.4, rstay2: 129.8, rno2: 130.4, rplay: 130.9, stop: 133.0, dsCard: 134.4, fin: 140.9,
};
const SHAKES = [T.play + 0.2, T.pure, T.win, T.fin];

/* ---------- sound cues ---------- */
Q(T.title - 0.05, "swish_fast_1", 0.16); Q(T.title + 0.45, "impact_soft_1", 0.2); Q(T.series, "ui_pop_1", 0.14); Q(T.q, "magic_sparkle_1", 0.1);
Q(T.q1 - 0.1, "whistle", 0.1); Q(T.rain, "rain", 0.16); Q(T.yes1, "ui_pop_2", 0.14); Q(T.stay1, "impact_soft_1", 0.18); Q(T.no1, "ui_pop_1", 0.14);
Q(T.q2 - 0.1, "whistle", 0.1); Q(T.hot, "magic_sparkle_1", 0.14); Q(T.yes2, "ui_pop_2", 0.14); Q(T.stay2, "impact_soft_1", 0.18); Q(T.no2, "ui_pop_1", 0.14);
Q(T.play - 0.1, "cheer", 0.15); Q(T.play, "success_chime_1", 0.1); Q(T.said, "switch_click_1", 0.12);
Q(T.learnIn, "ui_pop_1", 0.14); Q(T.manual + 0.8, "impact_soft_1", 0.2); Q(T.algo, "swish_fast_1", 0.14); Q(T.tree3, "ui_confirm_1", 0.16); Q(T.data3, "data_blips_1", 0.12);
Q(T.ds - 0.1, "swish_fast_1", 0.14); for (let i = 0; i < 10; i++) Q(T.ds + i * 0.16, "tick", 0.3);
Q(T.answers, "rating_ding_4", 0.1); Q(T.feats, "switch_click_1", 0.13); Q(T.temp, "switch_click_1", 0.13); Q(T.played, "rating_ding_4", 0.1);
Q(T.pat, "magic_sparkle_1", 0.12); Q(T.newrow, "ui_pop_1", 0.14); Q(T.pred, "success_chime_1", 0.12);
Q(T.build - 0.1, "swish_fast_1", 0.14); [48.9, 49.4, 49.9, 50.2, 50.5, 51.0, 51.3].forEach((x) => Q(x, "ui_pop_1", 0.12));
Q(T.root, "ui_confirm_1", 0.16); Q(T.dnode, "ui_confirm_1", 0.16); Q(T.leaf, "ui_confirm_1", 0.16);
Q(T.which, "swish_fast_1", 0.14); [0, 1, 2].forEach((i) => { Q(T.tries + i * 0.55, "ui_pop_1", 0.13); Q(T.split0 + i * 0.9, "swish_fast_1", 0.12); });
Q(T.splitting, "ui_pop_2", 0.14); Q(T.goal, "switch_click_1", 0.12); Q(T.pure, "success_chime_1", 0.12); Q(T.pure + 0.4, "ui_pop_1", 0.12);
Q(T.gHead, "ui_pop_2", 0.14); Q(T.gTitle, "ui_pop_2", 0.14); Q(T.tag10, "data_blips_1", 0.1); Q(T.ten, "ui_pop_1", 0.14); Q(T.five, "switch_click_1", 0.13);
Q(T.up, "ui_confirm_1", 0.16); Q(T.flip, "swish_fast_1", 0.14); Q(T.down + 0.9, "success_chime_1", 0.12); Q(T.lower, "rating_ding_4", 0.14);
Q(T.wTitle, "ui_pop_2", 0.14); Q(T.wGroups, "swish_fast_1", 0.14); Q(T.wGroups + 1.2, "ui_pop_1", 0.14); Q(T.wFormula, "ui_confirm_1", 0.16);
[0, 1, 2].forEach((i) => Q(T.bars + 0.1 + i * 0.3, "switch_click_1", 0.13)); Q(T.win, "rating_ding_4", 0.14);
[T.rq1, T.ryes1, T.rstay1, T.rno1, T.rq2, T.ryes2, T.rstay2, T.rno2, T.rplay].forEach((x) => Q(x, "ui_pop_1", 0.12));
Q(T.stop, "ui_confirm_1", 0.16); Q(T.dsCard, "swish_fast_1", 0.14); Q(T.fin - 0.1, "cheer", 0.17); Q(T.fin, "success_chime_1", 0.12);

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


/* ================= NEW SCENES ================= */
type TA = { q1: number; yes1: number; stay1: number; no1: number; q2: number; yes2: number; stay2: number; no2: number; play: number };
const Chip: React.FC<{ t: number; a: number; left: number; top: number; text: string; bg?: string; fg?: string; size?: number; w?: number }> = ({ t, a, left, top, text, bg = "#fff", fg = INK, size = 30, w = 300 }) => (
  <Pop t={t} a={a} from={0.7} style={{ left, top, width: w, textAlign: "center" }}>
    <div style={{ display: "inline-block", background: bg, color: fg, border: `4px solid ${INK}`, borderRadius: 14, padding: "4px 14px", fontWeight: 700, fontSize: size, whiteSpace: "nowrap", ...FF }}>{text}</div>
  </Pop>
);
const TreeView: React.FC<{ t: number; a: TA; weather?: boolean; chips?: string[]; chipAt?: number; thinkBall?: boolean; confetti?: number; pulse?: number }> = ({ t, a, weather, chips, chipAt = 0, thinkBall, confetti, pulse = 0 }) => {
  const thinkIn = prog(t, T.think, T.think + 0.4), thinkOut = prog(t, T.q1 - 0.15, T.q1 + 0.1);
  const bounce = Math.abs(Math.sin((t - T.think) * 5)) * 60;
  const pl = pulse;
  return (
    <AbsoluteFill>
      {thinkBall && t < a.q1 + 0.2 && (
        <AbsoluteFill style={{ opacity: eo(thinkIn) * (1 - thinkOut) }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}><Ball x={540} y={900 - bounce} r={130} rot={(t - T.think) * 200} /></svg>
          <div style={{ position: "absolute", left: 90, top: 330, width: 900 }}>
            <Box bg={C.yellow} style={{ padding: "34px 30px", textAlign: "center", fontWeight: 700, fontSize: 72, lineHeight: 1.1 }}>Play football outside today?</Box>
          </div>
        </AbsoluteFill>
      )}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <Edge a={Q1} b={H1} t={t} s={a.yes1} label="YES" col={C.red} />
        <Edge a={Q1} b={Q2} t={t} s={a.no1} label="NO" col={C.green} />
        <Edge a={Q2} b={H2} t={t} s={a.yes2} label="YES" col={C.red} />
        <Edge a={Q2} b={F1} t={t} s={a.no2} label="NO" col={C.green} />
        {weather && <>
          <Rain x={Q1.x - 100} y={Q1.y - 250} t={t} a={T.rain} b={T.yes1 + 0.9} />
          {t > T.rain && t < T.yes1 + 1.6 && <g opacity={eo(prog(t, T.rain - 0.1, T.rain + 0.3)) * (1 - prog(t, T.yes1 + 1, T.yes1 + 1.6))}><Cloud x={Q1.x - 100} y={Q1.y - 150} s={1.4} /></g>}
          <g opacity={1 - prog(t, T.play + 1.2, T.play + 1.8)}><Sun x={Q2.x + 190} y={Q2.y - 170} t={t} a={T.hot} /></g>
        </>}
        {confetti !== undefined && <Confetti x={F1.x} y={F1.y} age={t - confetti} />}
      </svg>
      <QCard p={Q1} t={t} a={a.q1} text="Is it raining?" pulse={pl} />
      <Leaf p={H1} t={t} a={a.stay1} kind="stay" pulse={pl} />
      <QCard p={Q2} t={t} a={a.q2} text="Too hot?" w={380} pulse={pl} />
      <Leaf p={H2} t={t} a={a.stay2} kind="stay" pulse={pl} />
      <Leaf p={F1} t={t} a={a.play} kind="play" pulse={pl} />
      {chips && <>
        <Chip t={t} a={chipAt} left={Q1.x - 170} top={188} text={chips[0]} w={340} />
        <Chip t={t} a={chipAt + 0.15} left={H1.x - 150} top={H1.y + 112} text={chips[1]} />
        <Chip t={t} a={chipAt + 0.3} left={Q2.x + 20} top={Q2.y - 150} text={chips[2]} w={320} />
        <Chip t={t} a={chipAt + 0.45} left={H2.x - 150} top={H2.y + 112} text={chips[3]} />
        <Chip t={t} a={chipAt + 0.6} left={F1.x - 150} top={F1.y + 112} text={chips[4]} />
      </>}
    </AbsoluteFill>
  );
};
const TA1: TA = { q1: T.q1, yes1: T.yes1, stay1: T.stay1, no1: T.no1, q2: T.q2, yes2: T.yes2, stay2: T.stay2, no2: T.no2, play: T.play };
const TA2: TA = { q1: 48.9, yes1: 49.4, stay1: 49.9, no1: 50.2, q2: 50.5, yes2: 51.0, stay2: 51.3, no2: 51.3, play: 51.3 };
const TA3: TA = { q1: T.rq1, yes1: T.ryes1, stay1: T.rstay1, no1: T.rno1, q2: T.rq2, yes2: T.ryes2, stay2: T.rstay2, no2: T.rno2, play: T.rplay };

const Arrows: React.FC<{ t: number; a: number; dur?: number; text: string; style: React.CSSProperties; arrows: { x1: number; y1: number; x2: number; y2: number }[]; bg: string; fg?: string }> = ({ t, a, dur = 3.4, text, style, arrows, bg, fg = "#fff" }) => {
  const o = clamp(prog(t, a, a + 0.2)) * (1 - prog(t, a + dur, a + dur + 0.4));
  if (o <= 0) return null;
  const k = eo(prog(t, a + 0.2, a + 0.6));
  return (
    <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o }}>
        {arrows.map((r, i) => <g key={i}><line x1={r.x1} y1={r.y1} x2={lerp(r.x1, r.x2, k)} y2={lerp(r.y1, r.y2, k)} stroke={INK} strokeWidth={8} strokeLinecap="round" /><circle cx={r.x2} cy={r.y2} r={10 * k} fill={INK} /></g>)}
      </svg>
      <Pop t={t} a={a} o0={a + dur} o1={a + dur + 0.4} style={style}><Tag bg={bg} fg={fg} size={46}>{text}</Tag></Pop>
    </>
  );
};

/* ----- scene: first tree ----- */
const SceneTreeA: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.think - 0.1 || t > T.learnIn + 0.6) return null;
  const o = 1 - prog(t, T.learnIn - 0.2, T.learnIn + 0.5);
  const d = t - T.said; const pulse = d > 0 && d < 0.5 ? Math.sin((d / 0.5) * Math.PI) : 0;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <TreeView t={t} a={TA1} weather thinkBall confetti={T.play} pulse={pulse} />
      <Pop t={t} a={T.said} o0={T.learnIn - 0.5} o1={T.learnIn} style={{ left: 40, top: 150 }}><Tag bg={C.yellow} fg={INK} size={42}>DECISION TREE ✔</Tag></Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: learns from data ----- */
const Gear: React.FC<{ x: number; y: number; r: number; rot: number }> = ({ x, y, r, rot }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`}>
    {Array.from({ length: 10 }, (_, i) => <rect key={i} x={-r * 0.14} y={-r * 1.18} width={r * 0.28} height={r * 0.4} fill={C.yellow} stroke={INK} strokeWidth={6} transform={`rotate(${i * 36})`} />)}
    <circle r={r} fill={C.yellow} stroke={INK} strokeWidth={7} /><circle r={r * 0.38} fill="#fff" stroke={INK} strokeWidth={6} />
  </g>
);
const MiniTable: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <rect x={-80} y={-70} width={160} height={140} rx={14} fill="#fff" stroke={INK} strokeWidth={7} />
    {[-30, 10, 50].map((yy) => <line key={yy} x1={-80} y1={yy} x2={80} y2={yy} stroke={INK} strokeWidth={5} />)}
    <line x1={-26} y1={-70} x2={-26} y2={70} stroke={INK} strokeWidth={5} /><line x1={28} y1={-70} x2={28} y2={70} stroke={INK} strokeWidth={5} />
    <rect x={-78} y={-68} width={50} height={36} fill={C.yellow} opacity={0.9} />
  </g>
);
const MiniTree: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    <g stroke={INK} strokeWidth={8} strokeLinecap="round"><line x1={0} y1={-60} x2={-55} y2={0} /><line x1={0} y1={-60} x2={55} y2={0} /><line x1={55} y1={0} x2={20} y2={60} /><line x1={55} y1={0} x2={90} y2={60} /></g>
    {[[0, -60, C.yellow], [-55, 0, C.red], [55, 0, C.yellow], [20, 60, C.red], [90, 60, C.green]].map(([a, b, c], i) => <circle key={i} cx={a as number} cy={b as number} r={22} fill={c as string} stroke={INK} strokeWidth={6} />)}
  </g>
);
const SceneLearn: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.learnIn - 0.1 || t > T.ds + 0.6) return null;
  const o = clamp(prog(t, T.learnIn, T.learnIn + 0.4)) * (1 - prog(t, T.ds - 0.2, T.ds + 0.5));
  const x1 = eo(prog(t, T.manual + 0.5, T.manual + 0.8)), x2 = eo(prog(t, T.manual + 0.75, T.manual + 1.05));
  const gr = (t - T.algo) * 90;
  const ar = (a: number) => eo(prog(t, a, a + 0.4));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Pop t={t} a={T.learnIn + 0.2} style={{ left: 70, top: 280, width: 940 }}>
        <Box bg={C.card} style={{ padding: "44px 20px", textAlign: "center", fontWeight: 700, fontSize: 60, lineHeight: 1.15 }}>Questions<br />written by hand</Box>
      </Pop>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <line x1={110} y1={310} x2={lerp(110, 970, x1)} y2={lerp(310, 560, x1)} stroke={C.red} strokeWidth={22} strokeLinecap="round" />
        <line x1={970} y1={310} x2={lerp(970, 110, x2)} y2={lerp(310, 560, x2)} stroke={C.red} strokeWidth={22} strokeLinecap="round" />
        {t > T.algo - 0.1 && <>
          <g opacity={ar(T.data3)}><MiniTable x={190} y={1050} /></g>
          <g opacity={ar(T.algo)} ><Gear x={540} y={1050} r={86} rot={gr} /></g>
          <g opacity={ar(T.tree3)}><MiniTree x={870} y={1050} /></g>
          <g opacity={ar(T.data3 + 0.2)}><line x1={290} y1={1050} x2={420} y2={1050} stroke={INK} strokeWidth={9} strokeLinecap="round" /><polygon points="420,1028 456,1050 420,1072" fill={INK} /></g>
          <g opacity={ar(T.tree3 + 0.2)}><line x1={650} y1={1050} x2={770} y2={1050} stroke={INK} strokeWidth={9} strokeLinecap="round" /><polygon points="770,1028 806,1050 770,1072" fill={INK} /></g>
        </>}
      </svg>
      <Pop t={t} a={T.algo} style={{ left: 380, top: 1190, width: 320, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>ALGORITHM</Tag></Pop>
      <Pop t={t} a={T.data3} style={{ left: 60, top: 1190, width: 280, textAlign: "center" }}><Tag bg="#fff" fg={INK} size={40}>DATA</Tag></Pop>
      <Pop t={t} a={T.tree3} style={{ left: 740, top: 1190, width: 260, textAlign: "center" }}><Tag bg={C.green} size={40}>TREE</Tag></Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: dataset ----- */
const DS = [[1, 0, 1, 0], [1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [0, 0, 0, 1], [0, 0, 1, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0, 1], [0, 1, 0, 0]];
const COLW = [110, 210, 210, 210, 230];
const SceneData: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.ds - 0.2 || t > T.build + 0.8) return null;
  const o = clamp(prog(t, T.ds - 0.1, T.ds + 0.3)) * (1 - prog(t, T.build - 0.4, T.build + 0.4));
  const hl = (c: number) => {
    const wins: [number, number, number][] = [[4, T.answers, T.answers + 2.2], [1, T.feats, T.feats + 0.7], [2, T.temp, T.temp + 0.7], [4, T.played, T.played + 1.2]];
    let v = 0; for (const [cc, a, b] of wins) if (cc === c && t >= a && t <= b) v = 1;
    return v;
  };
  const rowTop = 360, rh = 72;
  const pat = prog(t, T.pat, T.pat + 0.4);
  const hdr = ["Day", "Rain?", "Too hot?", "Monday?", "Played?"];
  const Cell = (txt: string, c: number, bold: boolean, extra?: React.CSSProperties) => {
    const yes = txt === "Yes";
    return <div key={c} style={{ width: COLW[c], textAlign: "center", fontWeight: bold ? 700 : 500, fontSize: 36, color: bold ? INK : c === 4 ? (yes ? C.green : C.red) : INK, background: hl(c) ? `rgba(255,210,31,${0.55 * hl(c)})` : "transparent", ...extra }}>{txt}</div>;
  };
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 130, textAlign: "center", ...FF, fontWeight: 700, fontSize: 64 }}>Our dataset: 10 days</div>
      <Pop t={t} a={T.feats} o0={T.pat - 0.2} o1={T.pat + 0.2} style={{ left: 200, top: 262 }}><Tag bg={C.green} size={34}>WEATHER FACTS</Tag></Pop>
      <Pop t={t} a={T.answers} o0={T.pat - 0.2} o1={T.pat + 0.2} style={{ left: 690, top: 262 }}><Tag bg={C.red} size={34}>CORRECT ANSWER</Tag></Pop>
      <Pop t={t} a={T.ds} style={{ left: 30, top: rowTop - 20, width: 1020 }}>
        <Box bg="#fff" style={{ padding: "10px 8px 12px", borderRadius: 22 }}>
          <div style={{ display: "flex", justifyContent: "center", height: 70, alignItems: "center", borderBottom: `5px solid ${INK}` }}>{hdr.map((h, c) => Cell(h, c, true, { fontSize: 33, lineHeight: "70px" }))}</div>
          {DS.map((r, i) => {
            const a = T.ds + i * 0.16, vis = clamp(prog(t, a, a + 0.2));
            const rainy = i < 4;
            return (
              <div key={i} style={{ display: "flex", justifyContent: "center", height: rh - 6, alignItems: "center", opacity: vis, background: rainy && pat > 0 ? `rgba(229,56,59,${0.12 * pat})` : "transparent", borderBottom: i < 9 ? `2px solid ${C.soft}` : "none" }}>
                {Cell(String(i + 1), 0, false)}{Cell(r[0] ? "Yes" : "No", 1, false)}{Cell(r[1] ? "Yes" : "No", 2, false)}{Cell(r[2] ? "Yes" : "No", 3, false)}{Cell(r[3] ? "Yes" : "No", 4, false)}
              </div>
            );
          })}
        </Box>
      </Pop>
      <Pop t={t} a={T.pat} o0={T.newrow - 0.2} o1={T.newrow + 0.2} style={{ left: 60, top: 1240, width: 960, textAlign: "center" }}><Tag bg={C.red} size={40}>Rain days: nobody played (4 of 4)</Tag></Pop>
      <Pop t={t} a={T.newrow} style={{ left: 30, top: 1240, width: 1020 }}>
        <Box bg={C.lime} style={{ padding: "12px 8px" }}>
          <div style={{ display: "flex", justifyContent: "center", height: 66, alignItems: "center" }}>
            {["NEW", "No", "No", "No"].map((x, c) => Cell(x, c, c === 0))}
            <div style={{ width: COLW[4], textAlign: "center", fontWeight: 700, fontSize: 40, color: C.green }}>{t > T.pred ? "Yes ✔" : "?"}</div>
          </div>
          <div style={{ textAlign: "center", fontWeight: 500, fontSize: 30, marginTop: 4 }}>A new day: the tree predicts the answer</div>
        </Box>
      </Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: build tree + node names ----- */
const SceneBuild: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.build - 0.1 || t > T.which + 0.6) return null;
  const o = clamp(prog(t, T.build, T.build + 0.4)) * (1 - prog(t, T.which - 0.3, T.which + 0.4));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <TreeView t={t} a={TA2} chips={["10 days · 5 ✔ · 5 ✘", "4 days · 4 ✘", "6 days · 5 ✔ · 1 ✘", "1 day · 1 ✘", "5 days · 5 ✔"]} chipAt={51.8} />
      <Pop t={t} a={T.build} o0={T.root - 0.3} o1={T.root} style={{ left: 0, width: W, top: 85, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>BUILDING THE TREE</Tag></Pop>
      <Arrows t={t} a={T.root} text="ROOT NODE" style={{ left: 60, top: 100 }} arrows={[{ x1: 290, y1: 160, x2: 330, y2: 290 }]} bg={C.green} />
      <Arrows t={t} a={T.dnode} text="DECISION NODES" style={{ left: 600, top: 610 }} arrows={[{ x1: 760, y1: 675, x2: 740, y2: 718 }]} bg={C.yellow} fg={INK} dur={4.2} />
      <Arrows t={t} a={T.leaf} text="LEAF NODES" style={{ left: 380, top: 1500 }} arrows={[]} bg={C.red} dur={3.4} />
      {[[170, 978], [320, 1420], [690, 1420]].map(([x, y], i) => <Pop key={i} t={t} a={T.leaf + i * 0.3} o0={T.leaf + 3.4} o1={T.leaf + 3.8} style={{ left: x, top: y, width: 220, textAlign: "center" }}><Tag bg={C.red} size={34}>LEAF</Tag></Pop>)}
    </AbsoluteFill>
  );
};

/* ----- scene: which question + splitting + pure ----- */
const ROWS3 = [
  { q: "Is it raining?", yes: [0, 0, 0, 0], no: [1, 1, 1, 1, 1, 0] },
  { q: "Is it too hot?", yes: [0], no: [1, 1, 1, 1, 1, 0, 0, 0, 0] },
  { q: "Is it Monday?", yes: [1, 0], no: [1, 1, 1, 1, 0, 0, 0, 0] },
];
const DotGrid: React.FC<{ x: number; y: number; dots: number[]; split: number; from: { x: number; y: number }; o: number; cols?: number }> = ({ x, y, dots, split, from, o, cols = 5 }) => (
  <g>{dots.map((p, i) => {
    const tx = x + (i % cols) * 50, ty = y + Math.floor(i / cols) * 50;
    return <Dot key={i} x={lerp(from.x, tx, split)} y={lerp(from.y, ty, split)} play={!!p} r={19} o={o} />;
  })}</g>
);
const SceneChoose: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.which - 0.1 || t > T.gHead + 0.6) return null;
  const o = clamp(prog(t, T.which, T.which + 0.4)) * (1 - prog(t, T.gHead - 0.4, T.gHead + 0.4));
  const dim = prog(t, T.goal, T.goal + 0.5);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 120, textAlign: "center", ...FF, fontWeight: 700, fontSize: 70, lineHeight: 1.05, opacity: 1 - prog(t, T.splitting - 0.4, T.splitting) }}>Which question<br />goes <span style={{ color: C.green }}>first</span>?</div>
      <div style={{ position: "absolute", left: 0, width: W, top: 140, opacity: prog(t, T.splitting, T.splitting + 0.2) }}><Rubber text="SPLITTING" t={t} a={T.splitting} size={130} /></div>
      {ROWS3.map((r, i) => {
        const y0 = 360 + i * 330, a = T.tries + i * 0.55;
        const sp = eio(prog(t, T.split0 + i * 0.9, T.split0 + i * 0.9 + 0.9));
        const vis = clamp(prog(t, a, a + 0.25));
        const op = i === 0 ? 1 : 1 - dim * 0.72;
        const from = { x: 190, y: y0 + 75 };
        const pulse = i === 0 && t > T.pure ? 8 + 8 * Math.sin((t - T.pure) * 8) : 0;
        return (
          <React.Fragment key={i}>
            <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: vis * op }}>
              <rect x={400} y={y0} width={300} height={190} rx={22} fill={i === 0 && t > T.pure ? C.lime : "#fff"} stroke={INK} strokeWidth={6} strokeDasharray="14 10" />
              <rect x={730} y={y0} width={310} height={190} rx={22} fill="#fff" stroke={INK} strokeWidth={6} strokeDasharray="14 10" />
              <text x={550} y={y0 - 14} textAnchor="middle" fontSize={32} fontWeight={700} style={FF}>YES</text>
              <text x={885} y={y0 - 14} textAnchor="middle" fontSize={32} fontWeight={700} style={FF}>NO</text>
              {pulse > 0 && <rect x={400 - pulse / 2} y={y0 - pulse / 2} width={300 + pulse} height={190 + pulse} rx={26} fill="none" stroke={C.green} strokeWidth={6} opacity={0.55} />}
              <DotGrid x={430} y={y0 + 40} dots={r.yes} split={sp} from={from} o={1} />
              <DotGrid x={760} y={y0 + 40} dots={r.no} split={sp} from={from} o={1} />
              <line x1={340} y1={y0 + 95} x2={390} y2={y0 + 95} stroke={INK} strokeWidth={8} strokeLinecap="round" opacity={sp} />
            </svg>
            <Pop t={t} a={a} from={0.6} style={{ left: 40, top: y0 + 20, width: 300, opacity: op }}>
              <Box bg={C.yellow} style={{ height: 110, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 36, textAlign: "center", lineHeight: 1.05 }}>{r.q}</Box>
            </Pop>
          </React.Fragment>
        );
      })}
      <Pop t={t} a={T.splitting + 0.2} o0={T.goal - 0.3} o1={T.goal} style={{ left: 60, top: 1350, width: 960, textAlign: "center" }}><Box bg={C.card} style={{ padding: "16px 10px", fontWeight: 700, fontSize: 44 }}>Splitting = dividing data into groups</Box></Pop>
      <Pop t={t} a={T.goal + 0.2} style={{ left: 60, top: 1350, width: 960, textAlign: "center" }}><Box bg={C.card} style={{ padding: "16px 10px", fontWeight: 700, fontSize: 44 }}>Goal: groups with the same answer</Box></Pop>
      <Pop t={t} a={T.pure} style={{ left: 440, top: 250 }}><Tag bg={C.green} size={36}>PURE ✔</Tag></Pop>
      <Pop t={t} a={T.pure + 0.4} style={{ left: 770, top: 250 }}><Tag bg={C.yellow} fg={INK} size={36}>almost pure</Tag></Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: Gini impurity ----- */
const SceneGini: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.gHead - 0.2 || t > T.wTitle + 0.6) return null;
  const o = clamp(prog(t, T.gHead, T.gHead + 0.3)) * (1 - prog(t, T.wTitle - 0.5, T.wTitle + 0.3));
  const val = t < T.flip ? lerp(0, 0.5, eo(prog(t, T.up, T.up + 1.8))) : lerp(0.5, 0, eio(prog(t, T.down, T.down + 1.1)));
  const needleAng = Math.PI * (1 - val / 0.5);
  const cx = 540, cy = 700, R = 270;
  const arc = (a0: number, a1: number, col: string) => {
    const p = (a: number) => `${cx + Math.cos(a) * R},${cy - Math.sin(a) * R}`;
    return <path d={`M${p(a0)} A${R},${R} 0 0 1 ${p(a1)}`} fill="none" stroke={col} strokeWidth={44} />;
  };
  const flipF = (i: number) => { const d = t - (T.flip + i * 0.06); return d > 0 && d < 0.35 ? Math.sin((d / 0.35) * Math.PI) * 0.3 : 0; };
  const colorOf = (i: number) => (t < T.flip + i * 0.06 ? i % 2 === 0 : true);
  const dots = Array.from({ length: 10 }, (_, i) => ({ x: 270 + (i % 5) * 135, y: 930 + Math.floor(i / 5) * 84 }));
  const formula = t < T.flip ? "1 − (0.5² + 0.5²) = 0.50" : "1 − (1² + 0²) = 0";
  const fa = t < T.flip ? T.up + 0.4 : T.flip + 0.7;
  const showNum = t >= T.up;
  const mk = clamp(prog(t, T.lower, T.lower + 0.4));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 60, width: W - 120, top: 140, textAlign: "center", ...FF, fontWeight: 700, fontSize: 76, lineHeight: 1.08, opacity: (1 - prog(t, T.gTitle - 0.3, T.gTitle)) }}>How do we measure<br /><span style={{ color: C.green }}>purity</span>?</div>
      <div style={{ position: "absolute", left: 0, width: W, top: 130, opacity: prog(t, T.gTitle, T.gTitle + 0.2) }}><Rubber text="GINI IMPURITY" t={t} a={T.gTitle} size={104} /></div>
      <Pop t={t} a={T.gauge} style={{ left: 0, top: 0, width: W, height: H }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          {arc(Math.PI, Math.PI * 0.667, C.green)}{arc(Math.PI * 0.667, Math.PI * 0.333, C.yellow)}{arc(Math.PI * 0.333, 0.001, C.red)}
          <text x={cx - R} y={cy + 56} textAnchor="middle" fontSize={38} fontWeight={700} style={FF}>0</text>
          <text x={cx + R} y={cy + 56} textAnchor="middle" fontSize={38} fontWeight={700} style={FF}>0.5</text>
          <text x={cx - R} y={cy + 100} textAnchor="middle" fontSize={30} fontWeight={500} style={FF}>pure</text>
          <text x={cx + R} y={cy + 100} textAnchor="middle" fontSize={30} fontWeight={500} style={FF}>mixed</text>
          <g transform={`translate(${cx},${cy}) rotate(${-needleAng * 180 / Math.PI})`}><line x1={0} y1={0} x2={R - 40} y2={0} stroke={INK} strokeWidth={14} strokeLinecap="round" /><circle r={26} fill={INK} /></g>
        </svg>
      </Pop>
      {showNum && <div style={{ position: "absolute", left: 0, width: W, top: 735, textAlign: "center", ...FF, fontWeight: 700, fontSize: 96, color: val > 0.3 ? C.red : val > 0.1 ? "#C98F00" : C.green }}>{val.toFixed(2)}</div>}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {dots.map((d, i) => {
          const a = T.tag10 + i * 0.05;
          const f = flipF(i);
          const play = t < T.ten ? (i * 7 % 10 < 5) : colorOf(i);
          return <g key={i} transform={`translate(${d.x},${d.y}) scale(${1 + f}) translate(${-d.x},${-d.y})`}><Dot x={d.x} y={d.y} play={play} o={clamp(prog(t, a, a + 0.2))} /></g>;
        })}
      </svg>
      <Pop t={t} a={T.tag10} o0={T.ten - 0.2} o1={T.ten} style={{ left: 0, width: W, top: 1090, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>how mixed are the answers?</Tag></Pop>
      <Pop t={t} a={T.ten} o0={T.five - 0.1} o1={T.five + 0.1} style={{ left: 0, width: W, top: 1090, textAlign: "center" }}><Tag bg="#fff" fg={INK} size={40}>a group of 10 people</Tag></Pop>
      <Pop t={t} a={T.five} o0={T.flip - 0.1} o1={T.flip + 0.1} style={{ left: 0, width: W, top: 1090, textAlign: "center" }}><Tag bg="#fff" fg={INK} size={40}>5 would play · 5 wouldn't</Tag></Pop>
      <Pop t={t} a={T.flip + 0.1} o0={T.lower - 0.2} o1={T.lower} style={{ left: 0, width: W, top: 1090, textAlign: "center" }}><Tag bg={C.green} size={40}>all 10 would play</Tag></Pop>
      <Pop t={t} a={102.0} o0={T.flip - 0.1} o1={T.flip + 0.1} style={{ left: 0, width: W, top: 1230, textAlign: "center" }}><Tag bg={C.red} size={44}>highly mixed</Tag></Pop>
      <Pop t={t} a={T.pureTag} o0={T.lower - 0.2} o1={T.lower} style={{ left: 0, width: W, top: 1230, textAlign: "center" }}><Tag bg={C.green} size={44}>completely pure</Tag></Pop>
      {t >= T.up && <Pop t={t} a={fa} o0={T.lower - 0.2} o1={T.lower} style={{ left: 60, width: 960, top: 1350 }}><Box bg={C.card} style={{ padding: "16px 10px", textAlign: "center", fontWeight: 700, fontSize: 46 }}>{formula}</Box></Pop>}
      <Pop t={t} a={T.lower} style={{ left: 60, top: 1090, width: 960 }}>
        <Box bg="#fff" style={{ padding: "18px 22px 14px" }}>
          <div style={{ textAlign: "center", fontWeight: 700, fontSize: 44 }}>LOWER score = PURER group</div>
          <div style={{ position: "relative", height: 40, borderRadius: 12, border: `4px solid ${INK}`, marginTop: 28, background: `linear-gradient(90deg, ${C.green}, ${C.yellow}, ${C.red})` }}>
            <div style={{ position: "absolute", top: -34, left: `${(1 - mk) * 96}%`, width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `26px solid ${INK}`, transform: "translateX(-16px)" }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 30, marginTop: 6 }}><span>0 · pure</span><span>0.5 · mixed</span></div>
        </Box>
      </Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: weighted gini ----- */
const SceneWeighted: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.wTitle - 0.2 || t > T.rq1 + 0.4) return null;
  const o = clamp(prog(t, T.wTitle - 0.1, T.wTitle + 0.3)) * (1 - prog(t, T.rq1 - 0.6, T.rq1 + 0.3));
  const bars = [["Is it raining?", 0.17], ["Is it too hot?", 0.44], ["Is it Monday?", 0.5]] as const;
  const from = { x: 540, y: 520 };
  const sp = eio(prog(t, T.wGroups, T.wGroups + 0.8));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 0, width: W, top: 120 }}><Rubber text="WEIGHTED GINI" t={t} a={T.wTitle} size={100} /></div>
      <Pop t={t} a={T.wGroups - 0.3} style={{ left: 0, width: W, top: 280, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>Is it raining?</Tag></Pop>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: clamp(prog(t, T.wGroups - 0.2, T.wGroups + 0.2)) }}>
        <rect x={80} y={380} width={380} height={170} rx={22} fill="#fff" stroke={INK} strokeWidth={6} strokeDasharray="14 10" />
        <rect x={540} y={380} width={460} height={170} rx={22} fill="#fff" stroke={INK} strokeWidth={6} strokeDasharray="14 10" />
        <DotGrid x={120} y={430} dots={[0, 0, 0, 0]} split={sp} from={from} o={1} />
        <DotGrid x={580} y={430} dots={[1, 1, 1, 1, 1, 0]} split={sp} from={from} o={1} cols={6} />
        <text x={270} y={365} textAnchor="middle" fontSize={34} fontWeight={700} style={FF}>4 days</text>
        <text x={770} y={365} textAnchor="middle" fontSize={34} fontWeight={700} style={FF}>6 days</text>
      </svg>
      <Pop t={t} a={T.wGroups + 0.6} style={{ left: 80, top: 570, width: 380, textAlign: "center" }}><Tag bg={C.green} size={34}>Gini = 0</Tag></Pop>
      <Pop t={t} a={T.wGroups + 0.8} style={{ left: 540, top: 570, width: 460, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={34}>Gini = 0.28</Tag></Pop>
      <Pop t={t} a={T.wGroups + 1.3} style={{ left: 80, top: 650, width: 380, textAlign: "center" }}><Tag bg="#fff" fg={INK} size={34}>weight 4/10</Tag></Pop>
      <Pop t={t} a={T.wGroups + 1.4} style={{ left: 540, top: 650, width: 460, textAlign: "center" }}><Tag bg="#fff" fg={INK} size={34}>weight 6/10</Tag></Pop>
      <Pop t={t} a={T.wFormula} style={{ left: 30, top: 750, width: 1020 }}><Box bg={C.card} style={{ padding: "18px 6px", textAlign: "center", fontWeight: 700, fontSize: 44 }}>(4/10)×0 + (6/10)×0.28 = <span style={{ color: C.green }}>0.17</span></Box></Pop>
      <Pop t={t} a={T.wFormula + 0.9} o0={T.bars - 0.1} o1={T.bars + 0.1} style={{ left: 0, width: W, top: 930, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>same for every question</Tag></Pop>
      <Pop t={t} a={T.bars} style={{ left: 40, top: 950, width: 1000 }}>
        <Box bg="#fff" style={{ padding: "16px 22px" }}>
          {bars.map(([lab, v], i) => {
            const k = eo(prog(t, T.bars + 0.1 + i * 0.3, T.bars + 0.9 + i * 0.3));
            const win = i === 0 && t > T.win;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", height: 96 }}>
                <div style={{ width: 290, fontWeight: 700, fontSize: 34 }}>{lab}</div>
                <div style={{ position: "relative", flex: 1, height: 52, background: C.card, borderRadius: 12, border: `4px solid ${INK}` }}>
                  <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${(v / 0.5) * 100 * k}%`, background: i === 0 ? C.green : "#B9C0B3", borderRadius: 8 }} />
                </div>
                <div style={{ width: 110, textAlign: "right", fontWeight: 700, fontSize: 38, color: win ? C.green : INK }}>{(v * k).toFixed(2)}</div>
              </div>
            );
          })}
        </Box>
      </Pop>
      <Pop t={t} a={T.win} style={{ left: 640, top: 1330, width: 400, textAlign: "center" }}><Tag bg={C.green} size={44}>LOWEST WINS ✔</Tag></Pop>
    </AbsoluteFill>
  );
};

/* ----- scene: repeat + finale ----- */
const SceneRepeat: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.rq1 - 0.2) return null;
  const o = clamp(prog(t, T.rq1 - 0.1, T.rq1 + 0.3));
  const chips = ["Gini 0.50", "Gini 0", "Gini 0.28", "Gini 0", "Gini 0"];
  const dsIn = eo(prog(t, T.dsCard, T.dsCard + 0.5));
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <TreeView t={t} a={TA3} chips={chips} chipAt={T.rq1 + 0.4} confetti={T.fin} />
      <Pop t={t} a={T.rq2 + 0.3} o0={T.stop - 0.2} o1={T.stop + 0.1} style={{ left: 760, top: 545, width: 300 }}><Tag bg={C.yellow} fg={INK} size={34}>smaller group</Tag></Pop>
      <Pop t={t} a={T.stop} style={{ left: 40, top: 1470, width: 1000, textAlign: "center" }}><Tag bg={C.green} size={40}>STOP: every group is pure</Tag></Pop>
      <div style={{ position: "absolute", left: 30, top: 110, opacity: dsIn, transform: `translateX(${(1 - dsIn) * -200}px)` }}>
        <Box bg={C.lime} sh={6} style={{ padding: "8px 18px", fontWeight: 700, fontSize: 32, borderRadius: 18, textAlign: "center", lineHeight: 1.1 }}>DATASET<br />10 days</Box>
      </div>
      <Pop t={t} a={T.dsCard + 1.6} style={{ left: 30, top: 1560, width: 1020, textAlign: "center" }}><Tag bg={C.yellow} fg={INK} size={40}>big dataset → small, simple decisions</Tag></Pop>
    </AbsoluteFill>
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
      <Audio src={staticFile("dt_dt2/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(END + 0.2)} layout="none"><Audio loop src={staticFile("dt_dt2/music.mp3")} volume={(f) => lvl(f)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.3)} layout="none">
          <Audio src={staticFile(`dt_dt2/sfx/${c.file}.wav`)} volume={(f) => c.vol * interpolate(f / FPS, [0.9, 1.3], [1, 0], cl)} />
        </Sequence>
      ))}
    </>
  );
};

export const DtDt2Video: React.FC = () => {
  loadFonts();
  const t = useT();
  const sh = SHAKES.reduce((a, s) => { const d = t - s; return d >= 0 && d < 0.5 ? a + Math.exp(-d * 9) * Math.sin(d * 70) : a; }, 0);
  // 3D camera: gentle orbit + push-ins per scene
  const rx = 4 * Math.sin(t * 0.55), ry = 5 * Math.sin(t * 0.37 + 1);
  const zoom = 1 + 0.05 * Math.sin(t * 0.3) + (t > T.root && t < T.leaf + 2 ? 0.04 : 0) + 0.05 * eo(prog(t, T.fin, END));
  return (
    <AbsoluteFill style={{ background: C.white, overflow: "hidden", fontFamily: FONT }}>
      <Background t={t} />
      <AbsoluteFill style={{ perspective: 1900, transform: `translate(${sh * 7}px, ${sh * -5}px)` }}>
        <AbsoluteFill style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg) scale(${zoom})`, transformOrigin: "50% 45%" }}>
          <Title t={t} /><SceneTreeA t={t} /><SceneLearn t={t} /><SceneData t={t} /><SceneBuild t={t} /><SceneChoose t={t} /><SceneGini t={t} /><SceneWeighted t={t} /><SceneRepeat t={t} />
        </AbsoluteFill>
      </AbsoluteFill>
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.white, opacity: prog(t, END - 0.5, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
void eb; void H; void lerp;
