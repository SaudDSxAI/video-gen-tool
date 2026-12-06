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
