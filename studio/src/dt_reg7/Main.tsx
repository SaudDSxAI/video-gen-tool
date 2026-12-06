import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio, Sequence, Img } from "remotion";
import plan from "../../public/dt_reg7/plan.json";
import { rng, polyfit, peval, gradientDescent, olsRidge, lasso, spline, gauss } from "./ml";

export const REG7_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const PAPER = "#F6E9D6", CARDF = "#FBF3E3", PARCH = "#E2C9A4", OLIVE = "#7A8B5B", GREEN = "#25402F", ORG = "#B0553C", GOLD = "#C2A046", SEPIA = "#8B6A4F", INK = "#3A3A37", GREY = SEPIA, PAPER2 = CARDF;
const CORM = "CormR7", EBG = "EbgR7", HAND = "CaveatR7";
const PF = CORM, MONO = EBG, SANS = EBG, MATH = EBG;
type Tok = { clip: string; w: string; t0: number; t1: number };
const TOK: Tok[] = (plan as any).tokens;
const CLIPS: { id: string; start: number; dur: number }[] = (plan as any).clips;

const nrm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const c = cl(x); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, d: number) => sm((t - a) / d);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const back = (x: number) => { const c = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2); };
const cs = (id: string) => CLIPS.find((c) => c.id === id)!.start;
const ce = (id: string) => { const c = CLIPS.find((x) => x.id === id)!; return c.start + c.dur; };
const at = (id: string, word: string, nth = 0, lead = 0.05) => {
  const w = nrm(word); let k = 0;
  for (const t of TOK) if (t.clip === id && nrm(t.w) === w) { if (k === nth) return Math.max(cs(id), t.t0 - lead); k++; }
  throw new Error("word not found " + id + " " + word + " " + nth);
};

const SFX: Record<string, [string, number, number]> = {
  appear: ["appear.mp3", 0.16, 0.001],
  click: ["click.mp3", 0.61, 0.029],
  compass: ["compass.mp3", 0.56, 0],
  confirm: ["confirm.mp3", 0.32, 0.0],
  draw: ["draw.mp3", 0.6, 0.0],
  draw03: ["draw03.mp3", 0.6, 0.0],
  draw04: ["draw04.mp3", 0.6, 0.0],
  draw05: ["draw05.mp3", 0.6, 0.0],
  draw06: ["draw06.mp3", 0.6, 0.0],
  draw07: ["draw07.mp3", 0.6, 0.0],
  draw09: ["draw09.mp3", 0.6, 0.0],
  draw10: ["draw10.mp3", 0.6, 0.0],
  draw11: ["draw11.mp3", 0.6, 0.0],
  impact: ["impact.mp3", 0.47, 0.003],
  pop: ["pop.mp3", 0.97, 0.063],
  shimmer: ["shimmer.mp3", 0.69, 0.0],
  snap: ["snap.mp3", 1.0, 0.092],
  stamp: ["stamp.mp3", 0.27, 0.104],
  step: ["step.mp3", 0.9, 0.03],
  swish: ["swish.mp3", 0.09, 0.0],
  tick: ["tick.mp3", 0.08, 0.054],
};
const CUES: { t: number; k: string; d?: number }[] = [];
const cue = (t: number, k: string, d?: number) => { CUES.push({ t, k: k === "draw" && d ? "draw" + String(Math.round(d * 10)).padStart(2, "0") : k }); };

const GX = (x: number) => 170 + 130 * x, GY = (y: number) => 1090 - 50 * y;
const Draw: React.FC<{ d: string; p: number; color: string; w?: number; dash?: string; op?: number }> = ({ d, p, color, w = 6, dash, op = 1 }) =>
  p <= 0.001 ? null : dash ? <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} opacity={cl(p * 3) * op} />
  : <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={op} />;
const seg = (x0: number, y0: number, x1: number, y1: number, fx = GX, fy = GY) => `M${fx(x0)},${fy(y0)} L${fx(x1)},${fy(y1)}`;
const curve = (f: (x: number) => number, x0: number, x1: number, n = 80, fx = GX, fy = GY) => {
  let d = ""; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); d += (i ? "L" : "M") + fx(x).toFixed(1) + "," + fy(f(x)).toFixed(1); } return d;
};
const Txt: React.FC<{ x: number; y: number; size?: number; font?: string; color?: string; anchor?: "start" | "middle" | "end"; op?: number; w?: number; italic?: boolean; rot?: number; ls?: number; children: React.ReactNode }> =
  ({ x, y, size = 30, font = EBG, color = INK, anchor = "middle", op = 1, w = 500, italic, rot = 0, ls, children }) =>
  op <= 0.01 ? null : <text x={x} y={y} fontSize={size} fontFamily={font} fill={color} textAnchor={anchor} opacity={op} fontWeight={w} fontStyle={italic ? "italic" : "normal"} letterSpacing={ls} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>;
const Note: React.FC<{ t: number; a: number; x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; rot?: number; children: React.ReactNode }> =
  ({ t, a, x, y, size = 40, color = SEPIA, anchor = "middle", rot = -3, children }) => {
    const p = win(t, a, 0.45); return <Txt x={x} y={y + (1 - p) * 10} size={size} font={HAND} color={color} anchor={anchor} op={p} w={700} rot={rot}>{children}</Txt>; };
const Dot: React.FC<{ x: number; y: number; r?: number; p: number; fill?: string; stroke?: string; sw?: number }> = ({ x, y, r = 12, p, fill = GREEN, stroke = "none", sw = 4 }) =>
  p <= 0 ? null : <circle cx={x} cy={y} r={r * back(p)} fill={fill} stroke={stroke} strokeWidth={sw} />;
const Card: React.FC<{ t: number; a: number; y?: number; w?: number; h?: number; children: React.ReactNode }> = ({ t, a, y = 1115, w = 860, h = 88, children }) => {
  const p = back((t - a) / 0.4); if (p <= 0) return null;
  return (<g transform={`translate(540,${y}) scale(${p})`} opacity={cl(p * 2)}>
    <rect x={-w / 2 + 5} y={-h / 2 + 6} width={w} height={h} fill={INK} opacity={0.12} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={CARDF} stroke={INK} strokeWidth={2.5} />
    <rect x={-w / 2 + 7} y={-h / 2 + 7} width={w - 14} height={h - 14} fill="none" stroke={SEPIA} strokeWidth={1} opacity={0.7} />
    {children}</g>); };
