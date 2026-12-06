import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio, Sequence } from "remotion";
import plan from "../../public/dt_reg4/plan.json";
import { rng, polyfit, peval, gradientDescent, olsRidge, lasso, spline, gauss } from "./ml";

export const REG4_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const PAPER = "#E8DFC9", PAPER2 = "#F1EAD7", GREEN = "#293C32", ORG = "#C45132", GOLD = "#B5A56C", INK = "#262622", GREY = "#8A8268";
const PF = "PlayfairR4", MONO = "PlexMonoR4", SANS = "PlexSansR4", HAND = "CaveatR4", MATH = "StixR4";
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
const at = (id: string, word: string, nth = 0, lead = 0.12) => {
  const w = nrm(word); let k = 0;
  for (const t of TOK) if (t.clip === id && nrm(t.w) === w) { if (k === nth) return Math.max(cs(id), t.t0 - lead); k++; }
  throw new Error("word not found " + id + " " + word + " " + nth);
};

// ---------- sound cues ----------
const SFX: Record<string, [string, number, number]> = {
  pop: ["ui_pop_1.wav", 0.22, 0.005], pop2: ["ui_pop_2.wav", 0.22, 0.048], pop3: ["ui_pop_3.wav", 0.2, 0.03],
  swish: ["swish_fast_1.wav", 0.2, 0.05], click: ["switch_click_1.wav", 0.24, 0.06], snap: ["lock_snap_1.wav", 0.26, 0.135],
  confirm: ["ui_confirm_2.wav", 0.26, 0.15], impact: ["impact_soft_1.wav", 0.32, 0.04], tick: ["tick.wav", 0.12, 0], shimmer: ["reveal_shimmer_1.wav", 0.16, 0.1],
};
const CUES: { t: number; k: string }[] = [];
const cue = (t: number, k: string) => { CUES.push({ t, k }); };

// ---------- drawing helpers ----------
const GX = (x: number) => 170 + 130 * x, GY = (y: number) => 1090 - 50 * y;
const Draw: React.FC<{ d: string; p: number; color: string; w?: number; dash?: string; op?: number }> = ({ d, p, color, w = 7, dash, op = 1 }) =>
  p <= 0.001 ? null : dash ? <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} opacity={cl(p * 3) * op} />
  : <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={op} />;
const seg = (x0: number, y0: number, x1: number, y1: number, fx = GX, fy = GY) => `M${fx(x0)},${fy(y0)} L${fx(x1)},${fy(y1)}`;
const curve = (f: (x: number) => number, x0: number, x1: number, n = 80, fx = GX, fy = GY) => {
  let d = ""; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); d += (i ? "L" : "M") + fx(x).toFixed(1) + "," + fy(f(x)).toFixed(1); } return d;
};
const Txt: React.FC<{ x: number; y: number; size?: number; font?: string; color?: string; anchor?: "start" | "middle" | "end"; op?: number; w?: number; italic?: boolean; rot?: number; ls?: number; children: React.ReactNode }> =
  ({ x, y, size = 30, font = MONO, color = INK, anchor = "middle", op = 1, w = 500, italic, rot = 0, ls, children }) =>
  op <= 0.01 ? null : <text x={x} y={y} fontSize={size} fontFamily={font} fill={color} textAnchor={anchor} opacity={op} fontWeight={w} fontStyle={italic ? "italic" : "normal"} letterSpacing={ls} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>;
// handwritten note that "writes in"
const Note: React.FC<{ t: number; a: number; x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; rot?: number; children: React.ReactNode }> =
  ({ t, a, x, y, size = 40, color = ORG, anchor = "middle", rot = -3, children }) => {
    const p = win(t, a, 0.45); return <Txt x={x} y={y + (1 - p) * 10} size={size} font={HAND} color={color} anchor={anchor} op={p} w={700} rot={rot}>{children}</Txt>; };
const Dot: React.FC<{ x: number; y: number; r?: number; p: number; fill?: string; stroke?: string; sw?: number }> = ({ x, y, r = 12, p, fill = INK, stroke = "none", sw = 4 }) =>
  p <= 0 ? null : <circle cx={x} cy={y} r={r * back(p)} fill={fill} stroke={stroke} strokeWidth={sw} />;
const Card: React.FC<{ t: number; a: number; y?: number; w?: number; h?: number; children: React.ReactNode }> = ({ t, a, y = 1215, w = 800, h = 96, children }) => {
  const p = back((t - a) / 0.4); if (p <= 0) return null;
  return (<g transform={`translate(540,${y}) scale(${p})`} opacity={cl(p * 2)}>
    <rect x={-w / 2 + 5} y={-h / 2 + 6} width={w} height={h} fill={INK} opacity={0.14} />
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={PAPER2} stroke={INK} strokeWidth={3} />
    <rect x={-w / 2 + 8} y={-h / 2 + 8} width={w - 16} height={h - 16} fill="none" stroke={INK} strokeWidth={1} opacity={0.5} />
    {children}</g>); };
const Stamp: React.FC<{ t: number; a: number; x: number; y: number; lines: string[] }> = ({ t, a, x, y, lines }) => {
  const p = back((t - a) / 0.35); if (p <= 0) return null; const w = Math.max(...lines.map((l) => l.length)) * 21 + 50, h = lines.length * 42 + 30;
  return (<g transform={`translate(${x},${y}) rotate(-6) scale(${p})`} opacity={cl(p * 2)}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={ORG} strokeWidth={5} />
    <rect x={-w / 2 + 7} y={-h / 2 + 7} width={w - 14} height={h - 14} fill="none" stroke={ORG} strokeWidth={1.5} />
    {lines.map((l, i) => <text key={i} x={0} y={-h / 2 + 52 + i * 42} fontSize={32} fontFamily={MONO} fontWeight={600} fill={ORG} textAnchor="middle" letterSpacing={2}>{l}</text>)}
  </g>); };

const Axes: React.FC<{ t: number; a: number; xs?: number; ys?: number; xl?: string; yl?: string; xlA?: number; ylA?: number; fx?: (x: number) => number; fy?: (y: number) => number; xt?: number[]; yt?: number[]; ytxt?: (v: number) => string; fast?: boolean }> =
  ({ t, a, xl, yl, xlA, ylA, fx = GX, fy = GY, xt = [1, 2, 3, 4, 5, 6], yt = [2, 4, 6, 8, 10, 12], ytxt = (v) => String(v), fast }) => {
  const p = fast ? 1 : win(t, a, 0.8); const x0 = fx(0), y0 = fy(0), x1 = fx(6.3), y1 = fy(yt[yt.length - 1]) - 26;
  return (<g>
    <line x1={x0} y1={y0} x2={lerp(x0, x1, p)} y2={y0} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    <line x1={x0} y1={y0} x2={x0} y2={lerp(y0, y1, p)} stroke={INK} strokeWidth={4} strokeLinecap="round" />
    {p > 0.95 && <><path d={`M${x1 - 18},${y0 - 11} L${x1},${y0} L${x1 - 18},${y0 + 11}`} fill="none" stroke={INK} strokeWidth={4} />
      <path d={`M${x0 - 11},${y1 + 18} L${x0},${y1} L${x0 + 11},${y1 + 18}`} fill="none" stroke={INK} strokeWidth={4} /></>}
    {xt.map((v) => { const o = win(t, a + 0.5 + v * 0.07, 0.3); return o <= 0 ? null : <g key={"x" + v} opacity={fast ? 1 : o}><line x1={fx(v)} y1={y0} x2={fx(v)} y2={y0 + 12} stroke={INK} strokeWidth={3} /><text x={fx(v)} y={y0 + 42} fontSize={26} fontFamily={MONO} fill={INK} textAnchor="middle">{v}</text></g>; })}
    {yt.map((v) => { const o = win(t, a + 0.5 + v * 0.05, 0.3); return o <= 0 ? null : <g key={"y" + v} opacity={fast ? 1 : o}><line x1={x0 - 12} y1={fy(v)} x2={x0} y2={fy(v)} stroke={INK} strokeWidth={3} /><text x={x0 - 22} y={fy(v) + 9} fontSize={26} fontFamily={MONO} fill={INK} textAnchor="end">{ytxt(v)}</text></g>; })}
    {xl && <Txt x={x1 - 6} y={y0 + 66} size={34} font={MATH} italic anchor="end" op={fast ? 1 : win(t, xlA ?? a, 0.4)}>{xl}</Txt>}
    {yl && <Txt x={x0 + 20} y={y1 - 14} size={34} font={MATH} italic anchor="start" op={fast ? 1 : win(t, ylA ?? a, 0.4)}>{yl}</Txt>}
  </g>); };

