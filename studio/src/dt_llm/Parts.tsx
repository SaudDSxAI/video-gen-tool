import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BG, CARD, COBALT, CORAL, DIM, FPS, GOOD, H, INK, LT, W, appear, clamp, eb, eio, lerp, prog, rnd, stageAt } from "./common";
import { FONT, loadFonts } from "./fonts";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: W, height: H };
export const CX = W / 2;
export const SW = 6;

export const Bg: React.FC = () => (
  <svg width={W} height={H} style={FILL}>
    <defs>
      <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0H0V60" fill="none" stroke={COBALT} strokeOpacity={0.12} strokeWidth={2} /></pattern>
      <radialGradient id="vig" cx="50%" cy="48%" r="78%"><stop offset="62%" stopColor="#16254F" stopOpacity="0" /><stop offset="100%" stopColor="#16254F" stopOpacity="0.10" /></radialGradient>
    </defs>
    <rect width={W} height={H} fill={BG} />
    <rect width={W} height={H} fill="url(#grid)" />
    <rect width={W} height={H} fill="url(#vig)" />
  </svg>
);
export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: from <= 0.01 ? 1 - prog(t, to, to + f) : o }}>{children}</AbsoluteFill>;
};
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={W} height={H} style={FILL}>{children}</svg>;

/* ---------------- text ---------------- */
type Anchor = "start" | "middle" | "end";
export const mk = (s: string, hi = CORAL): React.ReactNode =>
  s.split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={hi}>{p}</tspan> : <tspan key={i}>{p}</tspan>));
export const RT: React.FC<{ t: number; at: number; x: number; y: number; s: number; c?: string; wt?: number; anchor?: Anchor; ls?: number; out?: number; rise?: number; rot?: number; children: React.ReactNode }> = ({ t, at, x, y, s, c = INK, wt = 800, anchor = "middle", ls = 0, out, rise = 26, rot = 0, children }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = appear(t, at);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={p * o} transform={`translate(0 ${(1 - p) * rise})`}>
      <text x={x} y={y} fontFamily={FONT} fontWeight={wt} fontSize={s} fill={c} textAnchor={anchor} letterSpacing={ls} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined}>{children}</text>
    </g>
  );
};
export type HL = { text: string; at: number };
/** headline: each item replaces the one before it; the last stays until the scene ends */
export const Heads: React.FC<{ t: number; items: HL[]; y?: number; s?: number; end?: number }> = ({ t, items, y = 340, s = 84, end }) => (
  <g>{items.map((it, i) => <RT key={i} t={t} at={it.at} x={CX} y={y} s={s} out={i < items.length - 1 ? items[i + 1].at - 0.25 : end !== undefined ? end - 0.25 : undefined}>{mk(it.text)}</RT>)}</g>
);
export const Tag: React.FC<{ t: number; at: number; text: string; y?: number; out?: number; c?: string }> = ({ t, at, text, y = 215, out, c = COBALT }) => (
  <RT t={t} at={at} x={CX} y={y} s={36} c={c} wt={600} ls={9} out={out} rise={12}>{text}</RT>
);
export const tw = (text: string, s: number) => text.length * s * 0.62;