const Stamp: React.FC<{ t: number; a: number; x: number; y: number; lines: string[] }> = ({ t, a, x, y, lines }) => {
  const p = back((t - a) / 0.35); if (p <= 0) return null; const w = Math.max(...lines.map((l) => l.length)) * 21 + 50, h = lines.length * 42 + 30;
  return (<g transform={`translate(${x},${y}) rotate(-6) scale(${p})`} opacity={cl(p * 2)}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={ORG} strokeWidth={4.5} />
    <rect x={-w / 2 + 7} y={-h / 2 + 7} width={w - 14} height={h - 14} fill="none" stroke={ORG} strokeWidth={1.4} />
    {lines.map((l, i) => <text key={i} x={0} y={-h / 2 + 52 + i * 42} fontSize={32} fontFamily={EBG} fontWeight={500} fill={ORG} textAnchor="middle" letterSpacing={3}>{l}</text>)}
  </g>); };

const Axes: React.FC<{ t: number; a: number; xl?: string; yl?: string; xlA?: number; ylA?: number; fx?: (x: number) => number; fy?: (y: number) => number; xt?: number[]; yt?: number[]; ytxt?: (v: number) => string; fast?: boolean; xmax?: number }> =
  ({ t, a, xl, yl, xlA, ylA, fx = GX, fy = GY, xt = [1, 2, 3, 4, 5, 6], yt = [2, 4, 6, 8, 10, 12], ytxt = (v) => String(v), fast, xmax = 6.3 }) => {
  const p = fast ? 1 : win(t, a, 0.8); const x0 = fx(0), y0 = fy(0), x1 = fx(xmax), y1 = fy(yt[yt.length - 1]) - 26;
  return (<g>
    <line x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={y0} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    <line x1={x0} y1={y0} x2={x0} y2={lerp(y0, y1, p)} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    {p > 0.95 && <><path d={`M${x1 - 18},${y0 - 10} L${x1},${y0} L${x1 - 18},${y0 + 10}`} fill="none" stroke={INK} strokeWidth={3.5} />
      <path d={`M${x0 - 10},${y1 + 18} L${x0},${y1} L${x0 + 10},${y1 + 18}`} fill="none" stroke={INK} strokeWidth={3.5} /></>}
    {xt.map((v) => { const o = win(t, a + 0.5 + v * 0.07, 0.3); return o <= 0 ? null : <g key={"x" + v} opacity={fast ? 1 : o}><line x1={fx(v)} y1={y0} x2={fx(v)} y2={y0 + 12} stroke={INK} strokeWidth={2.5} /><text x={fx(v)} y={y0 + 40} fontSize={28} fontFamily={EBG} fill={INK} textAnchor="middle">{v}</text></g>; })}
    {yt.map((v) => { const o = win(t, a + 0.5 + v * 0.005, 0.3); return o <= 0 ? null : <g key={"y" + v} opacity={fast ? 1 : o}><line x1={x0 - 12} y1={fy(v)} x2={x0} y2={fy(v)} stroke={INK} strokeWidth={2.5} /><text x={x0 - 20} y={fy(v) + 9} fontSize={28} fontFamily={EBG} fill={INK} textAnchor="end">{ytxt(v)}</text></g>; })}
    {xl && <Txt x={x1 - 6} y={y0 + 66} size={38} font={EBG} italic anchor="end" op={fast ? 1 : win(t, xlA ?? a, 0.4)}>{xl}</Txt>}
    {yl && <Txt x={x0 + 20} y={y1 - 14} size={38} font={EBG} italic anchor="start" op={fast ? 1 : win(t, ylA ?? a, 0.4)}>{yl}</Txt>}
  </g>); };

const Grid: React.FC = () => (<g opacity={0.09} stroke={SEPIA} strokeWidth={1}>
  {Array.from({ length: 17 }, (_, i) => <line key={"v" + i} x1={90 + i * 56.2} y1={90} x2={90 + i * 56.2} y2={1830} />)}
  {Array.from({ length: 32 }, (_, i) => <line key={"h" + i} x1={90} y1={90 + i * 56.2} x2={990} y2={90 + i * 56.2} />)}</g>);
const Frame: React.FC = () => (<g fill="none" stroke={INK}><rect x={40} y={40} width={1000} height={1840} strokeWidth={2.6} opacity={0.85} /><rect x={53} y={53} width={974} height={1814} strokeWidth={1} opacity={0.6} />
  {[[40, 40], [1040, 40], [40, 1880], [1040, 1880]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={ORG} stroke="none" />)}</g>);

const Head: React.FC<{ id: string; t: number; fig: string; title: string }> = ({ id, t, fig, title }) => {
  const a = cs(id) + 0.05; const fs = Math.min(66, 700 / (title.length * 0.42)); const p = win(t, a + 0.15, 0.5);
  return (<g>
    <Txt x={72} y={126} size={24} ls={5} color={SEPIA} anchor="start" op={win(t, a, 0.4)} w={500}>{fig}</Txt>
    <Txt x={72} y={205 + (1 - p) * 12} size={fs} font={CORM} italic w={600} color={GREEN} anchor="start" op={p}>{title}</Txt>
    <line x1={72} y1={240} x2={72 + 680 * p} y2={240} stroke={INK} strokeWidth={2} />
    <circle cx={72 + 680 * p} cy={240} r={4.5} fill={ORG} opacity={p} /></g>); };
const FigCap: React.FC<{ id: string; t: number; children: React.ReactNode }> = ({ id, t, children }) =>
  null;
const Scene: React.FC<{ id: string; t: number; last?: boolean; end?: string; children: React.ReactNode }> = ({ id, t, last, end, children }) => {
  const a = win(t, cs(id) - 0.2, 0.3), o = last ? 1 : 1 - win(t, ce(end ?? id) + 0.05, 0.3), v = Math.min(a, o);
  return v <= 0 ? null : <g opacity={v}>{children}</g>; };

type Chunk = { start: number; end: number; text: string };
const CHUNKS: Chunk[] = (() => {
  const out: (Chunk & { lastEnd: number })[] = [];
  for (const c of CLIPS) {
    let cur: Tok[] = [];
    const flush = () => { if (cur.length) { out.push({ start: cur[0].t0, end: 0, text: cur.map((w) => w.w).join(" ").replace(/[.,:;]$/, ""), lastEnd: Math.max(cur[cur.length - 1].t1, cur[cur.length - 1].t0 + 0.35) }); cur = []; } };
    for (const w of TOK.filter((x) => x.clip === c.id)) {
      const next = [...cur, w].map((x) => x.w).join(" ");
      if (cur.length && (cur.length >= 5 || next.length > 26)) flush();
      cur.push(w); if (/[.?!]$/.test(w.w)) flush();
    }
    flush();
  }
  for (let i = 0; i < out.length; i++) { const nx = out[i + 1]; out[i].end = nx && nx.start - out[i].lastEnd < 0.45 ? nx.start : out[i].lastEnd + 0.15; }
  return out;
})();
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((x) => t >= x.start && t < x.end); if (!c) return null;
  const w = Math.min(940, c.text.length * 26 + 90);
  return (<g><rect x={540 - w / 2 + 4} y={1235 - 52} width={w} height={90} fill={INK} opacity={0.14} />
    <rect x={540 - w / 2} y={1235 - 56} width={w} height={90} fill={CARDF} stroke={INK} strokeWidth={2.2} />
    <rect x={540 - w / 2 + 6} y={1235 - 50} width={w - 12} height={78} fill="none" stroke={SEPIA} strokeWidth={0.9} opacity={0.7} />
    <text x={540} y={1235 + 10} fontSize={48} fontWeight={500} fontFamily={EBG} fill={INK} textAnchor="middle">{c.text}</text></g>); };