const Grid: React.FC = () => (<g opacity={0.07} stroke={INK} strokeWidth={1}>
  {Array.from({ length: 17 }, (_, i) => <line key={"v" + i} x1={90 + i * 56.2} y1={90} x2={90 + i * 56.2} y2={1830} />)}
  {Array.from({ length: 32 }, (_, i) => <line key={"h" + i} x1={90} y1={90 + i * 56.2} x2={990} y2={90 + i * 56.2} />)}</g>);
const Frame: React.FC = () => (<g fill="none" stroke={INK}><rect x={40} y={40} width={1000} height={1840} strokeWidth={3} opacity={0.85} /><rect x={54} y={54} width={972} height={1812} strokeWidth={1.2} opacity={0.6} />
  {[[40, 40], [1040, 40], [40, 1880], [1040, 1880]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill={ORG} stroke="none" />)}</g>);

const Head: React.FC<{ id: string; t: number; fig: string; title: string }> = ({ id, t, fig, title }) => {
  const a = cs(id) + 0.05; const fs = Math.min(80, 900 / (title.length * 0.54)); const p = win(t, a + 0.15, 0.5);
  return (<g>
    <Txt x={540} y={238} size={28} ls={5} color={ORG} op={win(t, a, 0.4)} w={600}>{fig}</Txt>
    <Txt x={540} y={328 + (1 - p) * 14} size={fs} font={PF} w={800} op={p}>{title}</Txt>
    <line x1={540 - 360 * p} y1={372} x2={540 + 360 * p} y2={372} stroke={INK} strokeWidth={2.5} />
    <circle cx={540} cy={372} r={5} fill={ORG} opacity={p} /></g>); };
const FigCap: React.FC<{ id: string; t: number; children: React.ReactNode }> = ({ id, t, children }) =>
  <Txt x={540} y={1480} size={30} font={MATH} italic color={GREY} op={win(t, cs(id) + 0.9, 0.6)} w={400}>{children}</Txt>;
const Scene: React.FC<{ id: string; t: number; last?: boolean; children: React.ReactNode }> = ({ id, t, last, children }) => {
  const a = win(t, cs(id) - 0.2, 0.3), o = last ? 1 : 1 - win(t, ce(id) + 0.05, 0.3), v = Math.min(a, o);
  return v <= 0 ? null : <g opacity={v}>{children}</g>; };

// ---------- captions ----------
type Chunk = { start: number; end: number; text: string };
const CHUNKS: Chunk[] = (() => {
  const out: (Chunk & { lastEnd: number })[] = [];
  for (const c of CLIPS) {
    let cur: Tok[] = [];
    const flush = () => { if (cur.length) { out.push({ start: cur[0].t0, end: 0, text: cur.map((w) => w.w).join(" ").replace(/[.,]$/, ""), lastEnd: Math.max(cur[cur.length - 1].t1, cur[cur.length - 1].t0 + 0.35) }); cur = []; } };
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
  const w = Math.min(920, c.text.length * 27 + 90);
  return (<g><rect x={540 - w / 2 + 4} y={1345 - 52} width={w} height={90} fill={INK} opacity={0.16} />
    <rect x={540 - w / 2} y={1345 - 56} width={w} height={90} fill={PAPER2} stroke={INK} strokeWidth={2.5} />
    <text x={540} y={1345 + 10} fontSize={46} fontWeight={600} fontFamily={SANS} fill={INK} textAnchor="middle">{c.text}</text></g>); };

// ================= SCENE 1: the line equation =================
const S1: React.FC<{ t: number }> = ({ t }) => {
  const id = "p1"; const T = (w: string, n = 0) => at(id, w, n);
  const tAx = T("axes"), tLine = T("line"), tB = T("one", 0), tBl = T("b", 0), tInt = T("intercept"), tX1 = T("X", 1), tOne1 = T("one", 1), tY2 = T("Y", 2), tTwo = T("two", 0 + 1), tSl = T("slope"), tM = T("m", 0);
  const lp = win(t, tLine, 1.7), lineD = seg(0, 1, 5.5, 12);
  const bGhost = win(t, tInt + 0.1, 1.3), mGhost = win(t, tSl, 1.4);
  const gb = 1 + 1.8 * Math.sin(bGhost * Math.PI * 2) * (1 - bGhost), gm = 2 + 1.2 * Math.sin(mGhost * Math.PI * 2) * (1 - mGhost);
  const ghostB = bGhost > 0 && bGhost < 1, ghostM = mGhost > 0 && mGhost < 1;
  const tRun = tX1, tRise = tY2, tEqA = T("Y", 3), tEq2 = T("Y", 4), tFive = T("five"), tEl = T("eleven");
  const e1 = 1 - win(t, tEq2 - 0.1, 0.3), pc = (a: number) => win(t, a, 0.25);
  const mPulse = 1 + 0.3 * Math.sin(cl((t - tM) / 0.7) * Math.PI), bPulse = 1 + 0.3 * Math.sin(cl((t - T("b", 1)) / 0.7) * Math.PI);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 1 · THE STRAIGHT LINE" title="The Line Equation" />
      <Axes t={t} a={tAx} xl="X" yl="Y" xlA={T("X", 0)} ylA={T("Y", 0)} />
      <Draw d={lineD} p={lp} color={ORG} w={8} />
      {ghostB && <path d={seg(0, gb, 5.5, gb + 11)} stroke={GREEN} strokeWidth={5} strokeDasharray="14 10" opacity={0.7} fill="none" />}
      {ghostM && <path d={seg(0, 1, 4.5, 1 + 4.5 * gm)} stroke={ORG} strokeWidth={5} strokeDasharray="14 10" opacity={0.6} fill="none" />}
      {/* intercept */}
      <Dot x={GX(0)} y={GY(1)} p={(t - tB) / 0.3} r={14} fill={GREEN} stroke={INK} sw={3} />
      <Note t={t} a={tInt} x={GX(0) + 30} y={GY(1) + 8} anchor="start" size={44} color={GREEN} rot={-2}>b = 1  (intercept)</Note>
      {/* slope triangle */}
      <Draw d={seg(1, 3, 2, 3)} p={win(t, tRun, 0.6)} color={INK} w={5} />
      <Txt x={GX(1.5)} y={GY(3) + 40} size={36} font={MATH} italic op={win(t, tOne1, 0.3)}>1</Txt>
      <Draw d={seg(2, 3, 2, 5)} p={win(t, tRise, 0.7)} color={GREEN} w={5} />
      <Txt x={GX(2) + 28} y={GY(4) + 12} size={36} font={MATH} italic color={GREEN} anchor="start" op={win(t, T("two", 1), 0.3)}>2</Txt>
      <Note t={t} a={tM} x={GX(3.1)} y={GY(3.3)} anchor="start" size={44} rot={-3}>m = rise / run = 2</Note>
      {/* x=5 guides */}
      <Draw d={seg(5, 0, 5, 11)} p={win(t, tFive, 0.5)} color={GREY} w={3.5} dash="10 8" />
      <Draw d={seg(0, 11, 5, 11)} p={win(t, tEl - 0.4, 0.6)} color={GREY} w={3.5} dash="10 8" />
      <Dot x={GX(5)} y={GY(11)} p={(t - tEl) / 0.3} r={15} fill={ORG} stroke={INK} sw={3} />
      <Note t={t} a={tEl + 0.1} x={GX(5) - 40} y={GY(11) - 40} anchor="end" size={42} color={INK} rot={-3}>y = 2·5 + 1 = 11</Note>
      {/* equation card */}
      <Card t={t} a={tEqA - 0.2}>
        <g opacity={e1}><text x={0} y={22} fontSize={62} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(tEqA)}>y</tspan><tspan fillOpacity={pc(T("equals", 0))}> = </tspan>
          <tspan fill={ORG} fontSize={62 * mPulse} fillOpacity={pc(T("m", 1))}>m</tspan><tspan fillOpacity={pc(T("X", 2))}>x</tspan>
          <tspan fillOpacity={pc(T("plus", 0))}> + </tspan><tspan fill={GREEN} fontSize={62 * bPulse} fillOpacity={pc(T("b", 1))}>b</tspan></text></g>
        <g opacity={win(t, tEq2 - 0.1, 0.3)}><text x={0} y={22} fontSize={62} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(tEq2)}>y</tspan><tspan fillOpacity={pc(T("equals", 1))}> = </tspan>
          <tspan fill={ORG} fillOpacity={pc(T("two", 2))}>2</tspan><tspan fillOpacity={pc(T("X", 3))}>x</tspan>
          <tspan fillOpacity={pc(T("plus", 1))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T("one", 2))}>1</tspan></text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 1. A straight line is fully described by two numbers: m and b.</FigCap>
    </Scene>); };
