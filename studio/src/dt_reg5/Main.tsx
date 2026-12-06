import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio, Sequence } from "remotion";
import plan from "../../public/dt_reg5/plan.json";
import { rng, polyfit, peval, gradientDescent, olsRidge, lasso, spline, gauss } from "./ml";

export const REG5_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const PAPER = "#F6E9D6", CARDF = "#FBF3E3", PARCH = "#E2C9A4", OLIVE = "#7A8B5B", GREEN = "#25402F", ORG = "#B0553C", GOLD = "#C2A046", SEPIA = "#8B6A4F", INK = "#3A3A37", GREY = SEPIA, PAPER2 = CARDF;
const CORM = "CormR5", EBG = "EbgR5", HAND = "CaveatR5";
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
  pop: ["ui_pop_1.wav", 0.22, 0.005], pop2: ["ui_pop_2.wav", 0.22, 0.048], pop3: ["ui_pop_3.wav", 0.2, 0.03],
  swish: ["swish_fast_1.wav", 0.2, 0.05], click: ["switch_click_1.wav", 0.24, 0.06], snap: ["lock_snap_1.wav", 0.26, 0.135],
  confirm: ["ui_confirm_2.wav", 0.26, 0.15], impact: ["impact_soft_1.wav", 0.32, 0.04], tick: ["tick.wav", 0.12, 0], shimmer: ["reveal_shimmer_1.wav", 0.16, 0.1],
  data: ["data_blips_1.wav", 0.16, 0.02],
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
const Card: React.FC<{ t: number; a: number; y?: number; w?: number; h?: number; children: React.ReactNode }> = ({ t, a, y = 1235, w = 860, h = 88, children }) => {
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
  <Txt x={540} y={1480} size={30} font={EBG} italic color={SEPIA} op={win(t, cs(id) + 0.9, 0.6)} w={400}>{children}</Txt>;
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
  return (<g><rect x={540 - w / 2 + 4} y={1345 - 52} width={w} height={90} fill={INK} opacity={0.14} />
    <rect x={540 - w / 2} y={1345 - 56} width={w} height={90} fill={CARDF} stroke={INK} strokeWidth={2.2} />
    <rect x={540 - w / 2 + 6} y={1345 - 50} width={w - 12} height={78} fill="none" stroke={SEPIA} strokeWidth={0.9} opacity={0.7} />
    <text x={540} y={1345 + 10} fontSize={48} fontWeight={500} fontFamily={EBG} fill={INK} textAnchor="middle">{c.text}</text></g>); };

// ---------- animated compass (top-right signature) ----------
const SWING = CLIPS.map((c) => c.start).concat([at("q5", "Gradient"), at("q3", "But"), at("q8", "flexibility")]);
const Compass: React.FC<{ t: number }> = ({ t }) => {
  let ang = 0; for (const e of SWING) if (t >= e) ang += 38 * Math.exp(-(t - e) * 1.5) * Math.sin((t - e) * 8.5);
  const dial = -t * 3.2;
  return (<g transform="translate(902,150) scale(0.5)">
    <circle r="128" fill={PAPER} stroke={SEPIA} strokeWidth="1.6" />
    <g transform={`rotate(${dial})`}>
      <circle r="122" fill="none" stroke={INK} strokeWidth="2.4" /><circle r="118" fill="none" stroke={INK} strokeWidth="0.8" />
      <circle r="113" fill="none" stroke={SEPIA} strokeWidth="5" strokeDasharray="1.2 8.8" /><circle r="109" fill="none" stroke={INK} strokeWidth="8" strokeDasharray="1.6 40.8" />
      <circle r="102" fill="none" stroke={SEPIA} strokeWidth="0.9" />
      <g fontFamily={EBG} fill={INK} textAnchor="middle" fontSize="17"><text y="-86">N</text><text x="88" y="6">E</text><text y="97">S</text><text x="-88" y="6">W</text></g>
      <g fontFamily={EBG} fill={SEPIA} textAnchor="middle" fontSize="9" fontStyle="italic">
        <text x="62" y="-58" transform="rotate(45 62 -58)">NE</text><text x="62" y="68" transform="rotate(135 62 68)">SE</text><text x="-62" y="68" transform="rotate(225 -62 68)">SW</text><text x="-62" y="-58" transform="rotate(315 -62 -58)">NW</text></g>
    </g>
    <circle r="76" fill="none" stroke={SEPIA} strokeWidth="0.8" strokeDasharray="2 3" />
    <path d="M0 -70L5 -5L70 0L5 5L0 70L-5 5L-70 0L-5 -5Z" transform="rotate(45)" fill={GOLD} fillOpacity={0.25} stroke={SEPIA} strokeWidth="0.9" strokeLinejoin="round" />
    <g stroke={INK} strokeWidth="1" strokeLinejoin="round">
      <path d="M0 -98L9 -9L98 0L9 9L0 98L-9 9L-98 0L-9 -9Z" fill={PAPER} />
      <path d="M0 -98L9 -9L0 0Z" fill={ORG} /><path d="M0 -98L-9 -9L0 0Z" fill={ORG} fillOpacity={0.45} />
      <path d="M98 0L9 9L0 0Z" fill={OLIVE} fillOpacity={0.6} /><path d="M98 0L9 -9L0 0Z" fill={OLIVE} fillOpacity={0.25} />
      <path d="M0 98L9 9L0 0Z" fill={GREEN} fillOpacity={0.65} /><path d="M0 98L-9 9L0 0Z" fill={GREEN} fillOpacity={0.3} />
      <path d="M-98 0L-9 9L0 0Z" fill={OLIVE} fillOpacity={0.6} /><path d="M-98 0L-9 -9L0 0Z" fill={OLIVE} fillOpacity={0.25} /></g>
    <circle cy={-104} r={3.4} fill={ORG} />
    <g transform={`rotate(${ang})`}><path d="M0 -64L5.5 0L-5.5 0Z" fill={ORG} stroke={INK} strokeWidth="0.9" /><path d="M0 64L5.5 0L-5.5 0Z" fill={GREEN} stroke={INK} strokeWidth="0.9" /></g>
    <circle r="7.5" fill={GOLD} stroke={INK} strokeWidth="1.1" /><circle r="2.6" fill={INK} />
  </g>); };