// ================= DtReg7: the equation of a line -> linear regression =================
// Graph A (the line y = 2x + 1)
const AX = (x: number) => 170 + 190 * x, AY = (y: number) => 980 - 80 * y;
// Graph B (house prices)
const BX = (x: number) => 170 + 190 * x, BY = (y: number) => 980 - 150 * y;
const DX = [0.7, 1.3, 1.9, 2.5, 3.1, 3.7], DY = [0.9, 1.9, 1.8, 3.0, 2.9, 4.0];
const M0 = 0.2, B0 = 3.0;
const GDP = gradientDescent(DX, DY, M0, B0, 0.02, 1000);
const FIN = GDP[1000];
const mseOf = (m: number, b: number) => DX.reduce((s, x, i) => s + Math.pow(DY[i] - (m * x + b), 2), 0) / DX.length;
const LB = (x0: number, x1: number, m: number, b: number) => seg(x0, m * x0 + b, x1, m * x1 + b, BX, BY);
const NEWX = 4.15;

const T = {
  // c1
  eq1: at("c1", "equation"), y1: at("c1", "y", 0), eqs1: at("c1", "equals"), m1: at("c1", "m"), x1: at("c1", "x"), pl1: at("c1", "plus"), b1: at("c1", "b"),
  // c2
  x2: at("c2", "x"), in2: at("c2", "input"), y2: at("c2", "y", 0), out2: at("c2", "output"), m2: at("c2", "m"), sl2: at("c2", "slope"), b2: at("c2", "b"), cr2: at("c2", "crosses"),
  // c3
  give3: at("c3", "give"), two3: at("c3", "two", 0), one3: at("c3", "one", 0), bec3: at("c3", "becomes"), y3: at("c3", "y", 0), eqs3: at("c3", "equals"), two3b: at("c3", "two", 1), x3: at("c3", "x"), pl3: at("c3", "plus"), one3b: at("c3", "one", 1),
  // c4
  one4: at("c4", "one"), three4: at("c4", "three", 0), two4: at("c4", "two"), five4: at("c4", "five"), three4b: at("c4", "three", 1), seven4: at("c4", "seven"),
  // c5
  conn5: at("c5", "connect"), get5: at("c5", "get"), str5: at("c5", "straight"),
  // c6
  house6: at("c6", "house", 0), another6: at("c6", "another"), size6: at("c6", "size"), price6: at("c6", "price"), dot6: at("c6", "dot"),
  // c7
  inc7: at("c7", "increases", 0), inc7b: at("c7", "increases", 1), sim7: at("c7", "similar"), perf7: at("c7", "perfectly"),
  // c8
  find8: at("c8", "find"), pred8: at("c8", "predict"), price8: at("c8", "price"), new8: at("c8", "new"), lin8: at("c8", "linear"),
  // c9
  same9: at("c9", "same"), y9: at("c9", "y", 0), eqs9: at("c9", "equals"), m9: at("c9", "m", 0), x9: at("c9", "x"), pl9: at("c9", "plus"), b9: at("c9", "b", 0), choose9: at("c9", "choosing"), learn9: at("c9", "learn"),
  // c10
  init10: at("c10", "initial"), draw10: at("c10", "draw"), preds10: at("c10", "predicts"), comp10: at("c10", "compare"), predd10: at("c10", "predicted"), act10: at("c10", "actual"), diff10: at("c10", "difference"), perr10: at("c10", "prediction"),
  // c11
  sq11: at("c11", "square"), avg11: at("c11", "average"), mean11: at("c11", "Mean"), sqd11: at("c11", "Squared"), err11: at("c11", "error"), fits11: at("c11", "fits"),
  // c12
  grad12: at("c12", "gradient"), gradu12: at("c12", "gradually"), reduce12: at("c12", "reduce"), every12: at("c12", "Every"), pred12: at("c12", "predictions"), calc12: at("c12", "calculate"), rep12: at("c12", "repeat"),
  // c13
  once13: at("c13", "Once"), best13: at("c13", "bestfitting"), model13: at("c13", "model"), train13: at("c13", "trained"),
  // c14
  new14: at("c14", "new"), size14: at("c14", "size"), using14: at("c14", "using"), learned14: at("c14", "learned"), predicts14: at("c14", "predicts"),
  // c15
  lin15: at("c15", "linear"), eq15: at("c15", "equation"), predv15: at("c15", "predictive"), mod15: at("c15", "model"),
};
const GD_A = T.gradu12, GD_B = T.rep12 + 1.2;
const mbAt = (t: number) => {
  if (t < GD_A) return { m: M0, b: B0, gdp: 0, idx: 0 };
  const gdp = win(t, GD_A, GD_B - GD_A), idx = Math.round(1000 * (1 - Math.pow(1 - gdp, 2.4)));
  return { m: GDP[idx].m, b: GDP[idx].b, gdp, idx };
};