cue(at("p1", "axes"), "swish"); cue(at("p1", "X", 0), "pop"); cue(at("p1", "Y", 0), "pop2"); cue(at("p1", "line"), "swish");
cue(at("p1", "one", 0), "snap"); cue(at("p1", "b", 0), "click"); cue(at("p1", "intercept"), "pop3");
cue(at("p1", "X", 1), "swish"); cue(at("p1", "Y", 2), "swish"); cue(at("p1", "slope"), "pop"); cue(at("p1", "m", 0), "click");
cue(at("p1", "Y", 3), "pop2"); cue(at("p1", "m", 1), "click"); cue(at("p1", "b", 1), "click"); cue(at("p1", "Y", 4), "swish");
cue(at("p1", "two", 2), "click"); cue(at("p1", "one", 2), "click"); cue(at("p1", "five"), "swish"); cue(at("p1", "eleven"), "snap"); cue(at("p1", "eleven", 0, -0.1), "impact");

// ================= SCENE 2: linear regression =================
const P2 = (() => { const r = rng(5); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 11; i++) { const x = 0.4 + i * 0.5; xs.push(x); ys.push(Math.min(11.6, Math.max(0.6, 1.85 * x + 1.3 + (r() - 0.5) * 2.6))); }
  return { xs, ys, gd: gradientDescent(xs, ys, 0.3, 7, 0.02, 600) }; })();
const S2: React.FC<{ t: number }> = ({ t }) => {
  const id = "p2"; const T = (w: string, n = 0) => at(id, w, n);
  const tHouses = T("houses"), tSize = T("size"), tPrice = T("price"), tRand = T("random"), tDraw = T("draw"), tErr = T("check"), tNudge = T("nudge"), tSmall = T("smaller"), tBest = T("best", 1), tNew = T("new"), tReg = T("regression");
  const p = win(t, tNudge, tSmall - tNudge + 0.2); const idx = Math.round(600 * p);
  const g = P2.gd[idx]; const { m, b, loss } = g; const f = (x: number) => m * x + b;
  const done = win(t, tBest, 0.3);
  const nx = 4.2, ny = f(nx);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 2 · FITTING THE BEST LINE" title="Linear Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" xlA={tSize} ylA={tPrice} />
      {P2.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P2.ys[i])} p={(t - (tHouses + 0.05 + i * 0.18)) / 0.3} r={13} fill={INK} />)}
      <g opacity={1 - win(t, tRand - 0.3, 0.3)}><Note t={t} a={T("best", 0) - 1.1} x={GX(1.2)} y={GY(10.4)} anchor="start" size={46} color={INK} rot={-4}>which line is best?</Note></g>
      {/* errors */}
      {t > tErr && P2.xs.map((x, i) => <path key={i} d={seg(x, P2.ys[i], x, f(x))} stroke={GOLD} strokeWidth={5} strokeDasharray="9 7" fill="none" opacity={win(t, tErr + i * 0.05, 0.4) * (1 - done * 0.0)} />)}
      <Draw d={seg(0, f(0), 6, f(6))} p={win(t, tDraw, 0.8)} color={ORG} w={8} />
      {/* HUD */}
      {t > T("m", 0) - 0.1 && (<g opacity={win(t, T("m", 0) - 0.1, 0.3)}>
        <rect x={192} y={430} width={420} height={142} fill={PAPER2} stroke={INK} strokeWidth={2.5} />
        <text x={212} y={470} fontSize={28} fontFamily={MONO} fill={ORG} fontWeight={600} opacity={win(t, T("m", 0), 0.3)}>m = {m.toFixed(2)}</text>
        <text x={212} y={512} fontSize={28} fontFamily={MONO} fill={GREEN} fontWeight={600} opacity={win(t, T("b", 0), 0.3)}>b = {b.toFixed(2)}</text>
        <text x={212} y={554} fontSize={28} fontFamily={MONO} fill={INK} fontWeight={600} opacity={win(t, tErr + 0.2, 0.3)}>loss = {loss.toFixed(2)}</text>
        {done > 0 && <text x={590} y={554} fontSize={30} fontFamily={MONO} fill={GREEN} fontWeight={600} textAnchor="end" opacity={done}>best ✓</text>}
      </g>)}
      {/* new house */}
      <Draw d={seg(nx, 0, nx, ny)} p={win(t, tNew, 0.5)} color={GREY} w={3.5} dash="10 8" />
      <Draw d={seg(0, ny, nx, ny)} p={win(t, tNew + 0.4, 0.5)} color={GREY} w={3.5} dash="10 8" />
      <path d={`M${GX(nx)},${GY(0) + 2} l-12,16 l24,0 z`} fill={GREEN} opacity={win(t, tNew, 0.3)} />
      <Dot x={GX(nx)} y={GY(ny)} p={(t - (tNew + 0.7)) / 0.3} r={15} fill={ORG} stroke={INK} sw={3} />
      <Note t={t} a={tNew + 0.9} x={GX(nx) + 25} y={770} anchor="start" size={42} color={GREEN} rot={-3}>new house →</Note><Note t={t} a={tNew + 0.9} x={GX(nx) + 25} y={815} anchor="start" size={42} color={GREEN} rot={-3}>price ≈ {ny.toFixed(1)}</Note>
      <Stamp t={t} a={tReg - 0.1} x={780} y={965} lines={["LINEAR", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 2. Training nudges m and b until the squared error is as small as it gets.</FigCap>
    </Scene>); };