// ================= LINEAR REGRESSION GROUP (q1 to q5): one persistent graph =================
const PX = (x: number) => 170 + 170 * x, PY = (p: number) => 1100 - 1.3 * p;
const SZ = [1, 2, 3], PERFECT = [150, 250, 350], REAL = [120, 260, 330];
const GDP = gradientDescent(SZ, REAL, 100, 50, 0.05, 1000);
const mseOf = (m: number, b: number) => SZ.reduce((s, x, i) => s + Math.pow(REAL[i] - (m * x + b), 2), 0) / 3;
const LS = (x0: number, x1: number, m: number, b: number) => seg(x0, m * x0 + b, x1, m * x1 + b, PX, PY);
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
  const Q = (q: string, w: string, n = 0) => at(q, w, n);
  const s1 = cs("q1"), e5 = ce("q5"); const vis = Math.min(win(t, s1 - 0.1, 0.3), 1 - win(t, e5 + 0.05, 0.3)); if (vis <= 0) return null;
  // q1
  const tTake = Q("q1", "Take"), tBig = Q("q1", "bigger"), tHigh = Q("q1", "higher"), tGraph = Q("q1", "Graph"), tSizeL = Q("q1", "size", 0), tPriceL = Q("q1", "price", 1), tConn = Q("q1", "Connect");
  const tF = [Q("q1", "fifty", 0), Q("q1", "fifty", 1), Q("q1", "fifty", 2)];
  const houseFade = 1 - win(t, tGraph - 0.1, 0.5);
  // q2
  const tExt = Q("q2", "Extend"), tB50 = Q("q2", "fifty", 0), tInt = Q("q2", "intercept"), tBl = Q("q2", "b", 0), tRight = Q("q2", "right"), tRise = Q("q2", "rises"), tH100 = Q("q2", "hundred", 0), tSlope = Q("q2", "slope"), tSo = Q("q2", "So"), tHere = Q("q2", "Here");
  const tFour = Q("q2", "four", 0), tFour2 = Q("q2", "four", 1), t450 = Q("q2", "fifty", 2);
  // q3
  const t3But = Q("q3", "But"), tT20 = Q("q3", "twenty"), tT60 = Q("q3", "sixty"), tT30 = Q("q3", "thirty"), tMiss = Q("q3", "now"), tStr = Q("q3", "straight"), tDraw = Q("q3", "draw"), tClose = Q("q3", "close"), tEst = Q("q3", "estimate"), tAcc = Q("q3", "accurate");
  // q4
  const tMeas = Q("q4", "measure"), tErrs = Q("q4", "errors"), tE = [Q("q4", "thirty"), Q("q4", "ten"), Q("q4", "twenty")], tCan = Q("q4", "cancel"), tSq = Q("q4", "square"), tAvg = Q("q4", "average"), t467 = Q("q4", "sixty"), tMean = Q("q4", "Mean"), tSmall = Q("q4", "Smaller");
  // q5
  const tNow = cs("q5"), tAdj = Q("q5", "adjust"), t104 = Q("q5", "four"), t275 = Q("q5", "seventy"), tGD = Q("q5", "Gradient"), tSmallSteps = Q("q5", "small"), tSeven = Q("q5", "seven"), tPred = Q("q5", "predict"), t289 = Q("q5", "nine"), tReg5 = Q("q5", "regression");
  // line state
  let m = 100, b = 50;
  const jump = win(t, t104, 0.8); const back0 = win(t, tGD, 0.35);
  const gdp = win(t, tSmallSteps, tSeven + 0.4 - tSmallSteps); const idx = Math.round(1000 * (1 - Math.pow(1 - gdp, 2.4)));
  if (t >= tGD && gdp > 0) { m = GDP[idx].m; b = GDP[idx].b; }
  else if (t >= tGD) { m = lerp(104, 100, back0); b = lerp(30, 50, back0); }
  else if (t >= t104) { m = lerp(100, 104, jump); b = lerp(50, 30, jump); }
  const mse = mseOf(m, b);
  const lineShow = t >= tConn;
  // q1 line draw (through the perfect dots), then it is the same line for the whole scene
  const lp1 = win(t, tConn, 1.7);
  const inQ1 = t < tExt - 0.2; const x0draw = inQ1 ? 0.7 : 0;
  const backDash = win(t, tExt, 1.3), fwd = win(t, tFour - 0.2, 0.7);
  const x1 = Math.min(3.35 + fwd * 1.15, 4.5);
  // dots
  const perfOp = t < tT20 - 0.3 ? 1 : lerp(1, 0.28, win(t, tT20 - 0.3, 0.4));
  const real = [tT20, tT60, tT30];
  const pred = SZ.map((x) => m * x + b); const errs = REAL.map((r, i) => r - pred[i]);
  const showErr = t >= tErrs - 0.1; const sqA = win(t, tSq, 0.7);
  const eqA = 1 - win(t, tHere - 0.1, 0.3), eqB = win(t, tHere - 0.1, 0.3) * (1 - win(t, cs("q4") + 0.2, 0.3)), eqC = win(t, cs("q4") + 0.2, 0.3) * (1 - win(t, cs("q5") - 0.1, 0.3)), eqD = win(t, cs("q5") + 0.1, 0.3);
  const pc = (a: number) => win(t, a, 0.25);
  const hudA = win(t, tNow, 0.4);
  const fnl = win(t, tSeven + 0.3, 0.3);
  const lossPts = (() => { const n = Math.min(idx, 1000); let d = ""; for (let i = 0; i <= n; i += 10) { const x = 640 + (i / 1000) * 330, y = 410 - ((GDP[i].loss - 265) / 215) * 110; d += (i ? "L" : "M") + x.toFixed(1) + "," + y.toFixed(1); } return d; })();
  const nx = 2.5, ny = 105 * nx + 26.67;
  return (
    <g opacity={vis}>
      {/* houses */}
      <g opacity={houseFade}>
        <House x={250} y={740} s={0.8} t={t} a={tTake} tag="$" tagA={tTake + 0.9} />
        <House x={540} y={740} s={1.15} t={t} a={tBig - 0.3} tag="$$" tagA={tBig + 0.6} />
        <House x={830} y={740} s={1.6} t={t} a={tBig + 0.5} tag="$$$" tagA={tHigh} />
        <Note t={t} a={tHigh + 0.4} x={540} y={900} size={48} color={ORG} rot={-2}>bigger house, higher price</Note>
      </g>
      <Axes t={t} a={tGraph} fx={PX} fy={PY} xt={[1, 2, 3, 4]} yt={[100, 200, 300, 400, 500]} xl="size" yl="price ($ thousands)" xlA={tSizeL} ylA={tPriceL} xmax={4.6} />
      {/* perfect dots */}
      {SZ.map((x, i) => <g key={"p" + i} opacity={perfOp}><Dot x={PX(x)} y={PY(PERFECT[i])} p={(t - tF[i]) / 0.3} r={12} fill={GREEN} />
        <Txt x={PX(x) - 18} y={PY(PERFECT[i]) - 24} size={30} anchor="end" font={EBG} italic color={SEPIA} op={win(t, tF[i] + 0.2, 0.3) * (t < tExt ? 1 : 0.0 + (t < t3But ? 0.9 : 0))}>({x}, {PERFECT[i]})</Txt></g>)}
      {/* the line */}
      {lineShow && <Draw d={LS(x0draw, x1, m, b)} p={t < tExt ? lp1 : 1} color={ORG} w={6} />}
      {t >= tExt && <Draw d={LS(0, 0.7, 100, 50)} p={backDash} color={ORG} w={5} dash="10 8" />}
      <g opacity={1 - win(t, t3But + 0.3, 0.6)}>
      {/* intercept */}
      <Dot x={PX(0)} y={PY(50)} p={(t - tB50) / 0.3} r={13} fill={OLIVE} stroke={INK} sw={2.5} />
      <Note t={t} a={tInt} x={PX(0) + 34} y={PY(50) + 54} anchor="start" size={46} color={GREEN} rot={-2}>b = 50 (intercept)</Note>
      {/* slope step */}
      <Draw d={seg(1, 150, 2, 150, PX, PY)} p={win(t, tRight, 0.5)} color={INK} w={4} /><Txt x={PX(1.5)} y={PY(150) + 38} size={32} italic op={win(t, tRight + 0.3, 0.3)}>1</Txt>
      <Draw d={seg(2, 150, 2, 250, PX, PY)} p={win(t, tRise, 0.6)} color={GREEN} w={4} /><Txt x={PX(2) + 26} y={PY(200) + 10} size={32} italic color={GREEN} anchor="start" op={win(t, tH100, 0.3)}>+100</Txt>
      <Note t={t} a={tSlope} x={PX(0.1)} y={PY(430)} anchor="start" size={46} color={ORG} rot={-3}>slope m = 100 ÷ 1 = 100</Note>
      {/* size four */}
      <Draw d={seg(4, 0, 4, 450, PX, PY)} p={win(t, tFour, 0.5)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, 450, 4, 450, PX, PY)} p={win(t, tFour + 0.4, 0.5)} color={SEPIA} w={3} dash="10 8" />
      <Dot x={PX(4)} y={PY(450)} p={(t - tFour2) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />
      <Note t={t} a={t450} x={PX(4) - 36} y={PY(450) - 42} anchor="end" size={44} color={INK} rot={-3}>exactly 450</Note>
      </g>
      {/* real dots */}
      {SZ.map((x, i) => <g key={"r" + i}><Dot x={PX(x)} y={PY(REAL[i])} p={(t - real[i]) / 0.3} r={13} fill={GREEN} stroke={INK} sw={2} />
        <Txt x={PX(x) + 22} y={PY(REAL[i]) + 6} size={30} anchor="start" font={EBG} italic color={GREEN} op={win(t, real[i] + 0.2, 0.3) * (1 - win(t, tMeas, 0.3))}>{REAL[i]}</Txt></g>)}
      {/* q3 notes */}
      {t > tStr - 0.2 && t < tDraw && [[1, 120, 2, 260, 330], [2, 260, 3, 330, 0], [1, 120, 3, 330, 0]].map((c, i) => { const m1 = (c[3] - c[1]) / (c[2] - c[0]), b1 = c[1] - m1 * c[0]; const o = win(t, tStr + i * 0.55, 0.25) * (1 - win(t, tStr + i * 0.55 + 0.5, 0.25)); return <path key={i} d={LS(0.5, 3.6, m1, b1)} stroke={SEPIA} strokeWidth={4} strokeDasharray="8 8" opacity={o * 0.9} fill="none" />; })}
      <g opacity={1 - win(t, Q("q4", "How"), 0.4)}>
      <Note t={t} a={Q("q3", "all")} x={PX(3.6)} y={PY(120)} size={42} color={SEPIA} rot={-3}>no line hits all three</Note>
      <Note t={t} a={tClose} x={PX(2.55)} y={PY(430)} size={42} color={GREEN} rot={-3}>as close as possible</Note>
      <Note t={t} a={tEst} x={PX(3.9)} y={PY(300) + 40} size={44} color={ORG} rot={-4}>best estimate</Note>
      </g>
      {/* q4 errors */}
      {showErr && SZ.map((x, i) => { const o = win(t, tErrs + i * 0.2, 0.4); return <g key={"e" + i}><path d={seg(x, REAL[i], x, pred[i], PX, PY)} stroke={GOLD} strokeWidth={5} strokeDasharray="8 6" opacity={o} />
        <Txt x={PX(x) - 24} y={PY((REAL[i] + pred[i]) / 2) + 8} size={34} anchor="end" font={EBG} italic color={GOLD} w={500} op={win(t, tE[i], 0.3) * (t < cs("q5") ? 1 : 0.0)}>{errs[i] > 0 ? "+" : "−"}{Math.abs(Math.round(errs[i]))}</Txt>
        {sqA > 0 && t < cs("q5") && <g opacity={sqA}><rect x={PX(x) + 4} y={Math.min(PY(REAL[i]), PY(pred[i]))} width={Math.abs(PY(REAL[i]) - PY(pred[i]))} height={Math.abs(PY(REAL[i]) - PY(pred[i]))} fill={GOLD} fillOpacity={0.28} stroke={GOLD} strokeWidth={2} />
          <text x={PX(x) + 4 + Math.abs(PY(REAL[i]) - PY(pred[i])) + 10} y={Math.min(PY(REAL[i]), PY(pred[i])) + 30} fontSize={30} fontFamily={EBG} fontStyle="italic" fill={GOLD}>{Math.round(errs[i] * errs[i])}</text></g>}</g>; })}
      <g opacity={1 - win(t, cs("q5"), 0.4)}>
      <Note t={t} a={tCan} x={PX(3.55)} y={PY(180)} size={42} color={SEPIA} rot={-3}>+ and − cancel out</Note>
      <Note t={t} a={tMean} x={PX(3.3)} y={PY(60)} size={44} color={ORG} rot={-3}>Mean Squared Error</Note>
      <Note t={t} a={tSmall} x={PX(3.3)} y={PY(20)} size={40} color={GREEN} rot={-3}>smaller = better fit</Note>
      </g>
      {/* q5 hud + loss chart */}
      {hudA > 0 && t < Q("q5", "regression") + 4.5 && (<g opacity={hudA}>
        <rect x={196} y={284} width={400} height={150} fill={CARDF} stroke={INK} strokeWidth={2.2} /><rect x={202} y={290} width={388} height={138} fill="none" stroke={SEPIA} strokeWidth={0.9} />
        <text x={222} y={334} fontSize={34} fontFamily={EBG} fill={ORG} fontStyle="italic">m = {m.toFixed(1)}</text>
        <text x={222} y={378} fontSize={34} fontFamily={EBG} fill={GREEN} fontStyle="italic">b = {b.toFixed(1)}</text>
        <text x={222} y={422} fontSize={34} fontFamily={EBG} fill={INK} fontStyle="italic">error = {mse.toFixed(0)}</text>
        {fnl > 0 && <text x={576} y={422} fontSize={30} fontFamily={EBG} fill={GREEN} textAnchor="end" opacity={fnl} fontStyle="italic">best ✓</text>}
        <line x1={640} y1={410} x2={980} y2={410} stroke={INK} strokeWidth={2} /><line x1={640} y1={410} x2={640} y2={290} stroke={INK} strokeWidth={2} />
        <text x={980} y={438} fontSize={24} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="end">steps</text><text x={646} y={284} fontSize={24} fontFamily={EBG} fontStyle="italic" fill={SEPIA}>error</text>
        {gdp > 0 && <path d={lossPts} fill="none" stroke={ORG} strokeWidth={3.5} />}
      </g>)}
      {/* q5 predict */}
      <Draw d={seg(nx, 0, nx, ny, PX, PY)} p={win(t, tPred, 0.5)} color={SEPIA} w={3} dash="10 8" /><Draw d={seg(0, ny, nx, ny, PX, PY)} p={win(t, tPred + 0.4, 0.5)} color={SEPIA} w={3} dash="10 8" />
      <Dot x={PX(nx)} y={PY(ny)} p={(t - (tPred + 0.8)) / 0.3} r={14} fill={ORG} stroke={INK} sw={2.5} />
      <Note t={t} a={t289} x={PX(nx) + 30} y={PY(ny) + 70} anchor="start" size={46} color={GREEN} rot={-3}>≈ 289 thousand</Note>
      <Stamp t={t} a={tReg5 - 0.1} x={800} y={1000} lines={["LINEAR", "REGRESSION"]} />
      {/* equation card */}
      <Card t={t} a={tSo - 0.2}>
        <g opacity={eqA}><text x={0} y={22} fontSize={58} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(Q("q2", "Y", 1))}>y</tspan><tspan fillOpacity={pc(Q("q2", "equals"))}> = </tspan><tspan fill={ORG} fillOpacity={pc(Q("q2", "m", 1))}>m</tspan>
          <tspan fillOpacity={pc(Q("q2", "X"))}>x</tspan><tspan fillOpacity={pc(Q("q2", "plus", 0))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(Q("q2", "b", 1))}>b</tspan></text></g>
        <g opacity={eqB}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(Q("q2", "price", 1))}>price</tspan><tspan fillOpacity={pc(Q("q2", "is", 1))}> = </tspan><tspan fill={ORG} fillOpacity={pc(Q("q2", "hundred", 1))}>100</tspan>
          <tspan fillOpacity={pc(Q("q2", "times"))}> × size</tspan><tspan fillOpacity={pc(Q("q2", "plus", 1))}> + </tspan><tspan fill={GREEN} fillOpacity={pc(Q("q2", "fifty", 1))}>50</tspan></text></g>
        <g opacity={eqC}><text x={0} y={20} fontSize={46} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          <tspan fillOpacity={pc(tSq)}>error = (900 + 100 + 400) ÷ 3</tspan><tspan fill={ORG} fillOpacity={pc(t467)}> ≈ 467</tspan></text></g>
        <g opacity={eqD}><text x={0} y={20} fontSize={50} fontFamily={EBG} fontStyle="italic" fill={INK} textAnchor="middle">
          price = <tspan fill={ORG}>{m.toFixed(0)}</tspan> × size + <tspan fill={GREEN}>{b.toFixed(0)}</tspan></text></g>
      </Card>
    </g>); };
