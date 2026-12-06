import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio, Sequence, Img } from "remotion";
import plan from "../../public/dt_reg6/plan.json";
import { rng, polyfit, peval, gradientDescent, olsRidge, lasso, spline, gauss } from "./ml";

export const REG6_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const PAPER = "#F6E9D6", CARDF = "#FBF3E3", PARCH = "#E2C9A4", OLIVE = "#7A8B5B", GREEN = "#25402F", ORG = "#B0553C", GOLD = "#C2A046", SEPIA = "#8B6A4F", INK = "#3A3A37", GREY = SEPIA, PAPER2 = CARDF;
const CORM = "CormR6", EBG = "EbgR6", HAND = "CaveatR6";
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
const at = (id: string, word: string, nth = 0, lead = 0.12) => {
  const w = nrm(word); let k = 0;
  for (const t of TOK) if (t.clip === id && nrm(t.w) === w) { if (k === nth) return Math.max(cs(id), t.t0 - lead); k++; }
  throw new Error("word not found " + id + " " + word + " " + nth);
};

const SFX: Record<string, [string, number, number]> = {
  appear: ["appear.mp3", 0.16, 0.001],
  click: ["click.mp3", 0.61, 0.029],
  compass: ["compass.mp3", 0.56, 0],
  confirm: ["confirm.mp3", 0.32, 0.0],
  draw: ["draw.mp3", 0.32, 0.005],
  impact: ["impact.mp3", 0.47, 0.003],
  pop: ["pop.mp3", 0.97, 0.063],
  shimmer: ["shimmer.mp3", 0.69, 0.0],
  snap: ["snap.mp3", 1.0, 0.092],
  stamp: ["stamp.mp3", 0.27, 0.104],
  step: ["step.mp3", 0.9, 0.03],
  swish: ["swish.mp3", 0.09, 0.0],
  tick: ["tick.mp3", 0.08, 0.054],
};
const CUES: { t: number; k: string }[] = [];
const cue = (t: number, k: string) => { CUES.push({ t, k }); };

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

// ---------------- shared graph geometry ----------------
const PX = (x: number) => 170 + 170 * x, PY = (p: number) => 980 - 1.3 * p;
const SZ = [1, 2, 3], PERFECT = [150, 250, 350], REAL = [120, 260, 330];
const GDP = gradientDescent(SZ, REAL, 100, 50, 0.05, 1000);
const mseOf = (m: number, b: number) => SZ.reduce((s, x, i) => s + Math.pow(REAL[i] - (m * x + b), 2), 0) / 3;
const LS = (x0: number, x1: number, m: number, b: number) => seg(x0, m * x0 + b, x1, m * x1 + b, PX, PY);