cue(at("p2", "houses"), "pop"); for (let i = 0; i < 11; i += 2) cue(at("p2", "houses") + 0.05 + i * 0.18 + 0.12, i % 4 === 0 ? "pop2" : "pop");
cue(at("p2", "size"), "click"); cue(at("p2", "price"), "click"); cue(at("p2", "random"), "pop"); cue(at("p2", "m", 0), "click"); cue(at("p2", "b", 0), "click");
cue(at("p2", "draw"), "swish"); cue(at("p2", "check"), "swish"); cue(at("p2", "nudge"), "tick"); for (let k = 0; k < 6; k++) cue(at("p2", "nudge") + 0.35 + k * 0.5, "tick");
cue(at("p2", "best", 1), "snap"); cue(at("p2", "new"), "pop2"); cue(at("p2", "house", 0), "click"); cue(at("p2", "regression", 0, 0.3), "confirm");

// ================= SCENE 3: multiple linear regression =================
const P3 = (() => { const r = rng(9); const pts = Array.from({ length: 9 }, (_, i) => { const x = 0.6 + (i % 5) * 0.95, z = 0.4 + ((i * 7) % 9) * 0.28; return { x, z, y: 1.5 * x + 0.7 * z + 1.2 + (r() - 0.5) * 1.1 }; }); return pts; })();
const S3: React.FC<{ t: number }> = ({ t }) => {
  const id = "p3"; const T = (w: string, n = 0) => at(id, w, n);
  const tBed = T("Bedrooms"), tLoc = T("location"), tAge = T("age"), tW = T("weight"), tPlane = T("plane"), tHi = T("higher"), tReg = T("regression");
  const f = win(t, tBed - 0.2, 1.7);
  const P = (x: number, y: number, z: number): [number, number] => [GX(x) + z * 40 * f, GY(y) - z * 26 * f];
  const pl = (x: number, z: number) => 1.5 * x + 0.7 * z + 1.2;
  const c = (x: number, z: number) => P(x, pl(x, z), z).map((v) => v.toFixed(1)).join(",");
  const fill = win(t, tPlane, 0.6), mesh = win(t, tPlane - 1.0, 1.0);
  const zTip = P(0, 0, 3.6);
  const eq1 = 1 - win(t, tHi - 0.1, 0.3);
  const sub = (s: string) => <tspan fontSize={36} dy={12}>{s}</tspan>;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 3 · FROM A LINE TO A PLANE" title="Multiple Linear Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" xt={[1, 2, 3, 4, 5]} yt={[2, 4, 6, 8, 10, 12]} />
      {/* z axis */}
      {f > 0.02 && <g opacity={f}><path d={`M${P(0, 0, 0)} L${zTip}`} stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none" />
        <Txt x={zTip[0] + 14} y={zTip[1] + 6} size={34} font={MATH} italic anchor="start">bedrooms</Txt></g>}
      {/* plane */}
      <polygon points={`${c(0, 0)} ${c(5, 0)} ${c(5, 3)} ${c(0, 3)}`} fill={GOLD} opacity={0.32 * fill} />
      {mesh > 0 && <g opacity={mesh} stroke={GREEN} strokeWidth={2.5} fill="none">
        {[0, 1, 2, 3, 4, 5].map((x) => <path key={"a" + x} d={`M${c(x, 0)} L${c(x, 3)}`} />)}
        {[0, 1, 2, 3].map((z) => <path key={"b" + z} d={`M${c(0, z)} L${c(5, z)}`} />)}</g>}
      <path d={`M${c(0, 0)} L${c(5, 0)} L${c(5, 3)} L${c(0, 3)} Z`} fill="none" stroke={GREEN} strokeWidth={5} opacity={mesh} strokeLinejoin="round" />
      <Draw d={seg(0, 1.2, 5, 8.7)} p={1} color={ORG} w={7} op={1 - mesh} />
      {P3.map((q, i) => { const [px, py] = P(q.x, q.y, q.z), [bx, by] = P(q.x, pl(q.x, q.z), q.z); const a = (t - (tPlane + 0.2 + i * 0.12)) / 0.3;
        return a <= 0 ? null : <g key={i}><path d={`M${bx},${by} L${px},${py}`} stroke={GREY} strokeWidth={3} strokeDasharray="6 6" /><Dot x={px} y={py} p={a} r={11} fill={INK} /></g>; })}
      {f < 0.02 && P2.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P2.ys[i])} p={1} r={13} fill={INK} />)}
      {/* extra inputs */}
      <Note t={t} a={tLoc} x={640} y={940} anchor="start" size={44} color={GREEN} rot={-4}>+ location</Note>
      <Note t={t} a={tAge} x={640} y={995} anchor="start" size={44} color={GREEN} rot={-4}>+ age</Note>
      <Note t={t} a={tHi} x={600} y={1050} anchor="start" size={44} color={ORG} rot={-3}>+ more → 4D, 5D …</Note>
      <Card t={t} a={tW - 0.3} w={900}>
        <g opacity={eq1}><text x={0} y={20} fontSize={54} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={win(t, tHi - 0.1, 0.3)}><text x={0} y={20} fontSize={50} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + … + </tspan><tspan fill={ORG}>w{sub("n")}</tspan>x{sub("n")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
      </Card>
      <Stamp t={t} a={tReg - 0.1} x={800} y={835} lines={["MULTIPLE LINEAR", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 3. Each input gets its own weight, so the line grows into a plane.</FigCap>
    </Scene>); };
cue(at("p3", "Bedrooms"), "swish"); cue(at("p3", "location"), "pop"); cue(at("p3", "age"), "pop2"); cue(at("p3", "weight"), "click");
cue(at("p3", "plane", 0, 1.0), "swish"); cue(at("p3", "plane"), "snap"); cue(at("p3", "higher"), "pop3"); cue(at("p3", "regression", 0, 0.3), "confirm");

// ================= SCENE 4: polynomial regression =================
const P4 = (() => { const r = rng(21); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 11; i++) { const x = 0.3 + i * 0.5; xs.push(x); ys.push(Math.max(0.5, Math.min(11.6, 11 * (1 - Math.exp(-1.0 * x)) + (r() - 0.5) * 1.1))); }
  const c1 = polyfit(xs, ys, 1), c3 = polyfit(xs, ys, 3); return { xs, ys, c1: [...c1, 0, 0], c3 }; })();