// scene headings and captions for the group
const LinHeads: React.FC<{ t: number }> = ({ t }) => (<g>
  <Scene id="q1" t={t}><Head id="q1" t={t} fig="PLATE I · HOUSES AND PRICES" title="Linear Regression" /><FigCap id="q1" t={t}>Fig. 1. Bigger houses cost more, so the dots follow a line.</FigCap></Scene>
  <Scene id="q2" t={t}><Head id="q2" t={t} fig="PLATE II · THE EQUATION OF A LINE" title="Intercept and Slope" /><FigCap id="q2" t={t}>Fig. 2. Every straight line is described by m and b.</FigCap></Scene>
  <Scene id="q3" t={t}><Head id="q3" t={t} fig="PLATE III · REAL DATA IS MESSY" title="The Best Estimate" /><FigCap id="q3" t={t}>Fig. 3. No single line can pass through every price.</FigCap></Scene>
  <Scene id="q4" t={t}><Head id="q4" t={t} fig="PLATE IV · HOW WRONG IS THE LINE?" title="Measuring the Error" /><FigCap id="q4" t={t}>Fig. 4. Squared errors never cancel; their mean is the score.</FigCap></Scene>
  <Scene id="q5" t={t}><Head id="q5" t={t} fig="PLATE V · LEARNING" title="Gradient Descent" /><FigCap id="q5" t={t}>Fig. 5. Small steps lower the error until the line fits best.</FigCap></Scene></g>);