// key times (seconds)
const T6 = {
  take: at("r1", "Take"), bigger: at("r1", "bigger"), higher: at("r1", "higher"),
  graph: at("r2", "graph"), sizeL: at("r2", "size", 0), priceL: at("r2", "price", 0), f0: at("r2", "fifty", 0), f1: at("r2", "fifty", 1), f2: at("r2", "fifty", 2), conn: at("r2", "Connect"), perf: at("r2", "perfectly"),
  two: at("r3", "two"), ext: at("r3", "Extend"), b50: at("r3", "fifty", 0), inter: at("r3", "intercept"), right: at("r3", "right"), incr: at("r3", "increases"), h100: at("r3", "hundred", 0), slope: at("r3", "slope"),
  comb: at("r4", "Combine"), example: at("r4", "example"), four: at("r4", "four", 0), four2: at("r4", "four", 1), t450: at("r4", "fifty", 1), simple: at("r4", "Simple"),
  but5: at("r5", "But"), t20: at("r5", "twenty"), t60: at("r5", "sixty"), t30: at("r5", "thirty"), scat: at("r5", "scattered"), str: at("r5", "straight"), all5: at("r5", "all"), so5: at("r5", "So"), best: at("r5", "bestfitting"),
  but6: at("r6", "But"), diff: at("r6", "difference"), errs: at("r6", "errors"), pos: at("r6", "positive"), neg: at("r6", "negative"), canc: at("r6", "cancelling"), sq: at("r6", "square"), avg: at("r6", "average"), mean: at("r6", "Mean"), s467: at("r6", "sixty"),
  chg: at("r7", "change"), t104: at("r7", "four"), t30b: at("r7", "thirty"), t275: at("r7", "seventy"), fit7: at("r7", "better"), gue: at("r7", "guessing"), grad: at("r7", "gradient"),
  chk: at("r8", "checks"), adj: at("r8", "adjusts"), rep: at("r8", "repeats"), min: at("r8", "minimum"), appr: at("r8", "approximately"), five: at("r8", "five"), seven: at("r8", "seven"), train: at("r8", "training"),
  pred9: at("r9", "predictions"), size9: at("r9", "size"), nine: at("r9", "nine"),
  learn: at("r10", "Learn"), pat: at("r10", "pattern"), repr: at("r10", "represent"), eq10: at("r10", "equation", 1), newp: at("r10", "new"), pred10: at("r10", "predictions"), reg10: at("r10", "regression"),
};
const GD_A = T6.adj, GD_B = T6.min + 0.3;
const mbAt = (t: number) => {
  let m = 100, b = 50;
  const jump = win(t, T6.t104, 0.8), back0 = win(t, T6.grad, 0.4);
  const gdp = win(t, GD_A, GD_B - GD_A), idx = Math.round(1000 * (1 - Math.pow(1 - gdp, 2.4)));
  if (t >= GD_A && gdp > 0) { m = GDP[idx].m; b = GDP[idx].b; }
  else if (t >= T6.grad) { m = lerp(104, 100, back0); b = lerp(30, 50, back0); }
  else if (t >= T6.t104) { m = lerp(100, 104, jump); b = lerp(50, 30, jump); }
  return { m, b, gdp, idx };
};

// ---------------- the live compass ----------------
const SWINGS = [0.9, ...["r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10"].map((c) => cs(c)), T6.grad];
const Compass: React.FC<{ t: number }> = ({ t }) => {
  const shr = 1;
  const ap = back((t - (T6.take - 0.3)) / 0.7);
  const x = lerp(540, 902, shr), y = lerp(800, 205, shr), sc = lerp(1.75, 0.74, shr) * Math.max(0.001, ap);
  let idle = 0; for (const e of SWINGS) if (t >= e) idle += 34 * Math.exp(-(t - e) * 1.4) * Math.sin((t - e) * 8.2);
  idle += 2.2 * Math.sin(t * 2.3) + 1.2 * Math.sin(t * 5.7);
  const { m } = mbAt(t);
  const bear = 90 - Math.atan((m * 1.3) / 170) * 180 / Math.PI;
  const mix = win(t, T6.conn + 0.9, 1.1);
  const ang = lerp(idle, bear + 1.6 * Math.sin(t * 4.1), mix);
  const slopeShow = win(t, T6.slope, 0.4);
  const q = (t * 0.9) % 1;
  const oa = t * 1.1;
  const R = 128;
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
    {slopeShow > 0.01 && <text y={R + 46} fontSize={34} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle" opacity={slopeShow}>m = {m.toFixed(1)}</text>}
  </g>); };

// ---------------- the graph scene (r1 to r10) ----------------
const hp = (s: number) => ({
  body: `M${-50 * s},0 L${-50 * s},${-70 * s} L${50 * s},${-70 * s} L${50 * s},0 Z`, roof: `M${-64 * s},${-70 * s} L0,${-124 * s} L${64 * s},${-70 * s}`,
  door: `M${-12 * s},0 L${-12 * s},${-36 * s} L${12 * s},${-36 * s} L${12 * s},0`, win: `M${24 * s},${-54 * s} h${20 * s} v${20 * s} h${-20 * s} Z`, chim: `M${30 * s},${-104 * s} v${-22 * s} h${16 * s} v${40 * s}`,
});
const House: React.FC<{ x: number; y: number; s: number; t: number; a: number; tag: string; tagA: number }> = ({ x, y, s, t, a, tag, tagA }) => {
  const d = hp(s), p = (u: number, v: number) => cl((win(t, a, 1.1) - u) / (v - u));
  return (<g transform={`translate(${x},${y})`}>
    <Draw d={d.body} p={p(0, 0.35)} color={INK} w={3.5} /><Draw d={d.roof} p={p(0.3, 0.62)} color={ORG} w={3.5} /><Draw d={d.door} p={p(0.58, 0.78)} color={INK} w={3} />
    <Draw d={d.win} p={p(0.72, 0.9)} color={INK} w={3} /><Draw d={d.chim} p={p(0.86, 1)} color={INK} w={3} />
    <Txt x={0} y={64} size={40} font={CORM} italic w={600} color={GREEN} op={win(t, tagA, 0.4)}>{tag}</Txt></g>); };