const S4: React.FC<{ t: number }> = ({ t }) => {
  const id = "p4"; const T = (w: string, n = 0) => at(id, w, n);
  const tJump = T("jump"), tLvl = T("level"), tLine = T("line"), tCan = T("cannot"), tSq = T("squared"), tCu = T("cubed"), tCur = T("curve"), tReg = T("regression");
  const mp = win(t, tCu + 0.1, 1.3); const co = P4.c1.map((v, i) => lerp(v, P4.c3[i], mp)); const f = (x: number) => peval(co, x);
  const sup = (s: string) => <tspan fontSize={34} dy={-20}>{s}</tspan>;
  const pc = (a: number) => win(t, a, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 4 · WHEN THE PATTERN BENDS" title="Polynomial Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" />
      {P4.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P4.ys[i])} p={(t - (cs(id) + 0.4 + i * 0.1)) / 0.3} r={13} fill={INK} />)}
      <Note t={t} a={tJump} x={GX(0.9) + 40} y={GY(3.2)} anchor="start" size={42} color={GREEN} rot={-8}>jumps</Note>
      <Note t={t} a={tLvl} x={GX(3.6)} y={GY(12.1)} size={42} color={GREEN} rot={-2}>then levels off</Note>
      {t > tCan - 0.2 && P4.xs.map((x, i) => <path key={i} d={seg(x, P4.ys[i], x, f(x))} stroke={GOLD} strokeWidth={5} strokeDasharray="9 7" fill="none" opacity={win(t, tCan + i * 0.04, 0.4)} />)}
      <Draw d={curve(f, 0, 6, 90)} p={win(t, tLine - 0.3, 0.7)} color={ORG} w={8} />
      <Txt x={GX(5.4)} y={GY(5.5)} size={62} font={MATH} color={ORG} op={win(t, tCan, 0.3) * (1 - mp)} w={700}>✗</Txt>
      <Txt x={GX(5.4)} y={GY(5.5)} size={62} font={MATH} color={GREEN} op={mp} w={700}>✓</Txt>
      <Card t={t} a={tLine} w={960}>
        <text x={-440} y={20} fontSize={54} fontFamily={MATH} fontStyle="italic" fill={INK}>
          <tspan fillOpacity={1}>y = </tspan><tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>1</tspan><tspan dy={-12}>x</tspan>
          <tspan fillOpacity={pc(T("terms"))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(T("terms"))}>b</tspan>
          <tspan fillOpacity={pc(tSq)}> + <tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>2</tspan><tspan dy={-12}>x</tspan>{sup("2")}</tspan>
          <tspan fillOpacity={pc(tCu)}><tspan dy={20}> + </tspan><tspan fill={ORG}>m</tspan><tspan fontSize={36} dy={12}>3</tspan><tspan dy={-12}>x</tspan>{sup("3")}</tspan></text>
      </Card>
      <Stamp t={t} a={tReg - 0.1} x={780} y={960} lines={["POLYNOMIAL", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 4. Extra terms like x² and x³ let the straight line bend.</FigCap>
    </Scene>); };
cue(at("p4", "jump"), "pop"); cue(at("p4", "level"), "pop2"); cue(at("p4", "line"), "swish"); cue(at("p4", "cannot"), "snap");
cue(at("p4", "squared"), "click"); cue(at("p4", "cubed"), "click"); cue(at("p4", "curve", 0, 0.1), "swish"); cue(at("p4", "curve"), "snap"); cue(at("p4", "regression", 0, 0.3), "confirm");

// ================= SCENE 5: overfitting, ridge, lasso =================
const P5 = (() => {
  const r = rng(33); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 9; i++) { const x = 0.5 + i * 0.65; xs.push(x); ys.push(Math.max(0.8, Math.min(8.4, 1.5 + 1.4 * x - 0.14 * x * x + (r() - 0.5) * 2.6))); }
  const sp = spline(xs, ys), pf = polyfit(xs, ys, 2);
  const rr = rng(12), n = 30, X: number[][] = [], y: number[] = [];
  for (let i = 0; i < n; i++) { const z = [gauss(rr), gauss(rr), gauss(rr), gauss(rr)]; X.push([z[0], z[0] + 0.12 * gauss(rr), z[1], z[1] + 0.12 * gauss(rr), z[2], z[3]]); y.push(3 * z[0] + 2 * z[1] + 0.6 * gauss(rr)); }
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length; const cm = X[0].map((_, j) => mean(X.map((q) => q[j]))); const Xc = X.map((q) => q.map((v, j) => v - cm[j])); const yc = y.map((v) => v - mean(y));
  return { xs, ys, sp, pf, ols: olsRidge(Xc, yc, 1e-6), ridge: olsRidge(Xc, yc, 25), las: lasso(Xc, yc, 40) };
})();
const fy5 = (y: number) => 790 - 36 * y;
const S5: React.FC<{ t: number }> = ({ t }) => {
  const id = "p5"; const T = (w: string, n = 0) => at(id, w, n);
  const tFlex = T("flexibility"), tNoise = T("noise"), tOver = T("overfitting"), tRidge = T("Ridge"), tShr = T("shrinks"), tLasso = T("Lasso"), tZero = T("zero"), tRem = T("removes"), tCalm = T("calm");
  const sm1 = win(t, tCalm - 0.2, 1.3);
  const f = (x: number) => lerp(P5.sp(x), peval(P5.pf, x), sm1);
  const rp = win(t, T("weights", 0) - 0.2, 1.0), lp = win(t, T("pushes") - 0.3, 1.2);
  const val = (i: number) => lerp(lerp(P5.ols[i], P5.ridge[i], rp), P5.las[i], lp);
  const zero = (i: number) => Math.abs(P5.las[i]) < 1e-9; const snap = win(t, tZero, 0.3);
  const base = 1035, sc = 30; const bx = (i: number) => 270 + i * 108;
  const phase = t < tRidge - 0.2 ? "NO PENALTY" : t < tLasso - 0.2 ? "RIDGE  (L2)" : "LASSO  (L1)";
  const barCol = t < tRidge - 0.2 ? GOLD : t < tLasso - 0.2 ? ORG : GREEN;
  const bars = win(t, tRidge - 1.3, 0.5);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 5 · TAMING THE CURVE" title="Overfitting: Ridge & Lasso" />
      <Axes t={t} a={cs(id)} fast fy={fy5} xt={[]} yt={[2, 4, 6, 8]} />
      <Draw d={curve(f, 0.5, 5.7, 120, GX, fy5)} p={win(t, tFlex, 1.0)} color={ORG} w={7} />
      {P5.xs.map((x, i) => <Dot key={i} x={GX(x)} y={fy5(P5.ys[i])} p={(t - (cs(id) + 0.3 + i * 0.1)) / 0.3} r={11} fill={INK} />)}
      <Note t={t} a={tNoise} x={GX(3.4)} y={fy5(9.2)} size={42} color={GREEN} rot={-3}>it learns the noise</Note>
      <Stamp t={t} a={tOver - 0.1} x={330} y={520} lines={["OVERFITTING"]} />
      {/* weights panel */}
      <g opacity={bars}>
        <Txt x={540} y={872} size={26} ls={3} color={barCol} w={600}>WEIGHTS · {phase}</Txt>
        <line x1={190} y1={base} x2={890} y2={base} stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3, 4, 5].map((i) => { const v = val(i), h = v * sc, z = zero(i) && lp > 0.98; const col = z ? GREY : barCol; const yT = h >= 0 ? base - h : base;
          return (<g key={i}>
            <rect x={bx(i) - 28} y={yT} width={56} height={Math.max(2, Math.abs(h))} fill={col} stroke={INK} strokeWidth={2.5} opacity={z ? 0.5 : 0.95} />
            <text x={bx(i)} y={h >= 0 ? base - h - 12 : base - h + 34} fontSize={26} fontFamily={MONO} fontWeight={600} textAnchor="middle" fill={z ? ORG : INK}>{z ? "0.00" : v.toFixed(2)}</text>
            <text x={bx(i)} y={1128} fontSize={34} fontFamily={MATH} fontStyle="italic" textAnchor="middle" fill={INK} opacity={z ? 1 - 0.6 * snap : 1}>w<tspan fontSize={22} dy={8}>{i + 1}</tspan></text>
            {z && snap > 0 && <path d={`M${bx(i) - 22},1104 L${bx(i) + 22},1138 M${bx(i) + 22},1104 L${bx(i) - 22},1138`} stroke={ORG} strokeWidth={4} opacity={win(t, tRem, 0.4)} strokeLinecap="round" />}
          </g>); })}
      </g>
      <Card t={t} a={tRidge} w={820}>
        <g opacity={1 - win(t, tLasso - 0.1, 0.3)}><text x={0} y={18} fontSize={44} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">loss + <tspan fill={ORG}>λ</tspan> · Σ w<tspan fontSize={30} dy={-18}>2</tspan></text></g>
        <g opacity={win(t, tLasso - 0.1, 0.3)}><text x={0} y={18} fontSize={44} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">loss + <tspan fill={GREEN}>λ</tspan> · Σ |w|</text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 5. Ridge shrinks weights; lasso can push them to exactly zero.</FigCap>
    </Scene>); };
