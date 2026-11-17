import React from "react";
import { C, FONT, clamp, eo, eb, prog } from "./common";

export const Txt: React.FC<{
  x: number; y: number; size: number; color?: string; weight?: number; anchor?: "start" | "middle" | "end"; o?: number; children: React.ReactNode; spacing?: number;
}> = ({ x, y, size, color = C.ink, weight = 700, anchor = "middle", o = 1, children, spacing = 0 }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={weight} fontSize={size} fill={color} opacity={o} letterSpacing={spacing}>{children}</text>
);

export type Kind = "CPU" | "GPU" | "NPU" | "TPU";

/** pins around a square */
const Pins: React.FC<{ s: number; col: string; n?: number }> = ({ s, col, n = 6 }) => {
  const h = s / 2, L = 16, out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const p = -h + ((i + 1) * s) / (n + 1);
    out.push(<line key={"a" + i} x1={p} y1={-h - L} x2={p} y2={-h} stroke={col} strokeWidth={5} />);
    out.push(<line key={"b" + i} x1={p} y1={h} x2={p} y2={h + L} stroke={col} strokeWidth={5} />);
    out.push(<line key={"c" + i} x1={-h - L} y1={p} x2={-h} y2={p} stroke={col} strokeWidth={5} />);
    out.push(<line key={"d" + i} x1={h} y1={p} x2={h + L} y2={p} stroke={col} strokeWidth={5} />);
  }
  return <>{out}</>;
};

/** A chip drawing centred at (x, y). fill 0..1 draws the inside, glow adds a ring. */
export const Chip: React.FC<{ kind: Kind; x: number; y: number; s?: number; o?: number; fill?: number; glow?: number; t?: number; hot?: number }> = ({
  kind, x, y, s = 300, o = 1, fill = 1, glow = 0, t = 0, hot = 0,
}) => {
  const h = s / 2, pad = s * 0.12, iw = s - 2 * pad, ix = -h + pad, iy = -h + pad;
  let inner: React.ReactNode = null;
  if (kind === "CPU") {
    const g = iw * 0.05, cw = (iw - g) / 2;
    inner = [0, 1, 2, 3].map((k) => {
      const r = Math.floor(k / 2), c = k % 2;
      const op = 0.5 + 0.45 * hot * (k === 0 ? 1 : 0.7) + (k === 0 ? 0.1 : 0);
      return <rect key={k} x={ix + c * (cw + g)} y={iy + r * (cw + g)} width={cw} height={cw} rx={s * 0.045} fill={C.mint} opacity={clamp(op) * clamp(fill * 4 - k * 0.5)} />;
    });
  } else if (kind === "GPU") {
    const n = 8, g = iw * 0.02, cw = (iw - g * (n - 1)) / n;
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const idx = r * n + c;
      const blink = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(t * 6 + idx * 0.9)) * hot + 0.25 * (1 - hot) * (((r * 7 + c * 3) % 5) / 4);
      cells.push(<rect key={idx} x={ix + c * (cw + g)} y={iy + r * (cw + g)} width={cw} height={cw} rx={cw * 0.18} fill={C.warm} opacity={clamp(blink) * clamp(fill * 3 - idx / 32)} />);
    }
    inner = cells;
  } else if (kind === "NPU") {
    const n = 4, g = iw * 0.045, mw = iw * 0.62, cw = (mw - g * (n - 1)) / n;
    const cells: React.ReactNode[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      cells.push(<rect key={r * n + c} x={ix + c * (cw + g)} y={iy + r * (cw + g)} width={cw} height={cw} rx={cw * 0.18} fill="none" stroke={C.mint} strokeWidth={s * 0.012} opacity={clamp(fill * 3 - (r * n + c) / 10)} />);
      cells.push(<text key={"t" + r * n + c} x={ix + c * (cw + g) + cw / 2} y={iy + r * (cw + g) + cw / 2 + s * 0.026} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={s * 0.07} fill={C.mint} opacity={clamp(fill * 3 - (r * n + c) / 10)}>{((r * 3 + c * 2) % 9) + 1}</text>);
    }
    const bx = ix + iw * 0.70;
    inner = (<>{cells}{[0.35, 0.55, 0.25].map((hh, i) => {
      const bh = iw * hh * 1.2 * (0.8 + 0.2 * Math.sin(t * 4 + i) * hot + 0.2 * hot);
      return <rect key={"b" + i} x={bx + i * (s * 0.085)} y={iy + mw - bh} width={s * 0.06} height={bh} rx={s * 0.015} fill={C.warm} opacity={fill} />;
    })}</>);
  } else {
    const n = 6, gp = iw / (n - 1);
    const lines: React.ReactNode[] = [], dots: React.ReactNode[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const px = ix + c * gp, py = iy + r * gp;
      if (c < n - 1) lines.push(<line key={"h" + r + c} x1={px + 9} y1={py} x2={px + gp - 9} y2={py} stroke={C.mint} strokeWidth={3} opacity={0.5 * fill} />);
      if (r < n - 1) lines.push(<line key={"v" + r + c} x1={px} y1={py + 9} x2={px} y2={py + gp - 9} stroke={C.mint} strokeWidth={3} opacity={0.5 * fill} />);
      const lit = hot > 0 && ((c + r - Math.floor(t * 5)) % 6 + 6) % 6 === 0;
      dots.push(<circle key={"d" + r + c} cx={px} cy={py} r={s * 0.03} fill={lit ? C.warm : C.mint} opacity={fill} />);
    }
    inner = <>{lines}{dots}</>;
  }
  return (
    <g transform={`translate(${x},${y})`} opacity={o}>
      {glow > 0 && <rect x={-h - 14} y={-h - 14} width={s + 28} height={s + 28} rx={s * 0.12} fill="none" stroke={C.mint} strokeWidth={4} opacity={glow * 0.6} />}
      <Pins s={s} col={C.line} />
      <rect x={-h} y={-h} width={s} height={s} rx={s * 0.09} fill={C.chip} stroke={C.mint} strokeWidth={5} />
      {inner}
    </g>
  );
};

