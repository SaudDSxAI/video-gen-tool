import React from "react";

/* Simple line + fill electronics icons. Every icon is drawn in a 100x100 box (board: 200x100). */
type P = { size?: number; c?: string; c2?: string; fill?: string; spin?: number };
const SW = 4;

export const IcChip: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE", fill = "#143828" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    {[26, 40, 54, 68].map((p) => (
      <g key={p}>
        <rect x={p} y={8} width={6} height={14} fill={c2} /><rect x={p} y={78} width={6} height={14} fill={c2} />
        <rect x={8} y={p} width={14} height={6} fill={c2} /><rect x={78} y={p} width={14} height={6} fill={c2} />
      </g>
    ))}
    <rect x={20} y={20} width={60} height={60} rx={7} fill={fill} stroke={c} strokeWidth={SW} />
    <circle cx={32} cy={32} r={4} fill={c} />
    <rect x={40} y={42} width={30} height={5} rx={2} fill={c2} /><rect x={40} y={54} width={22} height={5} rx={2} fill={c2} />
  </svg>
);

export const IcBoard: React.FC<P> = ({ size = 200, c = "#C6F24E", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size / 2} viewBox="0 0 200 100">
    <rect x={14} y={8} width={182} height={84} rx={9} fill="#1D6B49" stroke={c} strokeWidth={SW} />
    <rect x={2} y={32} width={30} height={34} rx={3} fill="#C9CEC8" stroke="#8A918A" strokeWidth={3} />
    {Array.from({ length: 11 }).map((_, i) => (
      <g key={i}><rect x={44 + i * 13} y={11} width={8} height={8} fill="#0A1F17" /><rect x={44 + i * 13} y={81} width={8} height={8} fill="#0A1F17" /></g>
    ))}
    <rect x={92} y={34} width={46} height={32} rx={4} fill="#0A1F17" stroke={c2} strokeWidth={3} />
    <circle cx={100} cy={42} r={2.5} fill={c2} />
    <rect x={52} y={40} width={26} height={20} rx={3} fill="#0A1F17" stroke={c} strokeWidth={3} />
    <circle cx={160} cy={36} r={5} fill="#F0A04B" /><circle cx={160} cy={52} r={5} fill={c} />
    <circle cx={26} cy={78} r={0} />
  </svg>
);

export const IcSensor: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={16} y={10} width={68} height={62} rx={7} fill="#1D6B49" stroke={c} strokeWidth={SW} />
    <circle cx={50} cy={38} r={20} fill="#0A1F17" stroke={c2} strokeWidth={3} />
    <circle cx={50} cy={38} r={10} fill="none" stroke={c} strokeWidth={3} /><circle cx={50} cy={38} r={3.5} fill={c} />
    {[30, 50, 70].map((x) => (<g key={x}><rect x={x - 3} y={72} width={6} height={20} fill={c2} /></g>))}
  </svg>
);

export const IcButton: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={14} y={26} width={72} height={58} rx={8} fill="#1D6B49" stroke={c} strokeWidth={SW} />
    <circle cx={50} cy={52} r={22} fill="#0A1F17" stroke={c2} strokeWidth={3} />
    <circle cx={50} cy={52} r={13} fill={c} />
    <rect x={30} y={10} width={6} height={18} fill={c2} /><rect x={64} y={10} width={6} height={18} fill={c2} />
  </svg>
);

export const IcLed: React.FC<P> = ({ size = 100, c = "#F0A04B", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    {[[50, 4, 50, 14], [18, 16, 25, 24], [82, 16, 75, 24], [8, 44, 18, 44], [92, 44, 82, 44]].map((l, i) => (
      <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} stroke={c} strokeWidth={4} strokeLinecap="round" />
    ))}
    <path d="M28 66 V44 a22 22 0 0 1 44 0 V66 Z" fill={c} stroke={c} strokeWidth={SW} />
    <rect x={22} y={64} width={56} height={8} fill={c2} />
    <rect x={38} y={72} width={5} height={22} fill={c2} /><rect x={58} y={72} width={5} height={18} fill={c2} />
  </svg>
);

export const IcMotor: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE", spin = 0 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={6} y={30} width={54} height={40} rx={6} fill="#3a4a42" stroke={c2} strokeWidth={SW} />
    <rect x={52} y={36} width={12} height={28} fill="#7C8A82" />
    <line x1={64} y1={50} x2={80} y2={50} stroke="#C9CEC8" strokeWidth={5} />
    <g transform={`rotate(${spin} 86 50)`}>
      <ellipse cx={86} cy={34} rx={6} ry={15} fill={c} /><ellipse cx={86} cy={66} rx={6} ry={15} fill={c} />
      <circle cx={86} cy={50} r={4} fill="#0A1F17" />
    </g>
    <line x1={6} y1={40} x2={0} y2={40} stroke="#FF6B4A" strokeWidth={4} /><line x1={6} y1={60} x2={0} y2={60} stroke="#F2F2E8" strokeWidth={4} />
  </svg>
);

export const IcDisplay: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={8} y={16} width={84} height={56} rx={6} fill="#0A1F17" stroke={c2} strokeWidth={SW} />
    <rect x={16} y={24} width={68} height={40} rx={3} fill="#143828" />
    <polyline points="20,54 34,40 46,50 60,32 80,44" fill="none" stroke={c} strokeWidth={4} strokeLinejoin="round" strokeLinecap="round" />
    <rect x={42} y={72} width={16} height={10} fill={c2} /><rect x={30} y={82} width={40} height={6} rx={3} fill={c2} />
  </svg>
);

export const IcWifi: React.FC<P> = ({ size = 100, c = "#C6F24E" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M10 38 a58 58 0 0 1 80 0" fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" />
    <path d="M23 54 a40 40 0 0 1 54 0" fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" />
    <path d="M36 70 a22 22 0 0 1 28 0" fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" />
    <circle cx={50} cy={84} r={7} fill={c} />
  </svg>
);

export const IcApps: React.FC<P> = ({ size = 100, c = "#C6F24E", c2 = "#9CC4AE" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={30} y={30} width={60} height={50} rx={5} fill="#0A1F17" stroke={c2} strokeWidth={3} /><rect x={30} y={30} width={60} height={11} fill={c2} />
    <rect x={14} y={16} width={60} height={50} rx={5} fill="#143828" stroke={c} strokeWidth={SW} /><rect x={14} y={16} width={60} height={12} fill={c} />
    <circle cx={22} cy={22} r={2.5} fill="#0A1F17" /><circle cx={30} cy={22} r={2.5} fill="#0A1F17" />
    <rect x={22} y={38} width={34} height={5} rx={2} fill={c2} /><rect x={22} y={48} width={24} height={5} rx={2} fill={c2} />
  </svg>
);

export const IcFolder: React.FC<P> = ({ size = 100, c = "#F0A04B" }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M8 24 h30 l10 10 h44 v50 H8 Z" fill={c} stroke={c} strokeWidth={SW} strokeLinejoin="round" />
    <rect x={8} y={42} width={84} height={42} rx={4} fill="#F7BE78" />
  </svg>
);