// ---------------- the live compass (small, top right, appears when the first line is drawn) ----------------
const Compass: React.FC<{ t: number }> = ({ t }) => {
  const a0 = T.conn5;
  const ap = back((t - a0) / 0.7);
  if (ap <= 0.001) return null;
  const sc = 0.74 * ap, x = 902, y = 205;
  const swings = [T.conn5 + 1.0, T.init10, T.grad12];
  let idle = 0; for (const e of swings) if (t >= e) idle += 30 * Math.exp(-(t - e) * 1.5) * Math.sin((t - e) * 8.2);
  idle += 2.2 * Math.sin(t * 2.3) + 1.2 * Math.sin(t * 5.7);
  const { m: mc } = mbAt(t);
  const mixA = win(t, T.conn5 + 1.1, 0.8) * (1 - win(t, cs("c6") - 0.1, 0.6));
  const mixC = win(t, T.draw10 + 0.9, 0.8);
  const bearA = 90 - Math.atan((2 * 80) / 190) * 180 / Math.PI, bearC = 90 - Math.atan((mc * 150) / 190) * 180 / Math.PI;
  const ang = idle * (1 - mixA - mixC) + (bearA + 1.4 * Math.sin(t * 4.1)) * mixA + (bearC + 1.4 * Math.sin(t * 4.1)) * mixC;
  const show = win(t, T.conn5 + 1.1, 0.4) * (mixA + mixC > 0.5 ? 1 : 0);
  const mShow = mixC > mixA ? mc : 2;
  const q = (t * 0.9) % 1, oa = t * 1.1, R = 128;
  return (<g transform={`translate(${x},${y}) scale(${sc})`}>
    <circle cx={5} cy={7} r={R + 8} fill={INK} opacity={0.16} />
    <circle r={R + 6} fill={PARCH} stroke={SEPIA} strokeWidth={2.4} />
    <circle r={R} fill={PAPER} stroke={INK} strokeWidth={2.4} />
    <g transform={`rotate(${-t * 4})`}>
      {Array.from({ length: 90 }, (_, i) => { const a = (i * 4) * Math.PI / 180, mj = i % 5 === 0; const r1 = R - (mj ? 14 : 7);
        return <line key={i} x1={Math.sin(a) * R} y1={-Math.cos(a) * R} x2={Math.sin(a) * r1} y2={-Math.cos(a) * r1} stroke={mj ? ORG : INK} strokeWidth={mj ? 1.9 : 0.8} />; })}
      {Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return <text key={i} x={Math.sin(a) * (R - 24)} y={-Math.cos(a) * (R - 24) + 4} fontSize={10} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="middle">{i * 30}</text>; })}
    </g>
    <circle r={R - 34} fill="none" stroke={SEPIA} strokeWidth={0.9} strokeDasharray="2 4" />
    <circle r={R - 40} fill="none" stroke={INK} strokeWidth={1.3} />
    <path d={`M0,0 L0,${-(R - 40)} A${R - 40},${R - 40} 0 0 1 ${Math.sin(0.55) * (R - 40)},${-Math.cos(0.55) * (R - 40)} Z`} fill={GOLD} opacity={0.2} transform={`rotate(${t * 55})`} />
    <g transform={`rotate(${t * 8})`}>
      <path d="M0 -84L8 -8L84 0L8 8L0 84L-8 8L-84 0L-8 -8Z" transform="rotate(45)" fill={PARCH} stroke={SEPIA} strokeWidth={0.9} strokeLinejoin="round" />
      <path d="M0 -88L9 -9L88 0L9 9L0 88L-9 9L-88 0L-9 -9Z" fill={PAPER} stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <path d="M0 -88L9 -9L0 0Z" fill={ORG} /><path d="M0 -88L-9 -9L0 0Z" fill={ORG} fillOpacity={0.5} />
      <path d="M88 0L9 9L0 0Z" fill={OLIVE} fillOpacity={0.6} /><path d="M0 88L9 9L0 0Z" fill={GREEN} fillOpacity={0.6} /><path d="M-88 0L-9 9L0 0Z" fill={OLIVE} fillOpacity={0.6} />
    </g>
    <g fontFamily={EBG} fontWeight={700} textAnchor="middle" fontSize={18} fill={INK}>
      <text y={-62} fill={ORG}>N</text><text x={64} y={6}>E</text><text y={72}>S</text><text x={-64} y={6}>W</text></g>
    <circle cx={Math.sin(oa) * (R - 34)} cy={-Math.cos(oa) * (R - 34)} r={4.5} fill={GOLD} stroke={INK} strokeWidth={1.1} />
    <g transform={`rotate(${ang})`}><path d="M0 -76L7 0L-7 0Z" fill={ORG} stroke={INK} strokeWidth={1.2} /><path d="M0 76L7 0L-7 0Z" fill={PAPER} stroke={INK} strokeWidth={1.2} /></g>
    <circle r={12} fill={GOLD} stroke={INK} strokeWidth={1.6} />
    <circle r={12 + q * 18} fill="none" stroke={GOLD} strokeWidth={1.6} opacity={(1 - q) * 0.7} />
    <circle r={4} fill={INK} />
    {show > 0.01 && <text y={R + 46} fontSize={34} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle" opacity={show}>m = {mShow.toFixed(1)}</text>}
  </g>); };

// ---------------- small drawing pieces ----------------
const hp = (s: number) => ({
  body: `M${-50 * s},0 L${-50 * s},${-70 * s} L${50 * s},${-70 * s} L${50 * s},0 Z`, roof: `M${-64 * s},${-70 * s} L0,${-124 * s} L${64 * s},${-70 * s}`,
  door: `M${-12 * s},0 L${-12 * s},${-36 * s} L${12 * s},${-36 * s} L${12 * s},0`, win: `M${24 * s},${-54 * s} h${20 * s} v${20 * s} h${-20 * s} Z`, chim: `M${30 * s},${-104 * s} v${-22 * s} h${16 * s} v${40 * s}`,
});
const House: React.FC<{ x: number; y: number; s: number; t: number; a: number; dur?: number; tag?: string; tagA?: number }> = ({ x, y, s, t, a, dur = 1.1, tag, tagA = 0 }) => {
  const d = hp(s), p = (u: number, v: number) => cl((win(t, a, dur) - u) / (v - u));
  return (<g transform={`translate(${x},${y})`}>
    <Draw d={d.body} p={p(0, 0.35)} color={INK} w={3.5} /><Draw d={d.roof} p={p(0.3, 0.62)} color={ORG} w={3.5} /><Draw d={d.door} p={p(0.58, 0.78)} color={INK} w={3} />
    <Draw d={d.win} p={p(0.72, 0.9)} color={INK} w={3} /><Draw d={d.chim} p={p(0.86, 1)} color={INK} w={3} />
    {tag && <Txt x={0} y={64 * Math.max(0.6, s)} size={40} font={CORM} italic w={600} color={GREEN} op={win(t, tagA, 0.4)}>{tag}</Txt>}</g>); };

const AxesB: React.FC<{ t: number; a: number; xlA: number; ylA: number }> = ({ t, a, xlA, ylA }) => {
  const p = win(t, a, 0.9), x0 = BX(0), y0 = BY(0), x1 = BX(4.6), y1 = BY(4.5);
  return (<g>
    <line x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={y0} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    <line x1={x0} y1={y0} x2={x0} y2={lerp(y0, y1, p)} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
    {p > 0.95 && <><path d={`M${x1 - 18},${y0 - 10} L${x1},${y0} L${x1 - 18},${y0 + 10}`} fill="none" stroke={INK} strokeWidth={3.5} />
      <path d={`M${x0 - 10},${y1 + 18} L${x0},${y1} L${x0 + 10},${y1 + 18}`} fill="none" stroke={INK} strokeWidth={3.5} /></>}
    <Txt x={x1 - 6} y={y0 + 56} size={38} font={EBG} italic anchor="end" op={win(t, xlA, 0.4)}>house size</Txt>
    <Txt x={x0 + 20} y={y1 - 14} size={38} font={EBG} italic anchor="start" op={win(t, ylA, 0.4)}>house price</Txt>
  </g>); };