/** rounded card behind content */
export const Card: React.FC<{ x: number; y: number; w: number; h: number; stroke?: string; o?: number; r?: number }> = ({ x, y, w, h, stroke = C.line, o = 1, r = 28 }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={C.card} stroke={stroke} strokeWidth={3.5} opacity={o} />
);

export const Pill: React.FC<{ x: number; y: number; text: string; o?: number; color?: string; size?: number; fillBg?: boolean }> = ({ x, y, text, o = 1, color = C.mint, size = 34, fillBg = false }) => {
  const w = text.length * size * 0.6 + 52, h = size * 1.7;
  return (
    <g opacity={o} transform={`translate(${x},${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fillBg ? color : C.card} stroke={color} strokeWidth={3} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={size} fill={fillBg ? C.bg : color}>{text}</text>
    </g>
  );
};

/** scene window: fades in/out around [a,b] (voice seconds) */
export const useWin = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) => {
  const o = eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));
  return { o, on: t >= a - 0.01 && t <= b + 0.01 };
};

export const appear = (t: number, at: number, d = 0.45) => eb(prog(t, at, at + d));
export const fadeIn = (t: number, at: number, d = 0.4) => eo(prog(t, at, at + d));

export const Title: React.FC<{ y?: number; big: string; sub?: string; o?: number; bigColor?: string; size?: number }> = ({ y = 250, big, sub, o = 1, bigColor = C.mint, size = 104 }) => (
  <g opacity={o}>
    <Txt x={530} y={y} size={size} color={bigColor}>{big}</Txt>
    {sub && <Txt x={530} y={y + 62} size={40} color={C.mute} weight={500}>{sub}</Txt>}
  </g>
);

export const Laptop: React.FC<{ x: number; y: number; s?: number; o?: number; screen?: React.ReactNode; glow?: number }> = ({ x, y, s = 1, o = 1, screen, glow = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <rect x={-250} y={-170} width={500} height={320} rx={22} fill={C.chip} stroke={glow > 0 ? C.mint : C.line} strokeWidth={6} />
    <rect x={-228} y={-148} width={456} height={276} rx={10} fill={C.bg} />
    {screen}
    <path d="M-300 160 L300 160 L270 190 L-270 190 Z" fill={C.card} stroke={C.line} strokeWidth={5} />
  </g>
);

export const Cloud: React.FC<{ x: number; y: number; s?: number; o?: number; color?: string }> = ({ x, y, s = 1, o = 1, color = C.mute }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={o}>
    <path d="M-110 40 a50 50 0 0 1 10 -98 a75 75 0 0 1 140 -18 a55 55 0 0 1 20 116 Z" fill={C.card} stroke={color} strokeWidth={6} strokeLinejoin="round" />
  </g>
);

export const Cross: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 60, o = 1 }) => (
  <g opacity={o} stroke={C.warm} strokeWidth={9} strokeLinecap="round">
    <line x1={x - s} y1={y - s} x2={x + s} y2={y + s} />
    <line x1={x - s} y1={y + s} x2={x + s} y2={y - s} />
  </g>
);
