import React from "react";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, WHITE, rnd } from "./common";

const PCB = "#1f7a6a";

/* ---------- a microchip (centre 0,0). size = side in px ---------- */
export const Chip: React.FC<{ size?: number; glow?: number; die?: string; pins?: number }> = ({ size = 120, glow = 0, die = CYAN, pins = 6 }) => {
  const h = size / 2, pl = size * 0.16;
  return (
    <g>
      {glow > 0 && <rect x={-h - 30} y={-h - 30} width={size + 60} height={size + 60} rx={30} fill={die} opacity={0.22 * glow} />}
      {Array.from({ length: pins }).map((_, i) => {
        const p = -h + size * 0.16 + (i * (size * 0.68)) / (pins - 1);
        return (
          <g key={i} stroke={INK} strokeWidth={4} fill="#d6d9ee">
            <rect x={p - 5} y={-h - pl} width={10} height={pl} rx={2} /><rect x={p - 5} y={h} width={10} height={pl} rx={2} />
            <rect x={-h - pl} y={p - 5} width={pl} height={10} rx={2} /><rect x={h} y={p - 5} width={pl} height={10} rx={2} />
          </g>
        );
      })}
      <rect x={-h} y={-h} width={size} height={size} rx={size * 0.1} fill="#1b1a40" stroke={INK} strokeWidth={6} />
      <rect x={-h * 0.55} y={-h * 0.55} width={size * 0.55} height={size * 0.55} rx={size * 0.05} fill="none" stroke={die} strokeWidth={4} />
      <rect x={-h * 0.25} y={-h * 0.25} width={size * 0.25} height={size * 0.25} rx={4} fill={die} />
      <circle cx={-h + size * 0.12} cy={-h + size * 0.12} r={size * 0.04} fill={WHITE} />
    </g>
  );
};

/* ---------- TV remote (centre 0,0; 150 x 430) ---------- */
export const Remote: React.FC<{ press?: number; led?: number }> = ({ press = 0, led = 0 }) => (
  <g>
    <rect x={-75} y={-215} width={150} height={430} rx={46} fill="#2c2a62" stroke={INK} strokeWidth={8} />
    <circle cx={0} cy={-180} r={9} fill={led > 0 ? "#ffe8a0" : "#4a3a3a"} stroke={INK} strokeWidth={3} />
    <circle cx={0} cy={-120} r={28} fill={press > 0 ? "#ff7a86" : RED} stroke={INK} strokeWidth={6} transform={`scale(${1 - 0.12 * press})`} />
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-52 + c * 38} y={-60 + r * 38} width={30} height={26} rx={8} fill={NIGHT3} stroke={INK} strokeWidth={4} />))}
    <circle cx={0} cy={118} r={34} fill={NIGHT3} stroke={INK} strokeWidth={5} />
    <rect x={-34} y={166} width={68} height={22} rx={10} fill={NIGHT3} stroke={INK} strokeWidth={4} />
  </g>
);

export const TV: React.FC<{ on?: number; w?: number }> = ({ on = 0, w = 330 }) => {
  const h = w * 0.6;
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill="#101030" stroke={INK} strokeWidth={8} />
      <rect x={-w / 2 + 14} y={-h / 2 + 14} width={w - 28} height={h - 28} rx={8} fill={on > 0.5 ? CYAN : "#06061c"} opacity={on > 0.5 ? 0.9 : 1} />
      {on > 0.5 && <>
        <path d={`M ${-w / 2 + 40} ${h / 2 - 50} l 60 -70 l 40 40 l 50 -90 l 80 120 z`} fill={NIGHT} opacity={0.55} />
        <circle cx={w / 2 - 70} cy={-h / 2 + 50} r={20} fill="#ffd34d" />
      </>}
      <rect x={-50} y={h / 2} width={100} height={18} rx={6} fill="#2c2a62" stroke={INK} strokeWidth={5} />
    </g>
  );
};