// sound cues for the group
cue(at("q1", "Take"), "pop"); cue(at("q1", "bigger", 0, 0.4), "pop2"); cue(at("q1", "bigger", 0, -0.4), "pop"); cue(at("q1", "higher"), "pop3");
cue(at("q1", "Graph"), "swish"); cue(at("q1", "size", 0), "click"); cue(at("q1", "price", 1), "click");
for (let i = 0; i < 3; i++) cue(at("q1", "fifty", i), "pop2"); cue(at("q1", "Connect"), "swish"); cue(at("q1", "perfectly"), "snap");
cue(at("q2", "Extend"), "swish"); cue(at("q2", "fifty", 0), "snap"); cue(at("q2", "intercept"), "pop"); cue(at("q2", "right"), "swish"); cue(at("q2", "rises"), "swish");
cue(at("q2", "slope"), "pop"); cue(at("q2", "So"), "pop2"); cue(at("q2", "Y", 1), "click"); cue(at("q2", "m", 1), "click"); cue(at("q2", "b", 1), "click");
cue(at("q2", "Here"), "pop"); cue(at("q2", "hundred", 1), "click"); cue(at("q2", "fifty", 1), "click");
cue(at("q2", "four", 0), "swish"); cue(at("q2", "four", 1), "pop2"); cue(at("q2", "fifty", 2), "snap"); cue(at("q2", "fifty", 2, -0.05), "impact");
cue(at("q3", "twenty"), "pop2"); cue(at("q3", "sixty"), "pop2"); cue(at("q3", "thirty"), "pop2"); cue(at("q3", "now"), "tick");
cue(at("q3", "straight"), "swish"); cue(at("q3", "straight", 0, -0.55), "swish"); cue(at("q3", "draw"), "snap"); cue(at("q3", "close"), "pop"); cue(at("q3", "estimate"), "pop3");
cue(at("q4", "errors"), "swish"); cue(at("q4", "thirty"), "click"); cue(at("q4", "ten"), "click"); cue(at("q4", "twenty"), "click"); cue(at("q4", "cancel"), "pop");
cue(at("q4", "square"), "snap"); cue(at("q4", "average"), "pop2"); cue(at("q4", "sixty"), "impact"); cue(at("q4", "Mean"), "pop3");
cue(at("q5", "Now", 0, 0), "pop"); cue(at("q5", "four"), "swish"); cue(at("q5", "seventy"), "click"); cue(at("q5", "Gradient"), "swish");
for (let k = 0; k < 8; k++) cue(at("q5", "small") + k * 0.65, "tick"); cue(at("q5", "seven", 0, 0.1), "snap"); cue(at("q5", "predict"), "swish");
cue(at("q5", "nine"), "snap"); cue(at("q5", "regression", 0, 0.3), "confirm");
// ================= SCENE 3: multiple linear regression =================
const P3 = (() => { const r = rng(9); const pts = Array.from({ length: 9 }, (_, i) => { const x = 0.6 + (i % 5) * 0.95, z = 0.4 + ((i * 7) % 9) * 0.28; return { x, z, y: 1.5 * x + 0.7 * z + 1.2 + (r() - 0.5) * 1.1 }; }); return pts; })();
const S6: React.FC<{ t: number }> = ({ t }) => {
  const id = "q6"; const T = (w: string, n = 0) => at(id, w, n);
  const tBed = T("bedrooms"), tLoc = T("input"), tAge = T("age"), tW = T("weight"), tPlane = T("plane"), tHi = T("inputs"), tReg = T("regression");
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
      <Head id={id} t={t} fig="PLATE VI · FROM A LINE TO A PLANE" title="Multiple Linear Regression" />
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
        return a <= 0 ? null : <g key={i}><path d={`M${bx},${by} L${px},${py}`} stroke={GREY} strokeWidth={3} strokeDasharray="6 6" /><Dot x={px} y={py} p={a} r={11} fill={GREEN} /></g>; })}
      {/* extra inputs */}
      <Note t={t} a={tLoc} x={640} y={940} anchor="start" size={44} color={GREEN} rot={-4}>+ location</Note>
      <Note t={t} a={tAge} x={640} y={995} anchor="start" size={44} color={GREEN} rot={-4}>+ age</Note>
      <Note t={t} a={tHi} x={600} y={1050} anchor="start" size={44} color={ORG} rot={-3}>+ more → 4D, 5D …</Note>
      <Card t={t} a={tW - 0.3} w={900}>
        <g opacity={eq1}><text x={0} y={8} fontSize={54} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={win(t, tHi - 0.1, 0.3)}><text x={0} y={8} fontSize={50} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">y = <tspan fill={ORG}>w{sub("1")}</tspan>x{sub("1")}<tspan dy={-12}> + </tspan><tspan fill={ORG}>w{sub("2")}</tspan>x{sub("2")}<tspan dy={-12}> + … + </tspan><tspan fill={ORG}>w{sub("n")}</tspan>x{sub("n")}<tspan dy={-12}> + </tspan><tspan fill={GREEN}>b</tspan></text></g>
      </Card>
      <Stamp t={t} a={tReg - 0.1} x={800} y={835} lines={["MULTIPLE LINEAR", "REGRESSION"]} />
      <FigCap id={id} t={t}>Fig. 6. Each input gets its own weight, so the line grows into a plane.</FigCap>
    </Scene>); };