// ---------------- the one big scene ----------------
const Lin: React.FC<{ t: number }> = ({ t }) => {
  const pc = (a: number) => win(t, a, 0.2);
  const c6s = cs("c6");
  const opA = 1 - win(t, c6s - 0.05, 0.5);
  const opB = win(t, T.another6, 0.1);
  const { m, b, gdp, idx } = mbAt(t);
  const mse = mseOf(m, b);
  const pred = DX.map((x) => m * x + b);
  const pr0 = DX.map((x) => M0 * x + B0), er0 = DY.map((y, i) => y - pr0[i]);

  // --- graph A: y = 2x + 1
  const axA = win(t, cs("c3") + 0.15, 0.9);
  const lineA = win(t, T.conn5, 1.1);
  const noteList = [
    { a: T.x2, y: 420, k: "x", v: "input", c: INK }, { a: T.y2, y: 490, k: "y", v: "output", c: INK },
    { a: T.m2, y: 560, k: "m", v: "slope of the line", c: ORG }, { a: T.b2, y: 630, k: "b", v: "where the line crosses the Y axis", c: GREEN },
  ];
  const listOp = 1 - win(t, cs("c3") + 0.05, 0.4);
  const ptsA: number[][] = [[1, 3, T.one4, T.three4], [2, 5, T.two4, T.five4], [3, 7, T.three4b, T.seven4]];

  // --- graph B
  const dotT = DX.map((_, i) => T.dot6 + i * 0.2);
  const ghostOp = win(t, T.sim7, 0.4) * (1 - win(t, T.pred8 + 0.2, 0.4)) * 0.6;
  const gapOp = win(t, T.perf7, 0.4) * (1 - win(t, T.find8, 0.4));
  const arrowP = win(t, T.inc7, 1.0), arrowOp = 1 - win(t, T.sim7 - 0.1, 0.4);
  const qOp = win(t, T.price8, 0.3) * (1 - win(t, T.same9 - 0.2, 0.3));
  const newHouse = win(t, T.new8, 0.1) * (1 - win(t, T.same9 - 0.2, 0.3));
  const sq = win(t, T.sq11, 0.6) * (1 - win(t, T.grad12 - 0.2, 0.4));
  const showSeg = t >= T.diff10 && t < T.new14 - 0.3;
  const segOp = win(t, T.diff10, 0.4) * (1 - win(t, T.new14 - 0.3, 0.3));
  const lineOn = t >= T.draw10;
  const hudA = win(t, T.gradu12 - 0.2, 0.4) * (1 - win(t, T.new14 - 0.2, 0.4));
  const fnl = win(t, T.once13 + 0.4, 0.3);
  const lossPts = (() => { const n = Math.min(idx, 1000); let d = ""; for (let i = 0; i <= n; i += 10) { const x = 730 + (i / 1000) * 230, y = 738 - ((GDP[i].loss - 0.05) / 1.7) * 80; d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); } return d; })();
  const px = BX(NEWX), py = BY(FIN.m * NEWX + FIN.b);
  const ring = (a: number) => { const p = (t - a) / 0.9; return p > 0 && p < 1 ? { r: 18 + p * 30, o: (1 - p) * 0.8 } : null; };

  // --- equation card states
  const cOp = (a: number, bb: number) => win(t, a, 0.3) * (1 - win(t, bb, 0.3));
  const e1 = cOp(T.y1 - 0.2, T.bec3 - 0.1), e2 = cOp(T.bec3 - 0.1, c6s - 0.1), e3 = cOp(T.find8 - 0.1, T.same9 - 0.1), e4 = cOp(T.same9 - 0.1, T.init10 - 0.1);
  const e5 = cOp(T.init10 - 0.1, T.mean11 - 0.1), e6 = cOp(T.mean11 - 0.1, T.gradu12 - 0.1), e7 = cOp(T.gradu12 - 0.1, cs("c15") - 0.1), e8 = win(t, cs("c15") - 0.1, 0.3);
  const cardOn = t >= T.y1 - 0.2;
  const pulse = (a: number, d = 1.3) => { const g = win(t, a, 0.25) * (1 - win(t, a + d, 0.4)); return g > 0.02 ? <rect key={"pl" + a} x={-430} y={-44} width={860} height={88} fill="none" stroke={GOLD} strokeWidth={6} opacity={g} /> : null; };

  return (
    <g>
      {/* ---------- PLATE I ---------- */}
      <g opacity={opA}>
        {noteList.map((n) => { const p = win(t, n.a, 0.35); return p <= 0.01 ? null : (
          <g key={n.k} opacity={p * listOp}>
            <text x={160} y={n.y} fontSize={62} fontFamily={HAND} fontWeight={700} fill={n.c}>{n.k}</text>
            <text x={215} y={n.y} fontSize={50} fontFamily={HAND} fontWeight={700} fill={SEPIA}>=</text>
            <text x={262} y={n.y} fontSize={n.k === "b" ? 40 : 50} fontFamily={HAND} fontWeight={700} fill={n.c === INK ? GREEN : n.c}>{n.v}</text>
          </g>); })}
        {axA > 0.001 && <g>
          <line x1={AX(0)} y1={AY(0)} x2={lerp(AX(0), AX(4.3), axA)} y2={AY(0)} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          <line x1={AX(0)} y1={AY(0)} x2={AX(0)} y2={lerp(AY(0), AY(8.6), axA)} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
          {axA > 0.95 && <><path d={`M${AX(4.3) - 18},${AY(0) - 10} L${AX(4.3)},${AY(0)} L${AX(4.3) - 18},${AY(0) + 10}`} fill="none" stroke={INK} strokeWidth={3.5} />
            <path d={`M${AX(0) - 10},${AY(8.6) + 18} L${AX(0)},${AY(8.6)} L${AX(0) + 10},${AY(8.6) + 18}`} fill="none" stroke={INK} strokeWidth={3.5} /></>}
          {[1, 2, 3, 4].map((v) => <g key={"x" + v} opacity={win(t, cs("c3") + 0.5 + v * 0.1, 0.3)}><line x1={AX(v)} y1={AY(0)} x2={AX(v)} y2={AY(0) + 12} stroke={INK} strokeWidth={2.5} /><text x={AX(v)} y={AY(0) + 40} fontSize={28} fontFamily={EBG} fill={INK} textAnchor="middle">{v}</text></g>)}
          {[2, 4, 6, 8].map((v) => <g key={"y" + v} opacity={win(t, cs("c3") + 0.5 + v * 0.05, 0.3)}><line x1={AX(0) - 12} y1={AY(v)} x2={AX(0)} y2={AY(v)} stroke={INK} strokeWidth={2.5} /><text x={AX(0) - 20} y={AY(v) + 9} fontSize={28} fontFamily={EBG} fill={INK} textAnchor="end">{v}</text></g>)}
          <Txt x={AX(4.3) - 6} y={AY(0) + 66} size={38} italic anchor="end" op={win(t, cs("c3") + 0.7, 0.4)}>x</Txt>
          <Txt x={AX(0) + 20} y={AY(8.6) - 12} size={38} italic anchor="start" op={win(t, cs("c3") + 0.7, 0.4)}>y</Txt>
        </g>}
        <Note t={t} a={T.two3} x={190} y={380} anchor="start" size={50} color={ORG} rot={-2}>m = 2</Note>
        <Note t={t} a={T.one3} x={190} y={440} anchor="start" size={50} color={GREEN} rot={-2}>b = 1</Note>
        {ptsA.map(([x, y, ta, tb], i) => (<g key={"pa" + i}>
          <Draw d={seg(x, 0, x, y, AX, AY)} p={win(t, ta, 0.4)} color={SEPIA} w={3} dash="10 8" />
          <Dot x={AX(x)} y={AY(y)} p={(t - tb) / 0.3} r={13} fill={GREEN} stroke={INK} sw={2} />
          <Txt x={AX(x) - 22} y={AY(y) - 22} size={32} anchor="end" italic color={SEPIA} op={win(t, tb + 0.15, 0.3)}>({x}, {y})</Txt>
          <Note t={t} a={tb} x={190} y={540 + i * 62} anchor="start" size={48} color={INK} rot={-2}>{x} → {y}</Note></g>))}
        {lineA > 0 && <Draw d={seg(0, 1, 3.6, 8.2, AX, AY)} p={lineA} color={ORG} w={6} />}
        <g opacity={win(t, T.get5, 0.1)}>
          <Dot x={AX(0)} y={AY(1)} p={(t - T.get5) / 0.3} r={13} fill={OLIVE} stroke={INK} sw={2.5} />
          <Note t={t} a={T.get5 + 0.1} x={AX(0) + 30} y={AY(1) + 52} anchor="start" size={44} color={GREEN} rot={-2}>b = 1</Note>
          <Draw d={seg(1, 3, 2, 3, AX, AY)} p={win(t, T.str5, 0.3)} color={INK} w={4} /><Draw d={seg(2, 3, 2, 5, AX, AY)} p={win(t, T.str5 + 0.25, 0.3)} color={GREEN} w={4} />
          <Txt x={AX(2) + 24} y={AY(4) + 10} size={32} italic color={GREEN} anchor="start" op={win(t, T.str5 + 0.45, 0.3)}>+2</Txt>
        </g>
      </g>

      {/* ---------- PLATE II: houses ---------- */}
      <g opacity={1 - win(t, T.another6 - 0.1, 0.4)}><House x={540} y={680} s={1.4} t={t} a={T.house6 - 0.1} tag="$$" tagA={T.house6 + 0.9} /></g>
      <g opacity={opB}>
        <AxesB t={t} a={T.another6} xlA={T.size6} ylA={T.price6} />
        {DX.map((x, i) => <Dot key={"d" + i} x={BX(x)} y={BY(DY[i])} p={(t - dotT[i]) / 0.3} r={13} fill={GREEN} stroke={INK} sw={2} />)}
        <Note t={t} a={T.dot6 + 1.3} x={BX(3.3)} y={BY(0.35)} size={42} color={SEPIA} rot={-2}>1 dot = 1 house</Note>
        <g opacity={arrowOp}>
          <Draw d={seg(1.2, 0.3, 4.2, 3.1, BX, BY)} p={arrowP} color={GOLD} w={5} dash="14 9" />
          {arrowP > 0.9 && <path d={`M${BX(4.2) - 26},${BY(3.1) + 4} L${BX(4.2)},${BY(3.1)} L${BX(4.2) - 6},${BY(3.1) + 28}`} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" />}
        </g>
        <g opacity={arrowOp}>
          <Note t={t} a={T.inc7} x={190} y={430} anchor="start" size={46} color={SEPIA} rot={-2}>size goes up</Note>
          <Note t={t} a={T.inc7b} x={190} y={495} anchor="start" size={46} color={ORG} rot={-2}>price goes up too</Note>
        </g>
        <g opacity={ghostOp}><path d={LB(0, 4.3, 1.0, 0.3)} stroke={SEPIA} strokeWidth={4} strokeDasharray="12 9" fill="none" /></g>
        <g opacity={gapOp}>{DX.map((x, i) => { const yy = x * 1.0 + 0.3; return <path key={"g" + i} d={seg(x, DY[i], x, yy, BX, BY)} stroke={GOLD} strokeWidth={5} strokeDasharray="6 5" />; })}</g>
        <g opacity={1 - win(t, T.find8, 0.4)}><Note t={t} a={T.perf7} x={540} y={1056} size={44} color={GOLD} rot={-2}>not a perfect line</Note></g>
        <g opacity={newHouse}>
          <Draw d={seg(NEWX, 0.3, NEWX, 4.2, BX, BY)} p={win(t, T.pred8, 0.6)} color={SEPIA} w={3} dash="10 8" />
          <g transform={`translate(${BX(NEWX)},${BY(0) - 8})`}><House x={0} y={0} s={0.34} t={t} a={T.new8} dur={0.5} /></g>
          <Txt x={BX(NEWX) - 70} y={BY(0) + 30} size={30} font={HAND} w={700} color={GREEN} op={win(t, T.new8 + 0.3, 0.3)} rot={-2}>new house</Txt>
        </g>
        <g opacity={qOp}><text x={BX(NEWX) + 8} y={BY(4.3)} fontSize={74} fontFamily={HAND} fontWeight={700} fill={ORG} textAnchor="middle">?</text></g>
        <g opacity={1 - win(t, T.same9 - 0.1, 0.3)}><Stamp t={t} a={T.lin8} x={380} y={560} lines={["LINEAR", "REGRESSION"]} /></g>
        <g opacity={1 - win(t, T.init10 - 0.1, 0.3)}>
          <Note t={t} a={T.choose9} x={170} y={420} anchor="start" size={44} color={SEPIA} rot={-2}>✗ we pick m and b ourselves</Note>
          <Note t={t} a={T.learn9} x={170} y={490} anchor="start" size={44} color={GREEN} rot={-2}>✓ the model learns m and b</Note>
        </g>
        {/* ---------- PLATE III-V: the fit ---------- */}
        {lineOn && <Draw d={LB(0, 4.4, m, b)} p={t < T.draw10 + 0.95 ? win(t, T.draw10, 0.9) : 1} color={ORG} w={6} />}
        {lineOn && t >= T.preds10 && DX.map((x, i) => { const p = (t - (T.preds10 + i * 0.16)) / 0.25; return p <= 0 ? null :
          <circle key={"h" + i} cx={BX(x)} cy={BY(pred[i])} r={11 * back(p)} fill={CARDF} stroke={ORG} strokeWidth={3.5} opacity={1 - win(t, T.new14 - 0.3, 0.3)} />; })}
        <g opacity={1 - win(t, T.sq11 - 0.1, 0.3)}>
          <Note t={t} a={T.predd10} x={BX(0.7) + 28} y={BY(pr0[0]) - 18} anchor="start" size={38} color={ORG} rot={-2}>predicted</Note>
          <Note t={t} a={T.act10} x={BX(0.7) + 24} y={BY(0.9) + 40} anchor="start" size={38} color={GREEN} rot={-2}>actual</Note>
          <Note t={t} a={T.perr10} x={170} y={405} anchor="start" size={40} color={GOLD} rot={-2}>prediction error = actual − predicted</Note>
        </g>
        {showSeg && DX.map((x, i) => { const o = win(t, T.diff10 + i * 0.12, 0.3) * segOp; return <path key={"e" + i} d={seg(x, DY[i], x, pred[i], BX, BY)} stroke={GOLD} strokeWidth={5} strokeDasharray="8 6" opacity={o} />; })}
        {sq > 0.001 && DX.map((x, i) => { const s = Math.abs(er0[i]) * 45, yc = (BY(DY[i]) + BY(pr0[i])) / 2, o = win(t, T.sq11 + i * 0.12, 0.3) * (1 - win(t, T.grad12 - 0.2, 0.4));
          return <g key={"s" + i} opacity={o}><rect x={BX(x) + 5} y={yc - s / 2} width={s} height={s} fill={GOLD} fillOpacity={0.3} stroke={GOLD} strokeWidth={2.5} />
            <text x={BX(x) + 5 + s / 2} y={yc + 8} fontSize={24} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">{(er0[i] * er0[i]).toFixed(1)}</text></g>; })}
        <g opacity={win(t, T.avg11, 0.3) * (1 - win(t, T.grad12 - 0.2, 0.4))}><Note t={t} a={T.avg11} x={170} y={405} anchor="start" size={44} color={ORG} rot={-2}>average of the squares</Note></g>
        {hudA > 0 && (<g opacity={hudA}>
          <rect x={640} y={770} width={330} height={170} fill={CARDF} stroke={INK} strokeWidth={2.2} /><rect x={646} y={776} width={318} height={158} fill="none" stroke={SEPIA} strokeWidth={0.9} />
          <text x={668} y={822} fontSize={34} fontFamily={EBG} fill={ORG} fontStyle="italic">m = {m.toFixed(2)}</text>
          <text x={668} y={866} fontSize={34} fontFamily={EBG} fill={GREEN} fontStyle="italic">b = {b.toFixed(2)}</text>
          <text x={668} y={910} fontSize={34} fontFamily={EBG} fill={INK} fontStyle="italic">error = {mse.toFixed(2)}</text>
          {fnl > 0 && <text x={950} y={910} fontSize={30} fontFamily={EBG} fill={GREEN} textAnchor="end" opacity={fnl} fontStyle="italic">best ✓</text>}
          <line x1={730} y1={740} x2={960} y2={740} stroke={INK} strokeWidth={2} /><line x1={730} y1={740} x2={730} y2={640} stroke={INK} strokeWidth={2} />
          <text x={960} y={762} fontSize={22} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="end">steps</text><text x={736} y={636} fontSize={22} fontFamily={EBG} fontStyle="italic" fill={SEPIA}>error</text>
          {gdp > 0 && <path d={lossPts} fill="none" stroke={ORG} strokeWidth={3.5} />}
        </g>)}
        <g opacity={1 - win(t, T.new14 - 0.2, 0.4)}><Note t={t} a={T.best13} x={170} y={405} anchor="start" size={46} color={GREEN} rot={-2}>the best-fitting line</Note></g>
        <g opacity={1 - win(t, cs("c14") - 0.1, 0.3)}><Stamp t={t} a={T.train13} x={380} y={560} lines={["MODEL", "TRAINED"]} /></g>
        {/* prediction */}
        <Draw d={seg(NEWX, 0.3, NEWX, FIN.m * NEWX + FIN.b, BX, BY)} p={win(t, T.size14, 0.6)} color={SEPIA} w={3} dash="10 8" />
        <Draw d={seg(0, FIN.m * NEWX + FIN.b, NEWX, FIN.m * NEWX + FIN.b, BX, BY)} p={win(t, T.predicts14, 0.6)} color={SEPIA} w={3} dash="10 8" />
        <Dot x={px} y={py} p={(t - (T.predicts14 + 0.6)) / 0.3} r={15} fill={ORG} stroke={INK} sw={2.5} />
        <Note t={t} a={T.predicts14 + 0.7} x={px - 16} y={py + 130} anchor="end" size={42} color={GREEN} rot={-3}>predicted price</Note>
        {DX.map((x, i) => { const r = ring(T.mod15 - 0.2 + i * 0.1); return r ? <circle key={"rg" + i} cx={BX(x)} cy={BY(DY[i])} r={r.r} fill="none" stroke={GOLD} strokeWidth={3} opacity={r.o} /> : null; })}
        {(() => { const r = ring(T.mod15 + 0.5); return r ? <circle cx={px} cy={py} r={r.r} fill="none" stroke={GOLD} strokeWidth={3} opacity={r.o} /> : null; })()}
        <Stamp t={t} a={T.lin15} x={380} y={560} lines={["LINEAR", "REGRESSION"]} />
      </g>

      {/* ---------- the equation card ---------- */}
      {cardOn && <g opacity={Math.min(1, e1 + e2 + e3 + e4 + e5 + e6 + e7 + e8)}><Card t={t} a={T.y1 - 0.2}>
        <g opacity={e1}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T.y1)}>y</tspan><tspan fillOpacity={pc(T.eqs1)}> = </tspan><tspan fill={ORG} fillOpacity={pc(T.m1)}>m</tspan>
          <tspan fillOpacity={pc(T.x1)}>x</tspan><tspan fillOpacity={pc(T.pl1)}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T.b1)}>b</tspan></text></g>
        <g opacity={e2}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T.y3)}>y</tspan><tspan fillOpacity={pc(T.eqs3)}> = </tspan><tspan fill={ORG} fillOpacity={pc(T.two3b)}>2</tspan>
          <tspan fillOpacity={pc(T.x3)}>x</tspan><tspan fillOpacity={pc(T.pl3)}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T.one3b)}>1</tspan></text></g>
        <g opacity={e3}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          price = <tspan fill={ORG}>?</tspan> × size + <tspan fill={GREEN}>?</tspan></text></g>
        <g opacity={e4}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T.y9)}>y</tspan><tspan fillOpacity={pc(T.eqs9)}> = </tspan><tspan fill={ORG} fillOpacity={pc(T.m9)}>m</tspan>
          <tspan fillOpacity={pc(T.x9)}>x</tspan><tspan fillOpacity={pc(T.pl9)}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T.b9)}>b</tspan></text></g>
        <g opacity={e5}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          start: <tspan fill={ORG}>m = {M0.toFixed(1)}</tspan>,   <tspan fill={GREEN}>b = {B0.toFixed(1)}</tspan></text></g>
        <g opacity={e6}><text x={0} y={20} fontSize={46} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T.mean11)}>MSE</tspan><tspan fillOpacity={pc(T.sqd11)}> = average of (error)²</tspan><tspan fill={ORG} fillOpacity={pc(T.err11 + 0.4)}> = {mseOf(M0, B0).toFixed(2)}</tspan></text></g>
        <g opacity={e7}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          y = <tspan fill={ORG}>{m.toFixed(2)}</tspan>x + <tspan fill={GREEN}>{b.toFixed(2)}</tspan></text></g>
        <g opacity={e8}><text x={0} y={20} fontSize={44} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T.eq15)}>equation of a line</tspan><tspan fill={ORG} fillOpacity={pc(T.predv15)}>  →  prediction model</tspan></text></g>
        {pulse(T.best13)}{pulse(T.learned14)}
      </Card></g>}
    </g>); };

