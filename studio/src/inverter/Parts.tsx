import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BG, CA1, CA2, DC, DIM, ENT, FPS, GOOD, GRID, H, HEAT, M1, M2, OFF, RING, ROUGH, SL1, SL2, SLV, SPARK, TEXT, W, appear, clamp, eb, eo, lerp, prog } from "./common";
import { FONT, loadInvFonts } from "./fonts";

loadInvFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: W, height: H };

export const Defs: React.FC = () => (
  <defs>
    <pattern id="dots" width="54" height="54" patternUnits="userSpaceOnUse"><circle cx="27" cy="27" r="2.2" fill={GRID} /></pattern>
    <radialGradient id="vig" cx="50%" cy="48%" r="75%"><stop offset="60%" stopColor="#6b5a3a" stopOpacity="0" /><stop offset="100%" stopColor="#6b5a3a" stopOpacity="0.20" /></radialGradient>
    <filter id="glow" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1500" height="2400"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id="glowS" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1500" height="2400"><feGaussianBlur stdDeviation="3.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    <filter id="blur22" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1500" height="2400"><feGaussianBlur stdDeviation="22" /></filter>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={M1} /><stop offset="0.5" stopColor={M2} /><stop offset="1" stopColor={M1} /></linearGradient>
    <linearGradient id="sliver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SLV} /><stop offset="1" stopColor={DC} /></linearGradient>
    <radialGradient id="heat" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={HEAT} stopOpacity="0.85" /><stop offset="0.5" stopColor={ROUGH} stopOpacity="0.30" /><stop offset="1" stopColor={ROUGH} stopOpacity="0" /></radialGradient>
    <linearGradient id="slabG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={SL1} /><stop offset="1" stopColor={SL2} /></linearGradient>
  </defs>
);
export const Bg: React.FC = () => (
  <svg width={W} height={H} style={FILL}>
    <Defs />
    <rect width={W} height={H} fill={BG} />
    <rect width={W} height={H} fill="url(#dots)" />
    <rect width={W} height={H} fill="url(#vig)" />
  </svg>
);
export const Scene: React.FC<{ t: number; from: number; to: number; children: React.ReactNode }> = ({ t, from, to, children }) => {
  const f = 0.22;
  if (t < from - 0.02 || t > to + f + 0.02) return null;
  const o = Math.min(prog(t, from, from + f), 1 - prog(t, to, to + f));
  return <AbsoluteFill style={{ opacity: from <= 0.01 ? 1 - prog(t, to, to + f) : o }}>{children}</AbsoluteFill>;
};
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} style={FILL}><Defs />{children}</svg>
);