/* group that pops in (and optionally out) around its own origin */
export const Pop: React.FC<{ t: number; at: number; x: number; y: number; out?: number; d?: number; rise?: number; sc0?: number; rot?: number; children: React.ReactNode }> = ({ t, at, x, y, out, d = 0.35, rise = 0, sc0 = 0.75, rot = 0, children }) => {
  if (t < at || (out !== undefined && t > out + 0.3)) return null;
  const p = eb(prog(t, at, at + d));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.25) : 1;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${x} ${y + (1 - clamp(p)) * rise}) rotate(${rot}) scale(${sc0 + (1 - sc0) * p})`}>{children}</g>
  );
};

export const Pill: React.FC<{ t: number; at: number; cx: number; cy: number; text: string; c?: string; s?: number; tc?: string; out?: number; wd?: number; stroke?: string }> = ({ t, at, cx, cy, text, c = CORAL, s = 40, tc = "#fff", out, wd: fixedW, stroke = INK }) => {
  const wd = fixedW ?? text.length * s * 0.66 + 56;
  return (
    <Pop t={t} at={at} x={cx} y={cy} out={out}>
      <rect x={-wd / 2} y={-s * 0.95} width={wd} height={s * 1.9} rx={s * 0.95} fill={c} stroke={stroke} strokeWidth={5} />
      <text x={0} y={s * 0.36} fontFamily={FONT} fontWeight={800} fontSize={s} fill={tc} textAnchor="middle" letterSpacing={1}>{text}</text>
    </Pop>
  );
};
export const chipW = (text: string, s = 46, pad = 30, min = 0) => Math.max(min, Math.round(text.length * s * 0.6 + pad * 2));
export const Chip: React.FC<{ t: number; at: number; cx: number; cy: number; text: string; s?: number; fill?: string; tc?: string; wd?: number; out?: number; rise?: number; stroke?: string; sw?: number }> = ({ t, at, cx, cy, text, s = 46, fill = COBALT, tc = "#fff", wd, out, rise = 24, stroke = INK, sw = 5 }) => {
  const ww = wd ?? chipW(text, s);
  const hh = s * 1.9;
  return (
    <Pop t={t} at={at} x={cx} y={cy} out={out} rise={rise} sc0={0.8}>
      <rect x={-ww / 2} y={-hh / 2} width={ww} height={hh} rx={hh * 0.32} fill={fill} stroke={stroke} strokeWidth={sw} />
      <text x={0} y={s * 0.35} fontFamily={FONT} fontWeight={800} fontSize={s} fill={tc} textAnchor="middle">{text}</text>
    </Pop>
  );
};
/** white card with ink outline, drawn around its own centre */
export const Card: React.FC<{ w: number; h: number; fill?: string; stroke?: string; sw?: number; rx?: number; dash?: string; x?: number; y?: number }> = ({ w, h, fill = CARD, stroke = INK, sw = SW, rx = 36, dash, x = 0, y = 0 }) => (
  <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} />
);

/* ---------------- lines ---------------- */
export const Head: React.FC<{ x: number; y: number; a: number; c?: string; size?: number }> = ({ x, y, a, c = INK, size = 1 }) => (
  <polygon points={`0,0 ${-30 * size},${-17 * size} ${-30 * size},${17 * size}`} transform={`translate(${x} ${y}) rotate(${a})`} fill={c} stroke={c} strokeWidth={4} strokeLinejoin="round" />
);
/** straight arrow that draws itself */
export const Arrow: React.FC<{ t: number; at: number; x1: number; y1: number; x2: number; y2: number; c?: string; sw?: number; dur?: number; out?: number; dash?: string; head?: boolean }> = ({ t, at, x1, y1, x2, y2, c = INK, sw = 9, dur = 0.4, out, dash, head = true }) => {
  if (t < at || (out !== undefined && t > out + 0.3)) return null;
  const p = eio(prog(t, at, at + dur));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.25) : 1;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  const hl = head ? 26 : 0;
  const ex = x1 + (dx / L) * (L - hl) * p, ey = y1 + (dy / L) * (L - hl) * p;
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeDasharray={dash} />
      {head && p > 0.85 ? <g opacity={prog(p, 0.85, 1)}><Head x={x1 + (dx / L) * (L - 2) * 1} y={y1 + (dy / L) * (L - 2)} a={a} c={c} /></g> : null}
    </g>
  );
};
/** any path that draws itself; optional arrowhead at its end */
export const Draw: React.FC<{ t: number; at: number; d: string; c?: string; sw?: number; dur?: number; out?: number; op?: number; dash?: string; head?: { x: number; y: number; a: number } }> = ({ t, at, d, c = INK, sw = 8, dur = 0.5, out, op = 1, dash, head }) => {
  if (t < at || (out !== undefined && t > out + 0.3)) return null;
  const p = eio(prog(t, at, at + dur));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.25) : 1;
  return (
    <g opacity={o * op}>
      <path d={d} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={dash ?? "1"} strokeDashoffset={dash ? 0 : 1 - p} opacity={dash ? p : 1} />
      {head && p > 0.9 ? <g opacity={prog(p, 0.9, 1)}><Head x={head.x} y={head.y} a={head.a} c={c} /></g> : null}
    </g>
  );
};

/* ---------------- icons / small pieces ---------------- */
export const Doc: React.FC<{ x: number; y: number; w?: number; h?: number; tint?: string; bar?: string; lines?: number; o?: number }> = ({ x, y, w: dw = 110, h: dh = 140, tint = CARD, bar = "#C9D2EE", lines = 4, o = 1 }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <rect x={-dw / 2} y={-dh / 2} width={dw} height={dh} rx={12} fill={tint} stroke={INK} strokeWidth={5} />
    <rect x={-dw / 2 + 14} y={-dh / 2 + 16} width={dw * 0.5} height={12} rx={6} fill={bar} />
    {Array.from({ length: lines }).map((_, i) => <rect key={i} x={-dw / 2 + 14} y={-dh / 2 + 42 + i * 20} width={i % 2 ? dw - 40 : dw - 28} height={9} rx={4.5} fill="#C9D2EE" />)}
  </g>
);
export const Dial: React.FC<{ x: number; y: number; r?: number; ang: number; c?: string; o?: number }> = ({ x, y, r = 24, ang, c = CORAL, o = 1 }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <circle r={r} fill={CARD} stroke={INK} strokeWidth={5} />
    <line x1={0} y1={0} x2={Math.cos((ang * Math.PI) / 180) * (r - 5)} y2={Math.sin((ang * Math.PI) / 180) * (r - 5)} stroke={c} strokeWidth={6} strokeLinecap="round" />
    <circle r={4} fill={INK} />
  </g>
);
export const Check: React.FC<{ x: number; y: number; r?: number; p?: number; c?: string }> = ({ x, y, r = 30, p = 1, c = GOOD }) => (
  <g transform={`translate(${x} ${y}) scale(${eb(p)})`} opacity={clamp(p * 3)}>
    <circle r={r} fill={c} stroke={INK} strokeWidth={5} />
    <path d={`M${-r * 0.42} ${r * 0.02} L${-r * 0.1} ${r * 0.34} L${r * 0.46} ${-r * 0.3}`} fill="none" stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
export const Cross: React.FC<{ x: number; y: number; r?: number; p?: number; c?: string }> = ({ x, y, r = 30, p = 1, c = CORAL }) => (
  <g transform={`translate(${x} ${y}) scale(${eb(p)})`} opacity={clamp(p * 3)}>
    <circle r={r} fill={c} stroke={INK} strokeWidth={5} />
    <path d={`M${-r * 0.34} ${-r * 0.34} L${r * 0.34} ${r * 0.34} M${r * 0.34} ${-r * 0.34} L${-r * 0.34} ${r * 0.34}`} fill="none" stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" />
  </g>
);
/** a stack of number cells (a vector) */
export const Vec: React.FC<{ t: number; at: number; x: number; y: number; vals: number[]; cw?: number; ch?: number; s?: number; gap?: number; out?: number; stag?: number; fillPos?: string; fillNeg?: string; ring?: string }> = ({ t, at, x, y, vals, cw = 170, ch = 54, s = 30, gap = 8, out, stag = 0.06, fillPos = LT, fillNeg = "#FFE3DB", ring }) => (
  <g>
    {vals.map((v, i) => (
      <Pop key={i} t={t} at={at + i * stag} x={x} y={y + i * (ch + gap)} out={out} rise={14} sc0={0.85} d={0.25}>
        <rect x={-cw / 2} y={-ch / 2} width={cw} height={ch} rx={14} fill={v >= 0 ? fillPos : fillNeg} stroke={ring ?? INK} strokeWidth={ring ? 6 : 4} />
        <text x={0} y={s * 0.36} fontFamily={FONT} fontWeight={800} fontSize={s} fill={INK} textAnchor="middle">{v.toFixed(1)}</text>
      </Pop>
    ))}
  </g>
);

/** a small neural net. `lit` 0..1 runs a wave left to right */
export const netPts = (cols: number[], x0: number, x1: number, yc: number, gap: number): [number, number][][] =>
  cols.map((n, c) => Array.from({ length: n }, (_, i) => [lerp(x0, x1, cols.length === 1 ? 0 : c / (cols.length - 1)), yc + (i - (n - 1) / 2) * gap] as [number, number]));
export const MiniNet: React.FC<{ cx: number; cy: number; sc?: number; cols?: number[]; wave?: number; edgeOp?: number; nodeR?: number }> = ({ cx, cy, sc = 1, cols = [3, 4, 3], wave, edgeOp = 0.45, nodeR = 16 }) => {
  const pts = netPts(cols, -150, 150, 0, 62);
  return (
    <g transform={`translate(${cx} ${cy}) scale(${sc})`}>
      {pts.slice(0, -1).map((col, c) => col.map((a, i) => pts[c + 1].map((b, j) => <line key={`${c}${i}${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={3} opacity={edgeOp} />)))}
      {pts.map((col, c) => col.map((a, i) => {
        const lit = wave === undefined ? 0 : clamp(1 - Math.abs(wave * (cols.length + 1) - (c + 0.5)) * 1.4);
        return <g key={`n${c}${i}`}><circle cx={a[0]} cy={a[1]} r={nodeR} fill={CARD} stroke={INK} strokeWidth={4} /><circle cx={a[0]} cy={a[1]} r={nodeR} fill={COBALT} opacity={lit} /></g>;
      }))}
    </g>
  );
};