// ---------------- headings per page ----------------
const Heads: React.FC<{ t: number }> = ({ t }) => (<g>
  <Scene id="c1" t={t} end="c5"><Head id="c1" t={t} fig="PLATE I · THE EQUATION OF A LINE" title="A Straight Line" /></Scene>
  <Scene id="c6" t={t} end="c9"><Head id="c6" t={t} fig="PLATE II · REAL DATA: HOUSE PRICES" title="House Prices" /></Scene>
  <Scene id="c10" t={t} end="c11"><Head id="c10" t={t} fig="PLATE III · HOW WRONG IS THE LINE?" title="Measuring the Error" /></Scene>
  <Scene id="c12" t={t} end="c13"><Head id="c12" t={t} fig="PLATE IV · LEARNING" title="Gradient Descent" /></Scene>
  <Scene id="c14" t={t} last end="c15"><Head id="c14" t={t} fig="PLATE V · PREDICTING" title="Linear Regression" /></Scene></g>);

// ---------------- sound cues: every sound sits on the exact moment of its picture ----------------
const C = cue;
C(cs("c1") + 0.1, "appear");
for (const c of ["c6", "c10", "c12", "c14"]) C(cs(c) + 0.1, "swish");
C(T.y1 - 0.2, "pop");
for (const k of [T.y1, T.eqs1, T.m1, T.x1, T.pl1, T.b1]) C(k, "click");
for (const k of [T.x2, T.y2, T.m2, T.b2]) C(k, "pop");
C(cs("c3") + 0.15, "draw", 0.9); C(T.two3, "pop"); C(T.one3, "pop"); C(T.bec3 - 0.1, "pop");
for (const k of [T.y3, T.eqs3, T.two3b, T.x3, T.pl3, T.one3b]) C(k, "click");
for (const [ta, tb] of [[T.one4, T.three4], [T.two4, T.five4], [T.three4b, T.seven4]]) { C(ta, "draw", 0.4); C(tb, "pop"); }
C(T.conn5, "draw", 1.1); C(T.conn5, "compass"); C(T.get5, "pop"); C(T.str5, "draw", 0.5);
C(T.house6 - 0.1, "draw", 1.1); C(T.another6, "draw", 0.9);
DX.forEach((_, i) => C(T.dot6 + i * 0.2, "pop"));
C(T.inc7, "draw", 1.0); C(T.sim7, "draw", 0.5); C(T.perf7, "snap");
C(T.pred8, "draw", 0.6); C(T.price8, "pop"); C(T.new8, "pop"); C(T.lin8, "stamp");
for (const k of [T.y9, T.eqs9, T.m9, T.x9, T.pl9, T.b9]) C(k, "click");
C(T.choose9, "tick"); C(T.learn9, "confirm");
C(T.init10, "pop"); C(T.draw10, "draw", 0.9);
DX.forEach((_, i) => C(T.preds10 + i * 0.16, "pop"));
C(T.diff10, "draw", 0.7);
C(T.sq11, "swish"); DX.forEach((_, i) => C(T.sq11 + i * 0.12, "impact")); C(T.avg11, "pop"); C(T.mean11, "snap"); C(T.mean11 + 0.2, "confirm");
C(T.gradu12, "step"); for (let k = 1; k <= 4; k++) C(T.gradu12 + k * 0.9, "tick");
C(T.once13 + 0.4, "pop"); C(T.best13, "snap"); C(T.train13, "stamp");
C(T.new14, "draw", 0.3); C(T.size14, "draw", 0.6); C(T.predicts14, "draw", 0.6); C(T.predicts14 + 0.6, "snap");
C(T.eq15, "pop"); C(T.predv15, "shimmer"); C(T.lin15, "stamp");