cue(at("p5", "flexibility"), "swish"); cue(at("p5", "noise"), "pop"); cue(at("p5", "overfitting", 0, 0.3), "confirm"); cue(at("p5", "Ridge", 0, 1.3), "pop2");
cue(at("p5", "calm"), "swish"); cue(at("p5", "weights", 0), "click"); cue(at("p5", "Lasso"), "click"); cue(at("p5", "pushes"), "swish"); cue(at("p5", "zero"), "snap");
cue(at("p5", "zero", 0, 0.05), "impact"); cue(at("p5", "removes"), "snap");

// ================= SCENE 6: logistic regression =================
const fy6 = (y: number) => 1090 - 600 * y;
const sig = (x: number) => 1 / (1 + Math.exp(-(x - 3) * 1.6));
const NOT = [0.4, 0.9, 1.3, 1.8, 2.2, 2.6], SPAM = [3.4, 3.8, 4.3, 4.7, 5.2, 5.6];
const S6: React.FC<{ t: number }> = ({ t }) => {
  const id = "p6"; const T = (w: string, n = 0) => at(id, w, n);
  const tEmail = T("email"), tSpam = T("spam"), tW = T("weighted"), tS = T("S"), tSig = T("sigmoid"), tRes = T("result"), tProb = T("probability"), tZero = T("zero"), tOne = T("one");
  const probe = win(t, tRes, 0.9); const px = lerp(1.2, 4.0, probe);
  const tw = win(t, tSig - 0.1, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 6 · FROM NUMBERS TO ODDS" title="Logistic Regression" />
      <Axes t={t} a={cs(id)} fast fy={fy6} xt={[]} yt={[0.5, 1]} ytxt={(v) => String(v)} xl="weighted sum" yl="probability" />
      <Txt x={GX(0) - 22} y={fy6(0) + 9} size={26} anchor="end" color={INK} op={1 + 0 * win(t, tZero, 0.3)}>0</Txt>
      {/* highlight 0 and 1 */}
      <circle cx={GX(0)} cy={fy6(0)} r={24 * (1 - win(t, tZero + 0.5, 0.4)) + 0.01} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tZero, 0.2) * (1 - win(t, tZero + 0.6, 0.3))} />
      <circle cx={GX(0)} cy={fy6(1)} r={24} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tOne, 0.2) * (1 - win(t, tOne + 0.8, 0.3))} />
      {NOT.map((x, i) => <Dot key={"n" + i} x={GX(x)} y={fy6(0)} p={(t - (tEmail + i * 0.1)) / 0.3} r={13} fill={PAPER} stroke={GREEN} sw={5} />)}
      {SPAM.map((x, i) => <Dot key={"s" + i} x={GX(x)} y={fy6(1)} p={(t - (tEmail + 0.2 + i * 0.1)) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />)}
      <Note t={t} a={tSpam} x={GX(4.6)} y={fy6(1) - 40} size={44} color={ORG} rot={-3}>spam</Note>
      <Note t={t} a={tSpam + 0.2} x={GX(1.0)} y={fy6(0) - 110} size={44} color={GREEN} rot={-3}>not spam</Note>
      <Draw d={curve(sig, 0, 6.2, 120, GX, fy6)} p={win(t, tS, 1.6)} color={ORG} w={8} />
      <Note t={t} a={tSig} x={GX(1.2)} y={fy6(0.55)} size={46} color={INK} rot={-5}>sigmoid</Note>
      {/* threshold */}
      <Draw d={seg(0, 0.5, 6.2, 0.5, GX, fy6)} p={win(t, tProb, 0.7)} color={GREY} w={3.5} dash="12 9" />
      <Note t={t} a={tProb + 0.4} x={GX(6.1)} y={fy6(0.5) + 46} anchor="end" size={40} color={GREEN} rot={-2}>threshold 0.5</Note>
      {probe > 0 && probe < 1.01 && <g opacity={win(t, tRes, 0.2)}><Dot x={GX(px)} y={fy6(sig(px))} p={1} r={13} fill={INK} /><Txt x={GX(px) + 24} y={fy6(sig(px)) - 20} size={28} anchor="start" w={600}>p = {sig(px).toFixed(2)}</Txt></g>}
      <Card t={t} a={tW - 0.1} w={860}>
        <g opacity={1 - tw}><text x={0} y={20} fontSize={56} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle"><tspan fill={GREEN}>z</tspan> = <tspan fill={ORG}>w</tspan>x + <tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={tw}><text x={0} y={20} fontSize={52} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">p = 1 / (1 + e<tspan fontSize={34} dy={-22}>-z</tspan><tspan dy={22}>)</tspan></text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 6. The S-shaped curve squeezes any number into a probability from 0 to 1.</FigCap>
    </Scene>); };
cue(at("p6", "email"), "pop"); cue(at("p6", "email", 0, -0.35), "pop2"); cue(at("p6", "spam"), "click"); cue(at("p6", "weighted"), "click");
cue(at("p6", "S"), "swish"); cue(at("p6", "sigmoid"), "snap"); cue(at("p6", "result"), "pop2"); cue(at("p6", "probability"), "pop"); cue(at("p6", "zero"), "click"); cue(at("p6", "one"), "click");

// ================= SCENE 7: trees and forests =================
const Leaf: React.FC<{ x: number; y: number; p: number; label: string; hot?: boolean }> = ({ x, y, p, label, hot }) => {
  const s = back(p); if (s <= 0) return null;
  return (<g transform={`translate(${x},${y}) scale(${s})`}>
    <path d="M0,-44 C52,-38 52,38 0,48 C-52,38 -52,-38 0,-44 Z" fill={GREEN} stroke={INK} strokeWidth={3} />
    <path d="M0,-34 L0,40" stroke={PAPER} strokeWidth={1.8} opacity={0.6} />
    <text x={0} y={9} fontSize={28} fontFamily={MONO} fontWeight={600} fill={PAPER2} textAnchor="middle">{label}</text>
    {hot && <path d="M0,-44 C52,-38 52,38 0,48 C-52,38 -52,-38 0,-44 Z" fill="none" stroke={ORG} strokeWidth={6} />}
  </g>); };