/* ---------------- text ---------------- */
type Anchor = "start" | "middle" | "end";
export const RT: React.FC<{ t: number; at: number; x: number; y: number; s: number; c?: string; wt?: number; anchor?: Anchor; ls?: number; out?: number; rise?: number; children: React.ReactNode }> = ({ t, at, x, y, s, c = TEXT, wt = 800, anchor = "start", ls = 0, out, rise = 26, children }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = appear(t, at);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={p * o} transform={`translate(0 ${(1 - p) * rise})`}>
      <text x={x} y={y} fontFamily={FONT} fontWeight={wt} fontSize={s} fill={c} textAnchor={anchor} letterSpacing={ls}>{children}</text>
    </g>
  );
};
export type HLine = { text: React.ReactNode; at: number; c?: string };
/** headline: stacked lines, each appears at its own time; all leave at `out` */
export const Head: React.FC<{ t: number; lines: HLine[]; y?: number; s?: number; lh?: number; x?: number; out?: number }> = ({ t, lines, y = 190, s = 92, lh = 108, x = 70, out }) => (
  <g>{lines.map((l, i) => <RT key={i} t={t} at={l.at} x={x} y={y + i * lh} s={s} c={l.c} out={out}>{l.text}</RT>)}</g>
);
export const Label: React.FC<{ t: number; at: number; x: number; y: number; text: string; c?: string; s?: number; anchor?: Anchor; out?: number }> = ({ t, at, x, y, text, c = DIM, s = 36, anchor = "middle", out }) => (
  <RT t={t} at={at} x={x} y={y} s={s} c={c} wt={600} anchor={anchor} ls={4} out={out} rise={14}>{text}</RT>
);
export const Pill: React.FC<{ t: number; at: number; cx: number; cy: number; text: string; c: string; s?: number; tc?: string; out?: number }> = ({ t, at, cx, cy, text, c, s = 40, tc = "#fff", out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const wd = text.length * s * 0.6 + 56;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.7 + 0.3 * p})`}>
      <rect x={-wd / 2} y={-s * 0.95} width={wd} height={s * 1.9} rx={s * 0.95} fill={c} />
      <text x={0} y={s * 0.36} fontFamily={FONT} fontWeight={800} fontSize={s} fill={tc} textAnchor="middle" letterSpacing={2}>{text}</text>
    </g>
  );
};

/* ---------------- pictures ---------------- */
export const PicCard: React.FC<{ t: number; at: number; src: string; cx: number; cy: number; cw: number; rot?: number; out?: number; shake?: number; scale?: number }> = ({ t, at, src, cx, cy, cw, rot = 0, out, shake = 0, scale = 1 }) => {
  if (t < at || (out !== undefined && t > out + 0.35)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.3) : 1;
  const ch = cw * 1.5 + 28;
  const sx = shake * Math.sin(t * 70), sy = shake * 0.6 * Math.cos(t * 83);
  return (
    <div style={{ position: "absolute", left: cx - cw / 2 - 14, top: cy - ch / 2, width: cw + 28, height: ch, opacity: clamp(p) * o, transform: `translate(${sx}px, ${sy + (1 - o) * 60}px) rotate(${rot}deg) scale(${(0.82 + 0.18 * p) * scale})`, background: "#FBF8F1", borderRadius: 30, boxShadow: "0 18px 40px rgba(60,50,30,0.30), 0 0 0 3px rgba(29,31,30,0.14)", padding: 14, boxSizing: "border-box" }}>
      <Img src={staticFile(`inverter/img/${src}.png`)} style={{ width: "100%", height: "100%", borderRadius: 20, display: "block", objectFit: "cover" }} />
    </div>
  );
};

/* ---------------- waves ---------------- */
export type Sig = (tau: number) => number;
/** scope-style history trace: newest sample at x0, older samples flow to the right at `speed` px/s */
export const traceD = (sig: Sig, t: number, x0: number, speed: number, len: number, mid: number, amp: number, dt = 1 / 150) => {
  const n = Math.ceil(len / speed / dt); let d = "";
  for (let i = 0; i <= n; i++) { const tau = t - i * dt; d += `${i === 0 ? "M" : "L"}${(x0 + i * dt * speed).toFixed(1)} ${(mid - amp * sig(tau)).toFixed(1)} `; }
  return d;
};
export const traceFill = (d: string, x0: number, x1: number, mid: number) => `${d} L${x1} ${mid} L${x0} ${mid} Z`;
export const sineSig = (P: number, ph = 0): Sig => (tau) => Math.sin((2 * Math.PI * tau) / P + ph);
export const stairSig = (P: number): Sig => (tau) => { const f = ((tau / P) % 1 + 1) % 1; const k = Math.floor(f * 4); return [0, 1, 0, -1][k]; };
export const squareSig = (half: number, t0 = 0): Sig => (tau) => (Math.floor((tau - t0) / half) % 2 === 0 ? 1 : -1);
/** same path 3x = chromatic aberration */
export const Chroma: React.FC<{ d: string; w: number; dx?: number; c?: string }> = ({ d, w, dx = 5, c = ROUGH }) => (
  <g fill="none" strokeLinejoin="miter" strokeLinecap="butt">
    <path d={d} stroke={CA1} strokeWidth={w} opacity={0.5} transform={`translate(${-dx} 0)`} />
    <path d={d} stroke={CA2} strokeWidth={w} opacity={0.5} transform={`translate(${dx} 0)`} />
    <path d={d} stroke={c} strokeWidth={w} filter="url(#glowS)" />
  </g>
);
export const Smooth: React.FC<{ d: string; w?: number; c?: string; o?: number }> = ({ d, w = 16, c = GOOD, o = 1 }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} filter="url(#glow)" />
);
export const Panel: React.FC<{ x: number; y: number; w: number; h: number; o?: number }> = ({ x, y, w, h, o = 1 }) => (
  <g opacity={o}><rect x={x} y={y} width={w} height={h} rx={34} fill="#E4DDCE" stroke={GRID} strokeWidth={4} /></g>
);
export const Axis: React.FC<{ x0: number; x1: number; y: number }> = ({ x0, x1, y }) => <line x1={x0} y1={y} x2={x1} y2={y} stroke={DIM} strokeWidth={2.5} strokeDasharray="3 11" opacity={0.7} />;

/* ---------------- icons ---------------- */
export const Fan: React.FC<{ cx: number; cy: number; r: number; rot: number; t: number; hot?: boolean }> = ({ cx, cy, r, rot, t, hot = true }) => (
  <g>
    {hot && <circle cx={cx} cy={cy} r={r * 1.9} fill="url(#heat)" filter="url(#blur22)" />}
    <circle cx={cx} cy={cy} r={r * 1.18} fill="none" stroke={SL2} strokeWidth={9} />
    <g transform={`translate(${cx + (hot ? 3 * Math.sin(t * 90) : 0)} ${cy + (hot ? 3 * Math.cos(t * 77) : 0)}) rotate(${rot})`}>
      {[0, 1, 2, 3].map((i) => <path key={i} transform={`rotate(${i * 90})`} d={`M0 0 C ${r * 0.1} ${-r * 0.4}, ${r * 0.55} ${-r * 0.95}, ${r * 0.2} ${-r} C ${-r * 0.2} ${-r * 0.95}, ${-r * 0.35} ${-r * 0.4}, 0 0 Z`} fill="url(#slabG)" stroke={DIM} strokeWidth={3} />)}
      <circle r={r * 0.14} fill={TEXT} />
    </g>
  </g>
);
export const Bulb: React.FC<{ cx: number; cy: number; s: number; on?: boolean; flick?: number }> = ({ cx, cy, s, on = true, flick = 1 }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    {on && <circle r={1.7 * 40} fill={SPARK} opacity={0.22 * flick} />}
    <circle cy={-14} r={34} fill={on ? "#FFD24A" : OFF} opacity={on ? 0.4 + 0.6 * flick : 1} stroke={TEXT} strokeWidth={4} />
    <rect x={-17} y={16} width={34} height={26} rx={5} fill={M2} stroke={TEXT} strokeWidth={4} />
    <path d="M-10 -6 L0 -24 L10 -6" fill="none" stroke={TEXT} strokeWidth={3.5} />
  </g>
);
export const Microwave: React.FC<{ cx: number; cy: number; s: number; hot?: boolean }> = ({ cx, cy, s, hot }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <rect x={-70} y={-48} width={140} height={96} rx={14} fill="#F7F3EA" stroke={TEXT} strokeWidth={5} />
    <rect x={-56} y={-34} width={74} height={68} rx={8} fill={hot ? "#FFB878" : OFF} stroke={TEXT} strokeWidth={4} />
    <circle cx={42} cy={-16} r={9} fill={M2} stroke={TEXT} strokeWidth={3} /><circle cx={42} cy={14} r={9} fill={M2} stroke={TEXT} strokeWidth={3} />
  </g>
);
export const SolarPanel: React.FC<{ cx: number; cy: number; s: number }> = ({ cx, cy, s }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M-80 40 L-50 -50 L80 -50 L50 40 Z" fill="#33577F" stroke={TEXT} strokeWidth={5} strokeLinejoin="round" />
    {[-1, 0, 1].map((i) => <line key={i} x1={-50 + i * 43 + 10} y1={-50} x2={-80 + i * 43 + 10 + 10} y2={40} stroke="#9CC3E6" strokeWidth={3} />)}
    <line x1={-65} y1={-5} x2={65} y2={-5} stroke="#9CC3E6" strokeWidth={3} />
    <line x1={0} y1={40} x2={0} y2={70} stroke={TEXT} strokeWidth={6} /><line x1={-30} y1={70} x2={30} y2={70} stroke={TEXT} strokeWidth={6} strokeLinecap="round" />
  </g>
);
export const Battery: React.FC<{ cx: number; cy: number; s: number }> = ({ cx, cy, s }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <rect x={-70} y={-40} width={130} height={80} rx={12} fill="#F7F3EA" stroke={TEXT} strokeWidth={5} />
    <rect x={60} y={-16} width={14} height={32} rx={4} fill={TEXT} />
    {[0, 1, 2].map((i) => <rect key={i} x={-58 + i * 38} y={-28} width={30} height={56} rx={5} fill={DC} />)}
  </g>
);
export const House: React.FC<{ cx: number; cy: number; s: number; lit?: boolean }> = ({ cx, cy, s, lit = true }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <path d="M-90 10 L0 -70 L90 10 L90 80 L-90 80 Z" fill="#F7F3EA" stroke={TEXT} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-20} y={22} width={40} height={58} rx={4} fill={lit ? "#FFD24A" : OFF} stroke={TEXT} strokeWidth={4} />
    <rect x={44} y={20} width={30} height={30} fill={lit ? "#FFD24A" : OFF} stroke={TEXT} strokeWidth={4} />
  </g>
);
export const Clock: React.FC<{ cx: number; cy: number; s: number; text: string; bad?: boolean }> = ({ cx, cy, s, text, bad }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <rect x={-80} y={-44} width={160} height={88} rx={14} fill="#2A2F2C" stroke={TEXT} strokeWidth={5} />
    <text x={0} y={20} fontFamily={FONT} fontWeight={800} fontSize={58} fill={bad ? ROUGH : "#7CF2A6"} textAnchor="middle" letterSpacing={3}>{text}</text>
  </g>
);
export const Dimmer: React.FC<{ cx: number; cy: number; s: number; flick: number }> = ({ cx, cy, s, flick }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    <rect x={-58} y={-80} width={116} height={160} rx={16} fill="#F7F3EA" stroke={TEXT} strokeWidth={5} />
    <circle r={34} fill={M2} stroke={TEXT} strokeWidth={4} /><line x1={0} y1={0} x2={0} y2={-26} stroke={TEXT} strokeWidth={6} strokeLinecap="round" transform="rotate(35)" />
    <circle cx={0} cy={-52} r={0} />
    <g transform="translate(110 -10)"><Bulb cx={0} cy={0} s={0.9} flick={flick} /></g>
  </g>
);
export const Check: React.FC<{ cx: number; cy: number; s: number; c?: string; p?: number }> = ({ cx, cy, s, c = GOOD, p = 1 }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s * (0.5 + 0.5 * p)})`} opacity={p}>
    <circle r={30} fill={c} /><path d="M-14 0 L-4 11 L15 -10" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
