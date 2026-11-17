import React from "react";
import { theme } from "./theme";

/** Simple line icons (64x64). `p` 0..1 draws the strokes on. */
const P: Record<string, React.ReactNode[]> = {
  thermometer: ["M27 40 V14 a5 5 0 0 1 10 0 V40 a11 11 0 1 1 -10 0 Z", "M32 47 V24"],
  drop: ["M32 8 C32 8 14 30 14 42 a18 18 0 0 0 36 0 C50 30 32 8 32 8 Z"],
  bulb: ["M25 52 h14 M22 45 h20", "M32 8 a17 17 0 0 0 -10 31 c2 2 3 4 3 6 h14 c0 -2 1 -4 3 -6 A17 17 0 0 0 32 8 Z"],
  phone: ["M20 6 h24 a4 4 0 0 1 4 4 V54 a4 4 0 0 1 -4 4 H20 a4 4 0 0 1 -4 -4 V10 a4 4 0 0 1 4 -4 Z", "M28 51 h8"],
  lamp: ["M20 10 h24 l9 26 H11 Z", "M32 36 V52 M21 57 h22"],
  chart: ["M8 8 V56 H58", "M14 44 L26 30 L36 38 L54 14"],
  cloud: ["M17 47 a12 12 0 0 1 3 -23 a16 16 0 0 1 30 5 a9 9 0 0 1 -3 18 Z"],
  drone: ["M24 24 h16 v16 h-16 Z", "M24 24 L13 13 M40 24 L51 13 M24 40 L13 51 M40 40 L51 51"],
  gauge: ["M9 47 A24 24 0 1 1 55 47 Z", "M32 41 L45 22"],
  robot: ["M15 22 h34 v28 h-34 Z", "M32 22 V12 M10 31 v11 M54 31 v11", "M24 36 h2 M38 36 h2 M25 44 h14"],
  wifi: ["M8 27 a34 34 0 0 1 48 0", "M17 36 a21 21 0 0 1 30 0", "M26 45 a8 8 0 0 1 12 0"],
};
export const Icon: React.FC<{ name: string; size?: number; color?: string; p?: number; sw?: number; o?: number }> = ({ name, size = 64, color = theme.gold, p = 1, sw = 3, o = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={{ opacity: o, overflow: "visible" }}>
    {name === "gear" ? (
      <g stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none">
        <circle cx={32} cy={32} r={13} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        <circle cx={32} cy={32} r={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i * Math.PI) / 4;
          return <line key={i} x1={32 + Math.cos(a) * 17} y1={32 + Math.sin(a) * 17} x2={32 + Math.cos(a) * 25} y2={32 + Math.sin(a) * 25} strokeWidth={sw * 2} strokeLinecap="butt" opacity={p} />;
        })}
      </g>
    ) : (
      <g stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {(P[name] ?? []).map((d, i) => (
          <path key={i} d={d as string} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
        ))}
        {name === "drone" && [[13, 13], [51, 13], [13, 51], [51, 51]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={7} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />)}
        {name === "gauge" && <circle cx={32} cy={41} r={2.5} fill={color} opacity={p} />}
        {name === "wifi" && <circle cx={32} cy={52} r={2.2} fill={color} opacity={p} />}
        {name === "robot" && <circle cx={32} cy={10} r={3} fill={color} opacity={p} />}
      </g>
    )}
  </svg>
);