// ================= SCENE 4: polynomial regression =================
const P4 = (() => { const r = rng(21); const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < 11; i++) { const x = 0.3 + i * 0.5; xs.push(x); ys.push(Math.max(0.5, Math.min(11.6, 11 * (1 - Math.exp(-1.0 * x)) + (r() - 0.5) * 1.1))); }
  const c1 = polyfit(xs, ys, 1), c3 = polyfit(xs, ys, 3); return { xs, ys, c1: [...c1, 0, 0], c3 }; })();
const S7: React.FC<{ t: number }> = ({ t }) => {
  const id = "q7"; const T = (w: string, n = 0) => at(id, w, n);
  const tJump = T("rise"), tLvl = T("slow"), tLine = T("line"), tCan = T("follow"), tSq = T("squared"), tCu = T("cubed"), tCur = T("bend"), tReg = T("regression");
  const mp = win(t, tCu + 0.1, 1.3); const co = P4.c1.map((v, i) => lerp(v, P4.c3[i], mp)); const f = (x: number) => peval(co, x);
  const sup = (s: string) => <tspan fontSize={34} dy={-20}>{s}</tspan>;
  const pc = (a: number) => win(t, a, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE VII · WHEN THE PATTERN BENDS" title="Polynomial Regression" />
      <Axes t={t} a={cs(id)} fast xl="size" yl="price" />
      {P4.xs.map((x, i) => <Dot key={i} x={GX(x)} y={GY(P4.ys[i])} p={(t - (cs(id) + 0.4 + i * 0.1)) / 0.3} r={13} fill={GREEN} />)}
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
      <FigCap id={id} t={t}>Fig. 7. Extra terms like x² and x³ let the straight line bend.</FigCap>
    </Scene>); };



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
const S8: React.FC<{ t: number }> = ({ t }) => {
  const id = "q8"; const T = (w: string, n = 0) => at(id, w, n);
  const tFlex = T("flexibility"), tNoise = T("noise"), tOver = T("overfitting"), tRidge = T("Ridge"), tShr = T("shrinks"), tLasso = T("Lasso"), tZero = T("zero"), tRem = T("removing"), tCalm = T("shrinks");
  const sm1 = win(t, tCalm - 0.2, 1.3);
  const f = (x: number) => lerp(P5.sp(x), peval(P5.pf, x), sm1);
  const rp = win(t, T("weights", 0) - 0.2, 1.0), lp = win(t, T("push") - 0.3, 1.2);
  const val = (i: number) => lerp(lerp(P5.ols[i], P5.ridge[i], rp), P5.las[i], lp);
  const zero = (i: number) => Math.abs(P5.las[i]) < 1e-9; const snap = win(t, tZero, 0.3);
  const base = 1035, sc = 30; const bx = (i: number) => 270 + i * 108;
  const phase = t < tRidge - 0.2 ? "NO PENALTY" : t < tLasso - 0.2 ? "RIDGE  (L2)" : "LASSO  (L1)";
  const barCol = t < tRidge - 0.2 ? GOLD : t < tLasso - 0.2 ? ORG : GREEN;
  const bars = win(t, tRidge - 1.3, 0.5);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE VIII · TAMING THE CURVE" title="Overfitting: Ridge & Lasso" />
      <Axes t={t} a={cs(id)} fast fy={fy5} xt={[]} yt={[2, 4, 6, 8]} />
      <Draw d={curve(f, 0.5, 5.7, 120, GX, fy5)} p={win(t, tFlex, 1.0)} color={ORG} w={7} />
      {P5.xs.map((x, i) => <Dot key={i} x={GX(x)} y={fy5(P5.ys[i])} p={(t - (cs(id) + 0.3 + i * 0.1)) / 0.3} r={11} fill={GREEN} />)}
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
      <FigCap id={id} t={t}>Fig. 8. Ridge shrinks weights; lasso can push them to exactly zero.</FigCap>
    </Scene>); };