/* ---------- Raspberry-Pi-style board (centre 0,0; 520 x 340) ---------- */
export const Board: React.FC<{ blink?: number }> = ({ blink = 0 }) => (
  <g>
    <rect x={-260} y={-170} width={520} height={340} rx={26} fill={PCB} stroke={INK} strokeWidth={8} />
    {[[-230, -140], [230, -140], [-230, 140], [230, 140]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill="#0b3b33" stroke={INK} strokeWidth={4} />)}
    {/* GPIO pin header */}
    <rect x={-230} y={-165} width={430} height={50} rx={6} fill={INK} />
    {Array.from({ length: 20 }).map((_, i) => <g key={i}><rect x={-218 + i * 21} y={-158} width={9} height={14} fill="#ffd34d" /><rect x={-218 + i * 21} y={-138} width={9} height={14} fill="#ffd34d" /></g>)}
    {/* main chip + memory */}
    <rect x={-70} y={-70} width={120} height={120} rx={10} fill="#c9ccdf" stroke={INK} strokeWidth={6} />
    <rect x={-45} y={-45} width={70} height={70} rx={6} fill="#a8abc4" />
    <rect x={100} y={-60} width={90} height={70} rx={8} fill="#1b1a40" stroke={INK} strokeWidth={5} />
    {/* ports */}
    <rect x={-250} y={-30} width={80} height={90} rx={8} fill="#cfd2e6" stroke={INK} strokeWidth={5} />
    <rect x={-250} y={74} width={70} height={60} rx={8} fill="#cfd2e6" stroke={INK} strokeWidth={5} />
    <rect x={150} y={60} width={110} height={70} rx={8} fill="#cfd2e6" stroke={INK} strokeWidth={5} />
    <rect x={-130} y={110} width={150} height={52} rx={6} fill="#0b0b22" stroke={INK} strokeWidth={4} />
    <circle cx={-155} cy={-80} r={9} fill={blink > 0 ? "#7dffb6" : "#2b6b4f"} /><circle cx={-130} cy={-80} r={9} fill={blink > 0.5 ? "#ff8c32" : "#6b3a1d"} />
  </g>
);

/* ---------- phone (centre 0,0; 300 x 600) ---------- */
export const Phone: React.FC<{ xray?: number; children?: React.ReactNode }> = ({ xray = 0, children }) => (
  <g>
    <rect x={-150} y={-300} width={300} height={600} rx={50} fill={xray > 0.5 ? "rgba(46,196,241,0.10)" : "#1a1840"} stroke={xray > 0.5 ? CYAN : INK} strokeWidth={xray > 0.5 ? 6 : 10} />
    {xray < 0.5 && <rect x={-134} y={-284} width={268} height={568} rx={38} fill="#0d0c2c" />}
    <rect x={-40} y={-282} width={80} height={20} rx={10} fill={INK} opacity={1 - xray} />
    {children}
  </g>
);

/* ---------- laptop (centre of the screen at 0,0). open 0..1 ---------- */
export const Laptop: React.FC<{ open: number; children?: React.ReactNode }> = ({ open, children }) => {
  const k = Math.max(0.02, open);
  return (
    <g>
      <g transform={`translate(0,200) scale(1,${k})`}>
        <rect x={-290} y={-400} width={580} height={400} rx={26} fill="#1a1840" stroke={INK} strokeWidth={9} />
        <rect x={-268} y={-378} width={536} height={356} rx={12} fill="#0d0c2c" />
        {open > 0.9 && <g transform="translate(0,-200)">{children}</g>}
      </g>
      <path d="M -350 200 L 350 200 L 400 250 Q 400 268 380 268 L -380 268 Q -400 268 -400 250 Z" fill="#c9ccdf" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <rect x={-60} y={206} width={120} height={14} rx={7} fill="#9a9dbb" />
    </g>
  );
};