const QBox: React.FC<{ x: number; y: number; p: number; label: string }> = ({ x, y, p, label }) => {
  const s = back(p); if (s <= 0) return null;
  return (<g transform={`translate(${x},${y}) scale(${s})`}><rect x={-140} y={-38} width={280} height={76} fill={PAPER2} stroke={INK} strokeWidth={3} />
    <rect x={-132} y={-30} width={264} height={60} fill="none" stroke={INK} strokeWidth={1} opacity={0.5} />
    <text x={0} y={10} fontSize={30} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle">{label}</text></g>); };
const FOREST = [{ v: 232 }, { v: 245 }, { v: 228 }, { v: 251 }, { v: 239 }]; const FMEAN = Math.round(FOREST.reduce((s, q) => s + q.v, 0) / FOREST.length);
const MiniTree: React.FC<{ cx: number; y0: number; p: number; v: number; hot: number }> = ({ cx, y0, p, v, hot }) => {
  if (p <= 0) return null; const o = cl(p * 2);
  const nodes: [number, number][] = [[cx, y0], [cx - 46, y0 + 70], [cx + 46, y0 + 70], [cx - 80, y0 + 140], [cx - 14, y0 + 140]];
  const edges = [[0, 1], [0, 2], [1, 3], [1, 4]];
  return (<g opacity={o}>
    {edges.map(([a, b], i) => <path key={i} d={`M${nodes[a][0]},${nodes[a][1]} L${nodes[b][0]},${nodes[b][1]}`} stroke={INK} strokeWidth={3} />)}
    {nodes.slice(0, 3).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} />)}
    {[nodes[2], nodes[3], nodes[4]].map(([x, y], i) => <path key={"l" + i} transform={`translate(${x},${y + 8})`} d="M0,-14 C16,-12 16,12 0,16 C-16,12 -16,-12 0,-14 Z" fill={i === 2 ? (hot > 0 ? ORG : GREEN) : GREEN} stroke={INK} strokeWidth={2} />)}
    <text x={cx - 14} y={y0 + 200} fontSize={28} fontFamily={MONO} fontWeight={600} fill={ORG} textAnchor="middle" opacity={hot}>${v}k</text>
  </g>); };
const S7: React.FC<{ t: number }> = ({ t }) => {
  const id = "p7"; const T = (w: string, n = 0) => at(id, w, n);
  const tTree = T("tree", 0), tSplit = T("splits"), tQ = T("questions"), tBig = T("bigger"), tEach = T("Each"), tGroup = T("group"), tPred = T("prediction"), tForest = T("forest"), tMany = T("many"), tAvg = T("averages"), tSteady = T("steadier");
  const treeO = 1 - win(t, tForest - 0.25, 0.3);
  const P = (a: number) => (t - a) / 0.35;
  const trav = win(t, tEach, 1.3); // marker travels root -> left -> leaf
  const mx = trav < 0.5 ? lerp(540, 300, trav * 2) : lerp(300, 170, (trav - 0.5) * 2), my = trav < 0.5 ? lerp(585, 682, trav * 2) : lerp(682, 900, (trav - 0.5) * 2);
  const fa = (i: number) => (t - (tMany + 0.1 + i * 0.22)) / 0.4;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="FIG. 7 · TREES AND FORESTS" title="Decision Trees & Forests" />
      <g opacity={treeO}>
        {[[540, 540, 300, 720], [540, 540, 780, 920], [300, 720, 170, 920], [300, 720, 430, 920]].map(([x0, y0, x1, y1], i) => <Draw key={i} d={`M${x0},${y0 + 38} C${x0},${(y0 + y1) / 2} ${x1},${(y0 + y1) / 2 - 40} ${x1},${y1 - (i === 1 ? 50 : i > 1 ? 48 : 38)}`} p={win(t, [tSplit, tSplit + 0.2, tBig + 0.4, tBig + 0.6][i], 0.5)} color={INK} w={4} />)}
        <QBox x={540} y={540} p={P(tSplit)} label="size > 3 ?" />
        <QBox x={300} y={720} p={P(tBig + 0.3)} label="bedrooms > 2 ?" />
        <Note t={t} a={tQ} x={420} y={600} size={36} color={ORG} rot={-8}>no</Note><Note t={t} a={tQ} x={690} y={600} size={36} color={GREEN} rot={8}>yes</Note>
        <Leaf x={780} y={940} p={P(tGroup - 0.6)} label="$410k" /><Leaf x={170} y={940} p={P(tGroup - 0.3)} label="$180k" hot={t > tPred} /><Leaf x={430} y={940} p={P(tGroup)} label="$260k" />
        <Note t={t} a={tGroup} x={300} y={810} size={34} color={ORG} rot={-8}>no</Note><Note t={t} a={tGroup} x={450} y={810} size={34} color={GREEN} rot={8}>yes</Note>
        {trav > 0 && trav < 1 && <circle cx={mx} cy={my} r={16} fill={ORG} stroke={INK} strokeWidth={3} />}
        <Note t={t} a={tPred} x={170} y={1040} size={40} color={ORG} rot={-3}>prediction = $180k</Note>
      </g>
      {/* forest */}
      {FOREST.map((q, i) => <MiniTree key={i} cx={190 + i * 175} y0={520} p={fa(i)} v={q.v} hot={win(t, tMany + 0.5 + i * 0.22, 0.4)} />)}
      {FOREST.map((q, i) => <Draw key={"a" + i} d={`M${176 + i * 175},760 C${176 + i * 175},840 540,830 540,890`} p={win(t, tAvg + i * 0.1, 0.6)} color={GREY} w={3} dash="9 7" />)}
      {t > tAvg - 0.1 && (<g transform={`translate(540,940) scale(${back((t - tAvg - 0.4) / 0.4)})`}><rect x={-230} y={-48} width={460} height={96} fill={PAPER2} stroke={INK} strokeWidth={3} />
        <text x={0} y={12} fontSize={36} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle">average = <tspan fill={ORG}>${FMEAN}k</tspan></text></g>)}
      <Note t={t} a={tSteady} x={540} y={1070} size={44} color={GREEN} rot={-3}>steadier than one tree</Note>
      <FigCap id={id} t={t}>Fig. 7. A forest averages many trees, so one odd tree matters less.</FigCap>
    </Scene>); };
cue(at("p7", "splits"), "pop"); cue(at("p7", "questions"), "pop2"); cue(at("p7", "bigger"), "click"); cue(at("p7", "group", 0, 0.6), "pop"); cue(at("p7", "group"), "pop2");
cue(at("p7", "Each"), "swish"); cue(at("p7", "prediction"), "snap"); cue(at("p7", "many"), "pop"); for (let i = 1; i < 5; i++) cue(at("p7", "many") + 0.1 + i * 0.22 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("p7", "averages"), "swish"); cue(at("p7", "averages", 0, -0.4), "snap"); cue(at("p7", "steadier"), "click");

// ================= SCENE 8: the big picture =================
const Mini: React.FC<{ k: number }> = ({ k }) => {
  const st = { fill: "none", stroke: INK, strokeWidth: 3.5, strokeLinecap: "round" as const };
  if (k === 0) return <g><path d="M-120,50 L120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-90, 40], [-50, 0], [-10, 20], [30, -30], [70, -10], [100, -50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={INK} />)}</g>;
  if (k === 1) return <g><polygon points="-110,40 70,20 120,-30 -60,-10" fill={GOLD} opacity={0.4} stroke={GREEN} strokeWidth={3.5} />{[[-60, 10], [0, -20], [60, -5], [20, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={INK} />)}</g>;
  if (k === 2) return <g><path d="M-120,40 C-60,-60 20,-60 120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-100, 20], [-60, -20], [-10, -40], [40, -50], [90, -52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={INK} />)}</g>;
  if (k === 3) return <g>{[[-90, 40, GOLD], [-45, 20, ORG], [0, 36, ORG], [45, 0, GREEN], [90, 0, GREEN]].map(([x, h, c], i) => <rect key={i} x={(x as number) - 14} y={50 - (h as number) * 1.3 - (i > 2 ? 0 : 0)} width={28} height={(h as number) * 1.3} fill={c as string} stroke={INK} strokeWidth={2.5} opacity={i > 2 ? 0.3 : 1} />)}<path d="M-120,50 L120,50" {...st} /></g>;
  if (k === 4) return <g><path d={Array.from({ length: 50 }, (_, i) => { const x = -120 + i * 4.9; const y = 40 - 90 / (1 + Math.exp(-(x / 22))); return (i ? "L" : "M") + x + "," + y; }).join("")} {...st} stroke={ORG} strokeWidth={5} /><path d="M-120,-5 L120,-5" {...st} strokeDasharray="8 7" strokeWidth={2} /></g>;
  return <g><path d="M0,-50 L-50,0 M0,-50 L50,0 M-50,0 L-80,40 M-50,0 L-20,40" {...st} /><circle cx={0} cy={-50} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} /><circle cx={-50} cy={0} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} />{[[50, 0], [-80, 40], [-20, 40]].map(([x, y], i) => <path key={i} transform={`translate(${x},${y})`} d="M0,-14 C16,-12 16,12 0,16 C-16,12 -16,-12 0,-14 Z" fill={GREEN} stroke={INK} strokeWidth={2} />)}</g>;
};
const CARDS = ["line", "plane", "curve", "ridge · lasso", "sigmoid", "trees"];
const S8: React.FC<{ t: number }> = ({ t }) => {
  const id = "p8"; const T = (w: string, n = 0) => at(id, w, n);
  const tDiff = T("Different"), tLearn = T("Learn"), tPred = T("predict"), tAnd = T("And"), tTwo = T("two"), tNum = T("numbers"), tM = T("m", 0), tB = T("b");
  const out = win(t, tAnd - 0.1, 0.6);
  const ep = back((t - (tAnd + 0.35)) / 0.6); const mS = 1 + 0.5 * Math.sin(cl((t - tM) / 0.6) * Math.PI), bS = 1 + 0.5 * Math.sin(cl((t - tB) / 0.6) * Math.PI);
  return (
    <Scene id={id} t={t} last>
      <Head id={id} t={t} fig="FIG. 8 · THE WHOLE FAMILY" title="Many Models, One Goal" />
      <g opacity={1 - out}>
        {CARDS.map((c, i) => { const col = i % 2, row = Math.floor(i / 2); const x = 100 + col * 480, y = 430 + row * 265; const p = back((t - (tDiff + 0.35 + i * 0.22)) / 0.4);
          const hi = win(t, tLearn + i * 0.3, 0.25) * (1 - win(t, tLearn + i * 0.3 + 0.35, 0.3));
          return p <= 0 ? null : (<g key={i} transform={`translate(${x + 200},${y + 100}) scale(${p})`}>
            <rect x={-200} y={-100} width={400} height={220} fill={PAPER2} stroke={hi > 0.3 ? ORG : INK} strokeWidth={hi > 0.3 ? 5 : 3} />
            <rect x={-192} y={-92} width={384} height={204} fill="none" stroke={INK} strokeWidth={1} opacity={0.4} />
            <g transform="translate(0,-10)"><Mini k={i} /></g>
            <text x={0} y={100} fontSize={24} fontFamily={MONO} fontWeight={600} fill={GREY} textAnchor="middle" letterSpacing={2}>{c.toUpperCase()}</text></g>); })}
      </g>
      <g opacity={ep > 0 ? 1 : 0}>
        <g transform={`translate(540,800) scale(${ep * 1.0})`}>
          <rect x={-420} y={-130} width={840} height={260} fill={PAPER2} stroke={INK} strokeWidth={4} />
          <rect x={-408} y={-118} width={816} height={236} fill="none" stroke={INK} strokeWidth={1.5} opacity={0.5} />
          <text x={0} y={34} fontSize={130} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={win(t, tM, 0.2) > 0.01 ? ORG : INK} fontSize={130 * mS}>m</tspan>x + <tspan fill={win(t, tB, 0.2) > 0.01 ? GREEN : INK} fontSize={130 * bS}>b</tspan></text>
        </g>
        <Note t={t} a={tNum} x={540} y={1010} size={48} color={ORG} rot={-3}>two numbers: m and b</Note>
      </g>
      <FigCap id={id} t={t}>Fig. 8. Every model here learns patterns from data to predict something new.</FigCap>
    </Scene>); };