/** 8 progress dots near the bottom */
export const Progress: React.FC<{ t: number; from: number; to: number }> = ({ t, from, to }) => {
  if (t < from || t > to + 0.3) return null;
  const cur = stageAt(t);
  const o = Math.min(prog(t, from, from + 0.4), 1 - prog(t, to, to + 0.25));
  return (
    <g opacity={o}>
      {Array.from({ length: 8 }).map((_, i) => {
        const x = CX + (i - 3.5) * 54, done = i <= cur, now = i === cur;
        return <g key={i}>
          {now ? <circle cx={x} cy={1590} r={17} fill="none" stroke={CORAL} strokeWidth={5} /> : null}
          <circle cx={x} cy={1590} r={now ? 9 : 8} fill={done ? COBALT : "#C9D2EE"} stroke={INK} strokeWidth={done ? 3 : 0} />
        </g>;
      })}
    </g>
  );
};

/** sentence of words that appear one by one (keeps natural spacing) */
export const Typed: React.FC<{ t: number; words: string[]; times: number[]; x: number; y: number; s: number; c?: string; anchor?: Anchor }> = ({ t, words, times, x, y, s, c = INK, anchor = "middle" }) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={800} fontSize={s} fill={c} textAnchor={anchor}>
    {words.map((wd, i) => <tspan key={i} fillOpacity={t >= times[i] ? 1 : 0}>{wd}{i < words.length - 1 ? " " : ""}</tspan>)}
  </text>
);
export const pulse = (t: number, at: number, d = 0.5) => { const p = prog(t, at, at + d); return p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI); };
void rnd; void CARD; void DIM; void LT;