const Lin: React.FC<{ t: number }> = ({ t }) => {
  const { m, b, gdp, idx } = mbAt(t);
  const pc = (a: number) => win(t, a, 0.25);
  const mse = mseOf(m, b);
  const houseFade = 1 - win(t, T6.graph - 0.1, 0.5);
  const tF = [T6.f0, T6.f1, T6.f2], real = [T6.t20, T6.t60, T6.t30];
  const lp1 = win(t, T6.conn, 1.6);
  const inR2 = t < T6.ext - 0.2; const x0draw = inR2 ? 0.7 : 0;
  const backDash = win(t, T6.ext, 1.2), fwd = win(t, T6.four - 0.2, 0.7);
  const x1 = Math.min(3.35 + fwd * 0.8, 4.15);
  const perfOp = t < T6.t20 - 0.3 ? 1 : lerp(1, 0.28, win(t, T6.t20 - 0.3, 0.4));
  const pred = SZ.map((x) => m * x + b), errs = REAL.map((r, i) => r - pred[i]);
  const showErr = t >= T6.diff - 0.1 && t < T6.chg; const sqA = win(t, T6.sq, 0.7);
  const tE = [T6.errs, T6.pos, T6.neg];
  const eqA = win(t, T6.comb, 0.3) * (1 - win(t, T6.example - 0.1, 0.3));
  const eqB = win(t, T6.example - 0.1, 0.3) * (1 - win(t, T6.sq - 0.1, 0.3));
  const eqC = win(t, T6.sq - 0.1, 0.3) * (1 - win(t, cs("r7") - 0.1, 0.3));
  const eqD = win(t, cs("r7") - 0.1, 0.3);
  const hudA = win(t, T6.chk, 0.4) * (1 - win(t, cs("r9") + 0.2, 0.4));
  const fnl = win(t, T6.min + 0.4, 0.3);
  const lossPts = (() => { const n = Math.min(idx, 1000); let d = ""; for (let i = 0; i <= n; i += 10) { const x = 730 + (i / 1000) * 230, y = 738 - ((GDP[i].loss - 265) / 215) * 80; d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); } return d; })();
  const nx = 2.5, ny = 105 * nx + 26.67;
  const fin = win(t, T6.learn, 0.4);
  const ring = (a: number) => { const p = (t - a) / 0.9; return p > 0 && p < 1 ? { r: 18 + p * 30, o: (1 - p) * 0.8 } : null; };
  return (
    <g>
      <g opacity={houseFade}>
        <House x={250} y={640} s={0.8} t={t} a={T6.take} tag="$" tagA={T6.take + 0.9} />
        <House x={540} y={640} s={1.15} t={t} a={T6.bigger - 0.3} tag="$$" tagA={T6.bigger + 0.6} />
        <House x={830} y={640} s={1.6} t={t} a={T6.bigger + 0.5} tag="$$$" tagA={T6.higher} />
        <Note t={t} a={T6.higher + 0.4} x={540} y={800} size={50} color={ORG} rot={-2}>bigger house, higher price</Note>
      </g>
      <Axes t={t} a={T6.graph} fx={PX} fy={PY} xt={[1, 2, 3, 4]} yt={[100, 200, 300, 400, 500]} xl="size" yl="price ($ thousands)" xlA={T6.sizeL} ylA={T6.priceL} xmax={4.6} />
      {SZ.map((x, i) => <g key={"p" + i} opacity={perfOp}><Dot x={PX(x)} y={PY(PERFECT[i])} p={(t - tF[i]) / 0.3} r={12} fill={GREEN} />
        <Txt x={PX(x) - 18} y={PY(PERFECT[i]) - 24} size={30} anchor="end" font={EBG} italic color={SEPIA} op={win(t, tF[i] + 0.2, 0.3) * (t < T6.but5 ? 0.9 : 0)}>({x}, {PERFECT[i]})</Txt></g>)}
      {t >= T6.conn && <Draw d={LS(x0draw, x1, m, b)} p={t < T6.ext ? lp1 : 1} color={ORG} w={6} />}
      {t >= T6.ext && <Draw d={LS(0, 0.7, 100, 50)} p={backDash} color={ORG} w={5} dash="10 8" />}
      <g opacity={1 - win(t, T6.but5 + 0.3, 0.6)}>
        <Dot x={PX(0)} y={PY(50)} p={(t - T6.b50) / 0.3} r={13} fill={OLIVE} stroke={INK} sw={2.5} />
        <Note t={t} a={T6.inter} x={PX(0) + 34} y={PY(50) + 54} anchor="start" size={46} color={GREEN} rot={-2}>b = 50 (intercept)</Note>
        <Draw d={seg(1, 150, 2, 150, PX, PY)} p={win(t, T6.right, 0.5)} color={INK} w={4} /><Txt x={PX(1.5)} y={PY(150) + 38} size={32} italic op={win(t, T6.right + 0.3, 0.3)}>1</Txt>
        <Draw d={seg(2, 150, 2, 250, PX, PY)} p={win(t, T6.incr, 0.6)} color={GREEN} w={4} /><Txt x={PX(2) + 26} y={PY(200) + 10} size={32} italic color={GREEN} anchor="start" op={win(t, T6.h100, 0.3)}>+100</Txt>
        <Note t={t} a={T6.slope} x={PX(0.1)} y={PY(430)} anchor="start" size={46} color={ORG} rot={-3}>slope m = 100 ÷ 1 = 100</Note>
        <Draw d={seg(4, 0, 4, 450, PX, PY)} p={win(t, T6.four, 0.5)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, 450, 4, 450, PX, PY)} p={win(t, T6.four + 0.4, 0.5)} color={SEPIA} w={3} dash="10 8" />
        <Dot x={PX(4)} y={PY(450)} p={(t - T6.four2) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />
        <Note t={t} a={T6.t450} x={PX(4) - 36} y={PY(450) - 38} anchor="end" size={44} color={INK} rot={-3}>exactly 450</Note>
      </g>
      {SZ.map((x, i) => <g key={"r" + i}><Dot x={PX(x)} y={PY(REAL[i])} p={(t - real[i]) / 0.3} r={13} fill={GREEN} stroke={INK} sw={2} />
        <Txt x={PX(x) + 22} y={PY(REAL[i]) + 6} size={30} anchor="start" font={EBG} italic color={GREEN} op={win(t, real[i] + 0.2, 0.3) * (1 - win(t, T6.diff, 0.3))}>{REAL[i]}</Txt></g>)}
      {t > T6.str - 0.2 && t < T6.so5 && [[1, 120, 2, 260], [2, 260, 3, 330], [1, 120, 3, 330]].map((c, i) => { const m1 = (c[3] - c[1]) / (c[2] - c[0]), b1 = c[1] - m1 * c[0]; const o = win(t, T6.str + i * 0.5, 0.25) * (1 - win(t, T6.str + i * 0.5 + 0.45, 0.25)); return <path key={i} d={LS(0.5, 3.6, m1, b1)} stroke={SEPIA} strokeWidth={4} strokeDasharray="8 8" opacity={o * 0.9} fill="none" />; })}
      <g opacity={1 - win(t, T6.but6, 0.4)}>
        <Note t={t} a={T6.all5} x={PX(3.55)} y={PY(120)} size={42} color={SEPIA} rot={-3}>no line hits all three</Note>
        <Note t={t} a={T6.best} x={PX(2.2)} y={PY(430)} size={44} color={GREEN} rot={-3}>the best-fitting line</Note>
      </g>
      {showErr && SZ.map((x, i) => { const o = win(t, T6.diff + i * 0.25, 0.4); return <g key={"e" + i}><path d={seg(x, REAL[i], x, pred[i], PX, PY)} stroke={GOLD} strokeWidth={5} strokeDasharray="8 6" opacity={o} />
        <Txt x={PX(x) - 24} y={PY((REAL[i] + pred[i]) / 2) + 8} size={34} anchor="end" font={EBG} italic color={GOLD} w={500} op={win(t, tE[i], 0.3) * (t < cs("r7") ? 1 : 0)}>{errs[i] > 0 ? "+" : "−"}{Math.abs(Math.round(errs[i]))}</Txt>
        {sqA > 0 && t < cs("r7") && <g opacity={sqA}><rect x={PX(x) + 4} y={Math.min(PY(REAL[i]), PY(pred[i]))} width={Math.abs(PY(REAL[i]) - PY(pred[i]))} height={Math.abs(PY(REAL[i]) - PY(pred[i]))} fill={GOLD} fillOpacity={0.28} stroke={GOLD} strokeWidth={2} />
          <text x={PX(x) + 4 + Math.abs(PY(REAL[i]) - PY(pred[i])) + 10} y={Math.min(PY(REAL[i]), PY(pred[i])) + 30} fontSize={30} fontFamily={EBG} fontStyle="italic" fill={GOLD}>{Math.round(errs[i] * errs[i])}</text></g>}</g>; })}
      <g opacity={(1 - win(t, cs("r7"), 0.4))}>
        <Note t={t} a={T6.canc} x={PX(3.5)} y={PY(180)} size={42} color={SEPIA} rot={-3}>+ and − cancel out</Note>
        <Note t={t} a={T6.mean} x={PX(3.3)} y={PY(60)} size={44} color={ORG} rot={-3}>Mean Squared Error</Note>
      </g>
      {hudA > 0 && (<g opacity={hudA}>
        <rect x={640} y={770} width={330} height={170} fill={CARDF} stroke={INK} strokeWidth={2.2} /><rect x={646} y={776} width={318} height={158} fill="none" stroke={SEPIA} strokeWidth={0.9} />
        <text x={668} y={822} fontSize={34} fontFamily={EBG} fill={ORG} fontStyle="italic">m = {m.toFixed(1)}</text>
        <text x={668} y={866} fontSize={34} fontFamily={EBG} fill={GREEN} fontStyle="italic">b = {b.toFixed(1)}</text>
        <text x={668} y={910} fontSize={34} fontFamily={EBG} fill={INK} fontStyle="italic">error = {mse.toFixed(0)}</text>
        {fnl > 0 && <text x={950} y={910} fontSize={30} fontFamily={EBG} fill={GREEN} textAnchor="end" opacity={fnl} fontStyle="italic">best ✓</text>}
        <line x1={730} y1={740} x2={960} y2={740} stroke={INK} strokeWidth={2} /><line x1={730} y1={740} x2={730} y2={640} stroke={INK} strokeWidth={2} />
        <text x={960} y={762} fontSize={22} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="end">steps</text><text x={736} y={636} fontSize={22} fontFamily={EBG} fontStyle="italic" fill={SEPIA}>error</text>
        {gdp > 0 && <path d={lossPts} fill="none" stroke={ORG} strokeWidth={3.5} />}
      </g>)}
      <Draw d={seg(nx, 0, nx, ny, PX, PY)} p={win(t, T6.size9, 0.6)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, ny, nx, ny, PX, PY)} p={win(t, T6.size9 + 0.5, 0.6)} color={SEPIA} w={3} dash="10 8" />
      <Dot x={PX(nx)} y={PY(ny)} p={(t - (T6.size9 + 1.1)) / 0.3} r={14} fill={ORG} stroke={INK} sw={2.5} />
      <Note t={t} a={T6.nine} x={PX(nx) - 36} y={PY(ny) - 34} anchor="end" size={46} color={GREEN} rot={-3}>≈ 289 thousand</Note>
      {SZ.map((x, i) => { const r = ring(T6.pat + i * 0.12); return r ? <circle key={"rg" + i} cx={PX(x)} cy={PY(REAL[i])} r={r.r} fill="none" stroke={GOLD} strokeWidth={3} opacity={r.o} /> : null; })}
      {(() => { const r = ring(T6.pred10); return r ? <circle cx={PX(nx)} cy={PY(ny)} r={r.r} fill="none" stroke={GOLD} strokeWidth={3} opacity={r.o} /> : null; })()}
      <Stamp t={t} a={T6.reg10 - 0.1} x={780} y={820} lines={["LINEAR", "REGRESSION"]} />
      <Card t={t} a={T6.comb - 0.2}>
        <g opacity={eqA}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(at("r4", "y", 0))}>y</tspan><tspan fillOpacity={pc(at("r4", "equals", 0))}> = </tspan><tspan fill={ORG} fillOpacity={pc(at("r4", "m", 0))}>m</tspan>
          <tspan fillOpacity={pc(at("r4", "x", 0))}>x</tspan><tspan fillOpacity={pc(at("r4", "plus", 0))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(at("r4", "b", 0))}>b</tspan></text></g>
        <g opacity={eqB}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(at("r4", "price", 0))}>price</tspan><tspan fillOpacity={pc(at("r4", "equals", 1))}> = </tspan><tspan fill={ORG} fillOpacity={pc(at("r4", "hundred", 0))}>100</tspan>
          <tspan fillOpacity={pc(at("r4", "times", 0))}> × size</tspan><tspan fillOpacity={pc(at("r4", "plus", 1))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(at("r4", "fifty", 0))}>50</tspan></text></g>
        <g opacity={eqC}><text x={0} y={20} fontSize={46} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(T6.sq)}>error = (900 + 100 + 400) ÷ 3</tspan><tspan fill={ORG} fillOpacity={pc(T6.s467)}> ≈ 467</tspan></text></g>
        <g opacity={eqD}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          price = <tspan fill={ORG}>{m.toFixed(0)}</tspan> × size + <tspan fill={GREEN}>{b.toFixed(0)}</tspan></text></g>
        {fin > 0 && (() => { const g = win(t, T6.eq10, 0.3) * (1 - win(t, T6.eq10 + 1.2, 0.4)); return g > 0.02 ? <rect x={-430} y={-44} width={860} height={88} fill="none" stroke={GOLD} strokeWidth={6} opacity={g} /> : null; })()}
      </Card>
    </g>); };