// ================= SCENE 6: logistic regression =================
const fy6 = (y: number) => 1090 - 600 * y;
const sig = (x: number) => 1 / (1 + Math.exp(-(x - 3) * 1.6));
const NOT = [0.4, 0.9, 1.3, 1.8, 2.2, 2.6], SPAM = [3.4, 3.8, 4.3, 4.7, 5.2, 5.6];
const S9: React.FC<{ t: number }> = ({ t }) => {
  const id = "q9"; const T = (w: string, n = 0) => at(id, w, n);
  const tEmail = T("sell"), tSpam = T("sell"), tW = T("weighted"), tS = T("sshaped"), tSig = T("sigmoid"), tRes = T("between"), tProb = T("stay"), tZero = T("zero"), tOne = T("one");
  const probe = win(t, tRes, 0.9); const px = lerp(1.2, 4.0, probe);
  const tw = win(t, tSig - 0.1, 0.3);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE IX · FROM NUMBERS TO ODDS" title="Logistic Regression" />
      <Axes t={t} a={cs(id)} fast fy={fy6} xt={[]} yt={[0.5, 1]} ytxt={(v) => String(v)} xl="weighted sum" yl="probability" />
      <Txt x={GX(0) - 22} y={fy6(0) + 9} size={26} anchor="end" color={INK} op={1 + 0 * win(t, tZero, 0.3)}>0</Txt>
      {/* highlight 0 and 1 */}
      <circle cx={GX(0)} cy={fy6(0)} r={24 * (1 - win(t, tZero + 0.5, 0.4)) + 0.01} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tZero, 0.2) * (1 - win(t, tZero + 0.6, 0.3))} />
      <circle cx={GX(0)} cy={fy6(1)} r={24} fill="none" stroke={ORG} strokeWidth={4} opacity={win(t, tOne, 0.2) * (1 - win(t, tOne + 0.8, 0.3))} />
      {NOT.map((x, i) => <Dot key={"n" + i} x={GX(x)} y={fy6(0)} p={(t - (tEmail + i * 0.1)) / 0.3} r={13} fill={PAPER} stroke={GREEN} sw={5} />)}
      {SPAM.map((x, i) => <Dot key={"s" + i} x={GX(x)} y={fy6(1)} p={(t - (tEmail + 0.2 + i * 0.1)) / 0.3} r={13} fill={ORG} stroke={INK} sw={2.5} />)}
      <Note t={t} a={tSpam} x={GX(4.6)} y={fy6(1) - 40} size={44} color={ORG} rot={-3}>sells</Note>
      <Note t={t} a={tSpam + 0.2} x={GX(1.0)} y={fy6(0) - 110} size={44} color={GREEN} rot={-3}>doesn't sell</Note>
      <Draw d={curve(sig, 0, 6.2, 120, GX, fy6)} p={win(t, tS, 1.6)} color={ORG} w={8} />
      <Note t={t} a={tSig} x={GX(1.2)} y={fy6(0.55)} size={46} color={INK} rot={-5}>sigmoid</Note>
      {/* threshold */}
      <Draw d={seg(0, 0.5, 6.2, 0.5, GX, fy6)} p={win(t, tProb, 0.7)} color={GREY} w={3.5} dash="12 9" />
      <Note t={t} a={tProb + 0.4} x={GX(6.1)} y={fy6(0.5) + 46} anchor="end" size={40} color={GREEN} rot={-2}>threshold 0.5</Note>
      {probe > 0 && probe < 1.01 && <g opacity={win(t, tRes, 0.2)}><Dot x={GX(px)} y={fy6(sig(px))} p={1} r={13} fill={GREEN} /><Txt x={GX(px) + 24} y={fy6(sig(px)) - 20} size={28} anchor="start" w={600}>p = {sig(px).toFixed(2)}</Txt></g>}
      <Card t={t} a={tW - 0.1} w={860}>
        <g opacity={1 - tw}><text x={0} y={20} fontSize={56} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle"><tspan fill={GREEN}>z</tspan> = <tspan fill={ORG}>w</tspan>x + <tspan fill={GREEN}>b</tspan></text></g>
        <g opacity={tw}><text x={0} y={20} fontSize={52} fontFamily={MATH} fontStyle="italic" fill={INK} textAnchor="middle">p = 1 / (1 + e<tspan fontSize={34} dy={-22}>-z</tspan><tspan dy={22}>)</tspan></text></g>
      </Card>
      <FigCap id={id} t={t}>Fig. 9. The S-shaped curve squeezes any number into a probability from 0 to 1.</FigCap>
    </Scene>); };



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
const S10: React.FC<{ t: number }> = ({ t }) => {
  const id = "q10"; const T = (w: string, n = 0) => at(id, w, n);
  const tTree = T("tree", 0), tSplit = T("asks"), tQ = T("questions"), tBig = T("bigger"), tEach = T("Each"), tGroup = T("branch"), tPred = T("prediction"), tForest = T("forest"), tMany = T("forest"), tAvg = T("averages"), tSteady = T("trees");
  const treeO = 1 - win(t, tForest - 0.25, 0.3);
  const P = (a: number) => (t - a) / 0.35;
  const trav = win(t, tEach, 1.3); // marker travels root -> left -> leaf
  const mx = trav < 0.5 ? lerp(540, 300, trav * 2) : lerp(300, 170, (trav - 0.5) * 2), my = trav < 0.5 ? lerp(585, 682, trav * 2) : lerp(682, 900, (trav - 0.5) * 2);
  const fa = (i: number) => (t - (tMany + 0.1 + i * 0.15)) / 0.4;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} fig="PLATE X · TREES AND FORESTS" title="Decision Trees & Forests" />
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
      {FOREST.map((q, i) => <MiniTree key={i} cx={190 + i * 175} y0={520} p={fa(i)} v={q.v} hot={win(t, tMany + 0.5 + i * 0.15, 0.4)} />)}
      {FOREST.map((q, i) => <Draw key={"a" + i} d={`M${176 + i * 175},760 C${176 + i * 175},840 540,830 540,890`} p={win(t, tAvg + i * 0.1, 0.6)} color={GREY} w={3} dash="9 7" />)}
      {t > tAvg - 0.1 && (<g transform={`translate(540,940) scale(${back((t - tAvg - 0.4) / 0.4)})`}><rect x={-230} y={-48} width={460} height={96} fill={PAPER2} stroke={INK} strokeWidth={3} />
        <text x={0} y={12} fontSize={36} fontFamily={MONO} fontWeight={600} fill={INK} textAnchor="middle">average = <tspan fill={ORG}>${FMEAN}k</tspan></text></g>)}
      <Note t={t} a={tSteady} x={540} y={1070} size={44} color={GREEN} rot={-3}>average of many trees</Note>
      <FigCap id={id} t={t}>Fig. 10. A forest averages many trees, so one odd tree matters less.</FigCap>
    </Scene>); };