export { CUES, SFX };

// ================= MAIN =================
export const Reg7Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg7"));
  React.useEffect(() => {
    const f = (fam: string, file: string, weight: string, style = "normal") => new FontFace(fam, `url(${staticFile(`dt_reg7/fonts/${file}`)}) format("woff2")`, { weight, style });
    Promise.all([f(CORM, "cormorant-garamond-latin-500-italic.woff2", "500", "italic"), f(CORM, "cormorant-garamond-latin-600-italic.woff2", "600", "italic"),
      f(EBG, "eb-garamond-latin-400-normal.woff2", "400"), f(EBG, "eb-garamond-latin-500-normal.woff2", "500"), f(EBG, "eb-garamond-latin-400-italic.woff2", "400", "italic"), f(EBG, "eb-garamond-latin-400-italic.woff2", "500", "italic"),
      f(HAND, "caveat-latin-700-normal.woff2", "700")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame(); const t = frame / 30;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Audio src={staticFile("dt_reg7/voice.wav")} />
      <Audio src={staticFile("dt_reg7/music.mp3")} volume={(f) => 0.04 * Math.min(1, f / 45) * Math.min(1, (REG7_TOTAL - f) / 90)} />
      {CUES.map((c, i) => { const [file, vol, off] = SFX[c.k]; const n = 75; return (
        <Sequence key={i} from={Math.max(0, Math.round((c.t - off) * 30))} durationInFrames={n}><Audio src={staticFile(`dt_reg7/sfx/${file}`)} volume={vol} /></Sequence>); })}
      <Img src={staticFile("dt_reg7/paper.jpg")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <Frame />
        <Lin t={t} /><Heads t={t} />
        <Captions t={t} />
        <Compass t={t} />
      </svg>
    </AbsoluteFill>
  );
};