cue(at("p8", "Different"), "pop"); for (let i = 1; i < 6; i++) cue(at("p8", "Different") + 0.35 + i * 0.22 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("p8", "Learn"), "tick"); cue(at("p8", "predict"), "swish"); cue(at("p8", "And"), "swish"); cue(at("p8", "two"), "pop3"); cue(at("p8", "m", 0), "impact"); cue(at("p8", "b"), "impact");

// ================= MAIN =================
export const Reg4Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg4"));
  React.useEffect(() => {
    const f = (fam: string, file: string, weight: string, style = "normal") => new FontFace(fam, `url(${staticFile(`dt_reg4/fonts/${file}`)}) format("woff2")`, { weight, style });
    Promise.all([f(PF, "playfair-display-latin-700-normal.woff2", "700"), f(PF, "playfair-display-latin-800-normal.woff2", "800"),
      f(MONO, "ibm-plex-mono-latin-400-normal.woff2", "400"), f(MONO, "ibm-plex-mono-latin-500-normal.woff2", "500"), f(MONO, "ibm-plex-mono-latin-600-normal.woff2", "600"),
      f(SANS, "ibm-plex-sans-latin-500-normal.woff2", "500"), f(SANS, "ibm-plex-sans-latin-600-normal.woff2", "600"), f(SANS, "ibm-plex-sans-latin-700-normal.woff2", "700"),
      f(HAND, "caveat-latin-700-normal.woff2", "700"), f(MATH, "stix-two-text-latin-400-normal.woff2", "400"), f(MATH, "stix-two-text-latin-400-italic.woff2", "400", "italic"), f(MATH, "stix-two-text-latin-700-normal.woff2", "700")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame(); const t = frame / 30;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Audio src={staticFile("dt_reg4/voice.wav")} />
      <Audio src={staticFile("dt_reg4/music.mp3")} volume={(f) => 0.045 * Math.min(1, f / 45) * Math.min(1, (REG4_TOTAL - f) / 90)} />
      {CUES.map((c, i) => { const [file, vol, off] = SFX[c.k]; return (
        <Sequence key={i} from={Math.max(0, Math.round((c.t - off) * 30))} durationInFrames={75}><Audio src={staticFile(`dt_reg4/sfx/${file}`)} volume={vol} /></Sequence>); })}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <image href={staticFile("dt_reg4/paper.png")} x={0} y={0} width={1080} height={1920} preserveAspectRatio="xMidYMid slice" />
        <Grid /><Frame />
        <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} />
        <Captions t={t} />
      </svg>
    </AbsoluteFill>
  );
};