const Mini: React.FC<{ k: number }> = ({ k }) => {
  const st = { fill: "none", stroke: INK, strokeWidth: 3.5, strokeLinecap: "round" as const };
  if (k === 0) return <g><path d="M-120,50 L120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-90, 40], [-50, 0], [-10, 20], [30, -30], [70, -10], [100, -50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 1) return <g><polygon points="-110,40 70,20 120,-30 -60,-10" fill={GOLD} opacity={0.4} stroke={GREEN} strokeWidth={3.5} />{[[-60, 10], [0, -20], [60, -5], [20, 20]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 2) return <g><path d="M-120,40 C-60,-60 20,-60 120,-50" {...st} stroke={ORG} strokeWidth={5} />{[[-100, 20], [-60, -20], [-10, -40], [40, -50], [90, -52]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={GREEN} />)}</g>;
  if (k === 3) return <g>{[[-90, 40, GOLD], [-45, 20, ORG], [0, 36, ORG], [45, 0, GREEN], [90, 0, GREEN]].map(([x, h, c], i) => <rect key={i} x={(x as number) - 14} y={50 - (h as number) * 1.3 - (i > 2 ? 0 : 0)} width={28} height={(h as number) * 1.3} fill={c as string} stroke={INK} strokeWidth={2.5} opacity={i > 2 ? 0.3 : 1} />)}<path d="M-120,50 L120,50" {...st} /></g>;
  if (k === 4) return <g><path d={Array.from({ length: 50 }, (_, i) => { const x = -120 + i * 4.9; const y = 40 - 90 / (1 + Math.exp(-(x / 22))); return (i ? "L" : "M") + x + "," + y; }).join("")} {...st} stroke={ORG} strokeWidth={5} /><path d="M-120,-5 L120,-5" {...st} strokeDasharray="8 7" strokeWidth={2} /></g>;
  return <g><path d="M0,-50 L-50,0 M0,-50 L50,0 M-50,0 L-80,40 M-50,0 L-20,40" {...st} /><circle cx={0} cy={-50} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} /><circle cx={-50} cy={0} r={9} fill={PAPER2} stroke={INK} strokeWidth={3} />{[[50, 0], [-80, 40], [-20, 40]].map(([x, y], i) => <path key={i} transform={`translate(${x},${y})`} d="M0,-14 C16,-12 16,12 0,16 C-16,12 -16,-12 0,-14 Z" fill={GREEN} stroke={INK} strokeWidth={2} />)}</g>;
};

const CARDS = ["line", "plane", "curve", "ridge · lasso", "sigmoid", "trees"];
const S11: React.FC<{ t: number }> = ({ t }) => {
  const id = "q11"; const T = (w: string, n = 0) => at(id, w, n);
  const tFrom = T("From"), tLearn = T("learn"), tPast = T("past"), tPred = T("predict"), tFut = T("future");
  return (
    <Scene id={id} t={t} last>
      <Head id={id} t={t} fig="PLATE XI · THE WHOLE FAMILY" title="One Goal, Many Models" />
      {CARDS.map((c, i) => { const col = i % 2, row = Math.floor(i / 2); const x = 100 + col * 480, y = 330 + row * 250; const p = back((t - (tFrom + 0.1 + i * 0.28)) / 0.4);
        const hi = win(t, tLearn + i * 0.12, 0.25) * (1 - win(t, tLearn + i * 0.12 + 0.35, 0.3));
        return p <= 0 ? null : (<g key={i} transform={`translate(${x + 200},${y + 100}) scale(${p})`}>
          <rect x={-200} y={-100} width={400} height={214} fill={CARDF} stroke={hi > 0.3 ? ORG : INK} strokeWidth={hi > 0.3 ? 4.5 : 2.5} />
          <rect x={-193} y={-93} width={386} height={200} fill="none" stroke={SEPIA} strokeWidth={0.9} opacity={0.7} />
          <g transform="translate(0,-10)"><Mini k={i} /></g>
          <text x={0} y={98} fontSize={26} fontFamily={EBG} fontStyle="italic" fill={SEPIA} textAnchor="middle" letterSpacing={1}>{c}</text></g>); })}
      <Note t={t} a={tPast} x={230} y={1130} size={50} color={GREEN} rot={-3}>past data</Note>
      <Draw d="M330,1118 C380,1100 430,1100 480,1118" p={win(t, tLearn + 0.3, 0.5)} color={SEPIA} w={3} />
      <Note t={t} a={tLearn + 0.4} x={560} y={1130} size={50} color={ORG} rot={-3}>learn</Note>
      <Draw d="M650,1118 C700,1100 750,1100 800,1118" p={win(t, tPred - 0.2, 0.5)} color={SEPIA} w={3} />
      <Note t={t} a={tPred} x={880} y={1130} size={50} color={GREEN} rot={-3}>predict</Note>
      <FigCap id={id} t={t}>Fig. 11. Every model learns from past data to predict something new.</FigCap>
    </Scene>); };