// ---------------- headings per page ----------------
const Heads: React.FC<{ t: number }> = ({ t }) => (<g>
  <Scene id="r1" t={t} end="r2"><Head id="r1" t={t} fig="PLATE I · HOUSES AND PRICES" title="Linear Regression" /></Scene>
  <Scene id="r3" t={t} end="r4"><Head id="r3" t={t} fig="PLATE II · THE EQUATION OF A LINE" title="Intercept and Slope" /></Scene>
  <Scene id="r5" t={t}><Head id="r5" t={t} fig="PLATE III · REAL DATA IS MESSY" title="The Best-Fitting Line" /></Scene>
  <Scene id="r6" t={t}><Head id="r6" t={t} fig="PLATE IV · HOW WRONG IS THE LINE?" title="Measuring the Error" /></Scene>
  <Scene id="r7" t={t} end="r8"><Head id="r7" t={t} fig="PLATE V · LEARNING" title="Gradient Descent" /></Scene>
  <Scene id="r9" t={t} last><Head id="r9" t={t} fig="PLATE VI · PREDICTING" title="Linear Regression" /></Scene></g>);

// ---------------- sound cues ----------------
const C = cue;
C(0.1, "appear"); C(T6.take - 0.3, "swish");
C(T6.take, "draw"); C(T6.bigger - 0.3, "draw"); C(T6.bigger + 0.5, "draw"); C(T6.higher + 0.4, "pop");
C(T6.graph, "draw"); C(T6.sizeL, "click"); C(T6.priceL, "click"); C(T6.f0, "pop"); C(T6.f1, "pop"); C(T6.f2, "pop"); C(T6.conn, "draw"); C(T6.perf, "snap");
C(T6.two, "pop"); C(T6.ext, "draw"); C(T6.b50, "snap"); C(T6.inter, "pop"); C(T6.right, "swish"); C(T6.incr, "draw"); C(T6.slope, "pop"); C(T6.conn + 0.9, "compass");
C(T6.comb, "swish"); for (const w of [["y", 0], ["equals", 0], ["m", 0], ["x", 0], ["plus", 0], ["b", 0]] as [string, number][]) C(at("r4", w[0], w[1]), "click");
C(T6.example, "pop"); for (const w of [["price", 0], ["equals", 1], ["hundred", 0], ["times", 0], ["plus", 1], ["fifty", 0]] as [string, number][]) C(at("r4", w[0], w[1]), "click");
C(T6.four, "draw"); C(T6.four2, "pop"); C(T6.t450, "snap"); C(T6.t450, "impact"); C(T6.simple, "confirm");
C(T6.but5, "tick"); C(T6.t20, "pop"); C(T6.t60, "pop"); C(T6.t30, "pop"); C(T6.scat, "shimmer"); C(T6.str, "swish"); C(T6.str + 0.5, "swish"); C(T6.str + 1, "swish"); C(T6.all5, "pop"); C(T6.so5, "pop"); C(T6.best, "snap");
C(T6.but6, "tick"); C(T6.diff, "draw"); for (let i = 0; i < 3; i++) C(T6.diff + i * 0.25, "pop"); C(T6.errs, "click"); C(T6.pos, "click"); C(T6.neg, "click"); C(T6.canc, "pop");
C(T6.sq, "swish"); for (let i = 0; i < 3; i++) C(T6.sq + 0.15 + i * 0.2, "impact"); C(T6.avg, "swish"); C(T6.mean, "pop"); C(T6.s467, "snap"); C(T6.s467 + 0.4, "confirm");
C(T6.chg, "pop"); C(T6.t104, "click"); C(T6.t104, "compass"); C(T6.t30b, "click"); C(T6.t275, "snap"); C(T6.t275 + 0.3, "confirm"); C(T6.fit7, "pop"); C(T6.gue, "tick"); C(T6.gue + 0.5, "tick"); C(T6.gue + 1, "tick"); C(T6.grad, "swish"); C(T6.grad + 0.3, "shimmer");
C(T6.chk, "pop"); C(T6.adj, "step"); C(T6.adj, "compass"); C(T6.rep, "swish"); C(T6.min, "snap"); C(T6.min + 0.3, "confirm"); C(T6.five, "click"); C(T6.seven, "click"); C(T6.train, "stamp");
C(T6.pred9, "swish"); C(T6.size9, "draw"); C(T6.size9 + 0.5, "draw"); C(T6.size9 + 1.1, "pop"); C(T6.nine, "snap"); C(T6.nine, "impact");
C(T6.learn, "pop"); C(T6.pat, "shimmer"); C(T6.repr, "click"); C(T6.eq10, "pop"); C(T6.newp, "pop"); C(T6.pred10, "snap"); C(T6.reg10, "stamp"); C(T6.reg10 + 0.5, "confirm");
for (const c of ["r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10"]) C(cs(c) - 0.05, "tick");