/** moving chevrons along a horizontal line (current direction) */
export const Chevrons: React.FC<{ x0: number; x1: number; y: number; dir: 1 | -1; t: number; c: string; n?: number; sz?: number; speed?: number }> = ({ x0, x1, y, dir, t, c, n = 6, sz = 22, speed = 160 }) => {
  const L = x1 - x0, gap = L / n; const off = (((t * speed * dir) % gap) + gap) % gap;
  return <g fill="none" stroke={c} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">{Array.from({ length: n + 1 }).map((_, i) => {
    const x = x0 + ((i * gap + off) % (L + gap)); if (x < x0 || x > x1) return null;
    return <path key={i} d={`M${x - dir * sz * 0.5} ${y - sz} L${x + dir * sz * 0.5} ${y} L${x - dir * sz * 0.5} ${y + sz}`} />;
  })}</g>;
};
export const ChipIcon: React.FC<{ cx: number; cy: number; s: number }> = ({ cx, cy, s }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`}>
    {[-30, 0, 30].map((v) => <g key={v}><line x1={v} y1={-58} x2={v} y2={-40} stroke={TEXT} strokeWidth={6} strokeLinecap="round" /><line x1={v} y1={40} x2={v} y2={58} stroke={TEXT} strokeWidth={6} strokeLinecap="round" /><line x1={-58} y1={v} x2={-40} y2={v} stroke={TEXT} strokeWidth={6} strokeLinecap="round" /><line x1={40} y1={v} x2={58} y2={v} stroke={TEXT} strokeWidth={6} strokeLinecap="round" /></g>)}
    <rect x={-42} y={-42} width={84} height={84} rx={12} fill="#2A2F2C" stroke={TEXT} strokeWidth={5} />
    <text x={0} y={11} fontFamily={FONT} fontWeight={800} fontSize={30} fill="#7CF2A6" textAnchor="middle">CHIP</text>
  </g>
);
export const CoilIcon: React.FC<{ cx: number; cy: number; s: number }> = ({ cx, cy, s }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`} fill="none" stroke={TEXT} strokeWidth={7} strokeLinecap="round">
    <line x1={-90} y1={0} x2={-60} y2={0} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${-60 + i * 30} 0 a15 22 0 1 1 30 0`} />)}
    <line x1={60} y1={0} x2={90} y2={0} />
  </g>
);
export const CapIcon: React.FC<{ cx: number; cy: number; s: number }> = ({ cx, cy, s }) => (
  <g transform={`translate(${cx} ${cy}) scale(${s})`} stroke={TEXT} strokeWidth={7} strokeLinecap="round">
    <line x1={-60} y1={0} x2={-12} y2={0} /><line x1={12} y1={0} x2={60} y2={0} />
    <line x1={-12} y1={-38} x2={-12} y2={38} /><line x1={12} y1={-38} x2={12} y2={38} />
  </g>
);
export const lerpc = lerp;
export const ease = { eo, eb };