cue(at("q11", "From"), "swish"); for (let i = 0; i < 6; i++) cue(at("q11", "From") + 0.1 + i * 0.28 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("q11", "past"), "pop3"); cue(at("q11", "learn"), "click"); cue(at("q11", "predict"), "pop2"); cue(at("q11", "future"), "snap"); cue(at("q11", "future", 0, -0.05), "impact");

// sounds for q6 to q10
cue(at("q6", "bedrooms"), "swish"); cue(at("q6", "input"), "pop"); cue(at("q6", "age"), "pop2"); cue(at("q6", "weight"), "click"); cue(at("q6", "inputs"), "pop3");
cue(at("q6", "plane", 0, 1.0), "swish"); cue(at("q6", "plane"), "snap"); cue(at("q6", "regression", 0, 0.3), "confirm");
cue(at("q7", "rise"), "pop"); cue(at("q7", "slow"), "pop2"); cue(at("q7", "line"), "swish"); cue(at("q7", "follow"), "snap"); cue(at("q7", "squared"), "click"); cue(at("q7", "cubed"), "click");
cue(at("q7", "bend", 0, 0.1), "swish"); cue(at("q7", "bend"), "snap"); cue(at("q7", "regression", 0, 0.3), "confirm");
cue(at("q8", "flexibility"), "swish"); cue(at("q8", "noise"), "pop"); cue(at("q8", "overfitting", 0, 0.3), "confirm"); cue(at("q8", "Ridge", 0, 1.3), "pop2");
cue(at("q8", "shrinks"), "swish"); cue(at("q8", "weights", 0), "click"); cue(at("q8", "Lasso"), "click"); cue(at("q8", "push"), "swish"); cue(at("q8", "zero"), "snap"); cue(at("q8", "zero", 0, 0.05), "impact"); cue(at("q8", "removing"), "snap");
cue(at("q9", "sell"), "pop"); cue(at("q9", "sell", 0, -0.35), "pop2"); cue(at("q9", "weighted"), "click"); cue(at("q9", "sshaped"), "swish"); cue(at("q9", "sigmoid"), "snap");
cue(at("q9", "between"), "pop2"); cue(at("q9", "stay"), "pop"); cue(at("q9", "zero"), "click"); cue(at("q9", "one"), "click");
cue(at("q10", "asks"), "pop"); cue(at("q10", "questions"), "pop2"); cue(at("q10", "bigger"), "click"); cue(at("q10", "branch", 0, 0.6), "pop"); cue(at("q10", "branch"), "pop2");
cue(at("q10", "Each"), "swish"); cue(at("q10", "prediction"), "snap"); cue(at("q10", "forest"), "pop"); for (let i = 1; i < 5; i++) cue(at("q10", "forest") + 0.1 + i * 0.15 + 0.1, i % 2 ? "pop2" : "pop");
cue(at("q10", "averages"), "swish"); cue(at("q10", "averages", 0, -0.4), "snap"); cue(at("q10", "trees"), "click");

// ================= MAIN =================
export const Reg5Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg5"));
  React.useEffect(() => {
    const f = (fam: string, file: string, weight: string, style = "normal") => new FontFace(fam, `url(${staticFile(`dt_reg5/fonts/${file}`)}) format("woff2")`, { weight, style });
    Promise.all([f(CORM, "cormorant-garamond-latin-500-italic.woff2", "500", "italic"), f(CORM, "cormorant-garamond-latin-600-italic.woff2", "600", "italic"),
      f(EBG, "eb-garamond-latin-400-normal.woff2", "400"), f(EBG, "eb-garamond-latin-500-normal.woff2", "500"), f(EBG, "eb-garamond-latin-400-italic.woff2", "400", "italic"), f(EBG, "eb-garamond-latin-400-italic.woff2", "500", "italic"),
      f(HAND, "caveat-latin-700-normal.woff2", "700")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame(); const t = frame / 30;
  const page = Math.max(1, CLIPS.filter((c) => t >= c.start - 0.05).length);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Audio src={staticFile("dt_reg5/voice.wav")} />
      <Audio src={staticFile("dt_reg5/music.mp3")} volume={(f) => 0.04 * Math.min(1, f / 45) * Math.min(1, (REG5_TOTAL - f) / 90)} />
      {CUES.map((c, i) => { const [file, vol, off] = SFX[c.k]; return (
        <Sequence key={i} from={Math.max(0, Math.round((c.t - off) * 30))} durationInFrames={75}><Audio src={staticFile(`dt_reg5/sfx/${file}`)} volume={vol} /></Sequence>); })}
      {CLIPS.map((c, i) => (<Sequence key={"c" + i} from={Math.max(0, Math.round(c.start * 30))} durationInFrames={40}><Audio src={staticFile("dt_reg5/sfx/tick.wav")} volume={0.16} /></Sequence>))}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <image href={staticFile("dt_reg5/paper.png")} x={0} y={0} width={1080} height={1920} preserveAspectRatio="xMidYMid slice" />
        <Grid /><Frame /><Compass t={t} />
        <Lin t={t} /><LinHeads t={t} />
        <S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} /><S11 t={t} />
        <Captions t={t} />
        <text x={540} y={1845} fontSize={26} fontFamily={EBG} fill={SEPIA} textAnchor="middle" letterSpacing={3}>— {page} —</text>
      </svg>
    </AbsoluteFill>
  );
};