// exported so tooling (scenes.json sfx-track generation) can read the real cue data, not a duplicate copy
export { CUES, SFX };

// ================= MAIN =================
export const Reg6Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg6"));
  React.useEffect(() => {
    const f = (fam: string, file: string, weight: string, style = "normal") => new FontFace(fam, `url(${staticFile(`dt_reg6/fonts/${file}`)}) format("woff2")`, { weight, style });
    Promise.all([f(CORM, "cormorant-garamond-latin-500-italic.woff2", "500", "italic"), f(CORM, "cormorant-garamond-latin-600-italic.woff2", "600", "italic"),
      f(EBG, "eb-garamond-latin-400-normal.woff2", "400"), f(EBG, "eb-garamond-latin-500-normal.woff2", "500"), f(EBG, "eb-garamond-latin-400-italic.woff2", "400", "italic"), f(EBG, "eb-garamond-latin-400-italic.woff2", "500", "italic"),
      f(HAND, "caveat-latin-700-normal.woff2", "700")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame(); const t = frame / 30;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Audio src={staticFile("dt_reg6/voice.wav")} />
      <Audio src={staticFile("dt_reg6/music.mp3")} volume={(f) => 0.04 * Math.min(1, f / 45) * Math.min(1, (REG6_TOTAL - f) / 90)} />
      {CUES.map((c, i) => { const [file, vol, off] = SFX[c.k]; return (
        <Sequence key={i} from={Math.max(0, Math.round((c.t - off) * 30))} durationInFrames={75}><Audio src={staticFile(`dt_reg6/sfx/${file}`)} volume={vol} /></Sequence>); })}
      <Img src={staticFile("dt_reg6/paper.jpg")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0 }}>
        <Frame />
        <Lin t={t} /><Heads t={t} />
        <Captions t={t} />
        <Compass t={t} />
      </svg>
    </AbsoluteFill>
  );
};
