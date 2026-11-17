import React from "react";
import { MZ } from "./mazeData";
import { INK, BLUE, ORANGE, GREEN, RED, clamp, lerp } from "./Parts";

export const GOLD = "#FFC83D";
export const MX = 77, MY = 420, CS = 185;
export const cxy = (c: number, r: number): [number, number] => [MX + CS * (c + 0.5), MY + CS * (r + 0.5)];
export type Cell = readonly [number, number] | number[];

/** position along a cell path; u in 0..1 */
export function pathPoint(cells: readonly Cell[], u: number): [number, number, number] {
  const n = cells.length - 1;
  const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const a = cxy(cells[i][0], cells[i][1]), b = cxy(cells[i + 1][0], cells[i + 1][1]);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])];
}
export function pathD(cells: readonly Cell[], u = 1): string {
  const n = cells.length - 1, f = clamp(u) * n;
  let d = "";
  for (let i = 0; i <= Math.floor(f) && i <= n; i++) {
    const p = cxy(cells[i][0], cells[i][1]);
    d += `${i ? "L" : "M"}${p[0]} ${p[1]} `;
  }
  if (f < n) {
    const [x, y] = pathPoint(cells, u);
    d += `L${x} ${y}`;
  }
  return d;
}

export const Robot: React.FC<{ x: number; y: number; s?: number; mood?: "happy" | "sad" | "think" | "normal"; rot?: number; o?: number; flip?: boolean }> = ({ x, y, s = 1, mood = "normal", rot = 0, o = 1, flip = false }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s})`} opacity={o}>
    <ellipse cx={0} cy={62} rx={46} ry={9} fill={INK} opacity={0.14} />
    <rect x={-30} y={44} width={22} height={14} rx={7} fill={INK} />
    <rect x={8} y={44} width={22} height={14} rx={7} fill={INK} />
    <line x1={0} y1={-46} x2={0} y2={-64} stroke={INK} strokeWidth={6} strokeLinecap="round" />
    <circle cx={0} cy={-68} r={9} fill={ORANGE} stroke={INK} strokeWidth={5} />
    <rect x={-48} y={-46} width={96} height={96} rx={30} fill={BLUE} stroke={INK} strokeWidth={6} />
    <rect x={-35} y={-33} width={70} height={42} rx={18} fill="#141B45" />
    {mood === "happy" ? (
      <>
        <path d="M -22 -10 Q -15 -22 -8 -10" fill="none" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
        <path d="M 8 -10 Q 15 -22 22 -10" fill="none" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
      </>
    ) : mood === "sad" ? (
      <>
        <path d="M -22 -14 Q -15 -4 -8 -14" fill="none" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
        <path d="M 8 -14 Q 15 -4 22 -14" fill="none" stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx={-15} cy={-12} r={mood === "think" ? 6 : 8} fill={ORANGE} />
        <circle cx={15} cy={-12} r={mood === "think" ? 6 : 8} fill={ORANGE} />
      </>
    )}
    <circle cx={0} cy={30} r={8} fill={GREEN} stroke="#fff" strokeWidth={3} />
  </g>
);

export const Coin: React.FC<{ x: number; y: number; r?: number; pulse?: number; o?: number }> = ({ x, y, r = 40, pulse = 0, o = 1 }) => (
  <g opacity={o} transform={`translate(${x} ${y}) scale(${1 + 0.08 * pulse})`}>
    <circle r={r + 12 * pulse} fill={GOLD} opacity={0.25 * pulse} />
    <circle r={r} fill={GOLD} stroke={INK} strokeWidth={6} />
    <circle r={r * 0.68} fill="none" stroke={INK} strokeWidth={4} opacity={0.5} />
    <path d={`M ${-r * 0.3} ${-r * 0.1} L 0 ${-r * 0.4} L 0 ${r * 0.4}`} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
    <circle cx={-r * 0.45} cy={-r * 0.5} r={r * 0.12} fill="#fff" opacity={0.8} />
  </g>
);

export const Maze: React.FC<{ glow?: number; flash?: number; flashColor?: string; hotWall?: [number, number, number, number] | null; hotP?: number; showCoinCell?: boolean }> = ({ glow = 0, flash = 0, flashColor = GREEN, hotWall = null, hotP = 0 }) => {
  const { C, R } = MZ;
  const W = C * CS, H = R * CS;
  const lines: React.ReactNode[] = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (MZ.right[r][c] && c < C - 1) lines.push(<line key={`r${r}_${c}`} x1={MX + (c + 1) * CS} y1={MY + r * CS} x2={MX + (c + 1) * CS} y2={MY + (r + 1) * CS} stroke={INK} strokeWidth={14} strokeLinecap="round" />);
    if (MZ.down[r][c] && r < R - 1) lines.push(<line key={`d${r}_${c}`} x1={MX + c * CS} y1={MY + (r + 1) * CS} x2={MX + (c + 1) * CS} y2={MY + (r + 1) * CS} stroke={INK} strokeWidth={14} strokeLinecap="round" />);
  }
  return (
    <g>
      <rect x={MX - 18} y={MY - 18} width={W + 36} height={H + 36} rx={46} fill="#fff" stroke={BLUE} strokeWidth={6 + 8 * glow} opacity={1} style={{ filter: "drop-shadow(0 18px 36px rgba(26,34,80,0.22))" }} />
      {flash > 0 && <rect x={MX - 18} y={MY - 18} width={W + 36} height={H + 36} rx={46} fill={flashColor} opacity={0.22 * flash} />}
      <rect x={MX + 6} y={MY + 6} width={CS - 12} height={CS - 12} rx={26} fill={BLUE} opacity={0.14} />
      <rect x={MX + (C - 1) * CS + 6} y={MY + (R - 1) * CS + 6} width={CS - 12} height={CS - 12} rx={26} fill={GOLD} opacity={0.28} />
      <rect x={MX} y={MY} width={W} height={H} rx={30} fill="none" stroke={INK} strokeWidth={16} />
      {lines}
      {hotWall && hotP > 0 && <line x1={hotWall[0]} y1={hotWall[1]} x2={hotWall[2]} y2={hotWall[3]} stroke={RED} strokeWidth={18 + 8 * hotP} strokeLinecap="round" opacity={hotP} />}
    </g>
  );
};

/** rounded badge in page coordinates */
export const Badge: React.FC<{ x: number; y: number; text: string; color: string; p: number; size?: number; fg?: string }> = ({ x, y, text, color, p, size = 56, fg = "#fff" }) => {
  if (p <= 0) return null;
  const w = text.length * size * 0.62 + 56, h = size * 1.5;
  const sc = 0.6 + 0.4 * Math.min(1, p) + 0.08 * Math.sin(Math.min(1, p) * Math.PI);
  return (
    <g transform={`translate(${x} ${y}) scale(${sc})`} opacity={clamp(p * 3)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={color} stroke="#fff" strokeWidth={6} style={{ filter: "drop-shadow(0 10px 20px rgba(26,34,80,0.25))" }} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily="RlLexend, sans-serif" fontWeight={800} fontSize={size} fill={fg}>{text}</text>
    </g>
  );
};