/* problem / solution tag line: kind p = problem (coral), s = solution (cobalt), n = neutral */
export type TL = { text: string; at: number; k?: "p" | "s" | "n" };
export const Tags: React.FC<{ t: number; items: TL[]; y?: number; end?: number }> = ({ t, items, y = 212, end }) => (
  <g>{items.map((it, i) => {
    const out = i < items.length - 1 ? items[i + 1].at - 0.25 : end;
    const k = it.k ?? "n";
    return <Pill key={i} t={t} at={it.at} cx={CX} cy={y} text={it.text} s={28} c={k === "p" ? CORAL : k === "s" ? COBALT : LT} tc={k === "n" ? COBALT : "#fff"} out={out} />;
  })}</g>
);

/* small icons used by the intro tiles and the recap */
export type IconKind = "neuron" | "net" | "tokens" | "map" | "block" | "train";
export const Icon: React.FC<{ k: IconKind; s?: number }> = ({ k, s = 1 }) => (
  <g transform={`scale(${s})`}>
    {k === "neuron" ? <g>
      {[-34, 0, 34].map((y) => <line key={y} x1={-62} y1={y} x2={-20} y2={0} stroke={INK} strokeWidth={5} strokeLinecap="round" />)}
      <line x1={20} y1={0} x2={60} y2={0} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle r={30} fill={COBALT} stroke={INK} strokeWidth={5} /><circle r={10} fill="#fff" />
    </g> : null}
    {k === "net" ? <MiniNet cx={0} cy={0} sc={0.36} cols={[2, 3, 2]} nodeR={14} edgeOp={0.8} /> : null}
    {k === "tokens" ? <g>
      <rect x={-56} y={-38} width={66} height={32} rx={10} fill={COBALT} stroke={INK} strokeWidth={4} />
      <rect x={16} y={-38} width={40} height={32} rx={10} fill={CORAL} stroke={INK} strokeWidth={4} />
      <rect x={-56} y={6} width={44} height={32} rx={10} fill={LT} stroke={INK} strokeWidth={4} />
      <rect x={-6} y={6} width={62} height={32} rx={10} fill={COBALT} stroke={INK} strokeWidth={4} />
    </g> : null}
    {k === "map" ? <g>
      <rect x={-56} y={-50} width={112} height={100} rx={14} fill={CARD} stroke={INK} strokeWidth={5} />
      <circle cx={-22} cy={-16} r={9} fill={CORAL} /><circle cx={-8} cy={-24} r={9} fill={CORAL} />
      <circle cx={24} cy={20} r={9} fill={COBALT} /><circle cx={34} cy={6} r={9} fill={COBALT} />
    </g> : null}
    {k === "block" ? <g>
      <rect x={-50} y={-56} width={100} height={112} rx={20} fill={CARD} stroke={INK} strokeWidth={5} />
      <rect x={-36} y={-42} width={72} height={36} rx={10} fill={CORAL} stroke={INK} strokeWidth={3} />
      <rect x={-36} y={6} width={72} height={36} rx={10} fill={COBALT} stroke={INK} strokeWidth={3} />
    </g> : null}
    {k === "train" ? <g>
      <circle r={50} fill={CARD} stroke={INK} strokeWidth={5} />
      <path d="M-30 -22 C-12 -26 -4 16 30 22" fill="none" stroke={CORAL} strokeWidth={9} strokeLinecap="round" />
    </g> : null}
  </g>
);
/** two-tone line that draws itself (ink outline + colour core) */
export const Wire: React.FC<{ t: number; at: number; d: string; c?: string; w?: number; dur?: number; out?: number }> = ({ t, at, d, c = CORAL, w: ww = 10, dur = 0.5, out }) => (
  <g><Draw t={t} at={at} d={d} c={INK} sw={ww + 6} dur={dur} out={out} /><Draw t={t} at={at} d={d} c={c} sw={ww} dur={dur} out={out} /></g>
);