/* ---------- mainframe cabinet (tall black "big iron", centre-bottom at 0,0) ---------- */
export const Cabinet: React.FC<{ w?: number; h?: number; t: number; seed?: number; accent?: string }> = ({ w = 200, h = 440, t, seed = 0, accent = ORANGE }) => (
  <g>
    <rect x={-w / 2 + 8} y={-h + 10} width={w} height={h} rx={12} fill={INK} opacity={0.6} />
    <rect x={-w / 2} y={-h} width={w} height={h} rx={12} fill="#16153a" stroke={INK} strokeWidth={7} />
    <rect x={-w / 2 + 12} y={-h + 14} width={w - 24} height={h - 28} rx={8} fill="#0e0d2b" stroke="#2f2c78" strokeWidth={3} />
    {Array.from({ length: Math.floor((h - 70) / 34) }).map((_, i) => (
      <g key={i} transform={`translate(0,${-h + 40 + i * 34})`}>
        <rect x={-w / 2 + 24} y={0} width={w - 48} height={22} rx={5} fill="#1e1c52" stroke="#2f2c78" strokeWidth={2} />
        {[0, 1, 2, 3].map((k) => { const on = rnd(i * 7 + k + seed + Math.floor(t * 6 + i * 0.3 + k)) > 0.45; return <circle key={k} cx={-w / 2 + 44 + k * 18} cy={11} r={4.5} fill={on ? (k % 2 ? accent : GREEN) : "#33306e"} />; })}
        <rect x={w / 2 - 80} y={7} width={44} height={8} rx={3} fill="#2f2c78" />
      </g>
    ))}
  </g>
);

/* ---------- little pictograms ---------- */
export const Bank: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`} stroke={INK} strokeWidth={6} strokeLinejoin="round">
    <path d="M -90 -20 L 0 -90 L 90 -20 Z" fill={WHITE} />
    {[-60, -20, 20, 60].map((x) => <rect key={x} x={x - 11} y={-14} width={22} height={74} fill={WHITE} />)}
    <rect x={-100} y={64} width={200} height={26} rx={4} fill={WHITE} />
    <circle cx={0} cy={-44} r={10} fill={ORANGE} />
  </g>
);
export const Plane: React.FC<{ s?: number; rot?: number }> = ({ s = 1, rot = 0 }) => (
  <g transform={`rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={6} strokeLinejoin="round" fill={WHITE}>
    <path d="M 0 -100 Q 16 -100 16 -70 L 16 -20 L 100 30 L 100 52 L 16 24 L 16 70 L 40 90 L 40 106 L 0 94 L -40 106 L -40 90 L -16 70 L -16 24 L -100 52 L -100 30 L -16 -20 L -16 -70 Q -16 -100 0 -100 Z" />
  </g>
);

export const Gear: React.FC<{ r?: number; rot?: number; color?: string }> = ({ r = 40, rot = 0, color = CYAN }) => (
  <g transform={`rotate(${rot})`} fill={color} stroke={INK} strokeWidth={5}>
    {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-r * 0.16} y={-r * 1.18} width={r * 0.32} height={r * 0.4} rx={3} transform={`rotate(${i * 45})`} />)}
    <circle r={r} /><circle r={r * 0.4} fill={NIGHT} />
  </g>
);

/* label pill used all over the video (HTML) */
export const Pill: React.FC<{ x: number; y: number; text: string; s: number; fill?: string; color?: string; size?: number; rot?: number; mono?: boolean }> = ({
  x, y, text, s, fill = WHITE, color = INK, size = 44, rot = 0, mono = false,
}) => (s <= 0.01 ? null : (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`, background: fill, color,
    border: `6px solid ${INK}`, borderRadius: 999, padding: "6px 26px 9px", fontFamily: mono ? MONO : MONT, fontWeight: 800, fontSize: size,
    lineHeight: 1.1, whiteSpace: "nowrap", boxShadow: `6px 7px 0 ${INK}`,
  }}>{text}</div>
));
