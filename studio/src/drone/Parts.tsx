import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, FPS, GREEN, INK, NIGHT, ORANGE, SOIL, SUN, WHITE, clamp } from "./common";

export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
export const useT = () => useCurrentFrame() / FPS;

/** a photo, covering the 1080x1920 frame (1280 wide, shifted by `dx`) */
export const Photo: React.FC<{ file: string; dx?: number; dim?: number; style?: React.CSSProperties }> = ({ file, dx = -100, dim = 0, style }) => (
  <AbsoluteFill style={style}>
    <Img src={staticFile(`drone/${file}`)} style={{ position: "absolute", left: dx, top: 0, width: 1280, height: 1920 }} />
    {dim > 0 && <AbsoluteFill style={{ background: `rgba(7,20,13,${dim})` }} />}
  </AbsoluteFill>
);

/** warm sunrise sky + hills (flat vector scenes) */
export const Sunrise: React.FC<{ t: number; sun?: number }> = ({ t, sun = 0.5 }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ background: "linear-gradient(to bottom, #12333a 0%, #1f5a55 26%, #e9a14a 62%, #ffd98a 78%, #7ccf86 79%, #2e7f4e 100%)" }} />
    <svg width={1080} height={1920} style={FILL}>
      <circle cx={760} cy={900 - sun * 120} r={150} fill="#fff3c4" opacity={0.35} />
      <circle cx={760} cy={900 - sun * 120} r={96} fill="#fff3c4" />
      <path d="M0 1010 Q 260 900 520 990 T 1080 960 V 1920 H 0 Z" fill="#3b9a5c" />
      <path d="M0 1130 Q 300 1040 620 1110 T 1080 1090 V 1920 H 0 Z" fill="#2e8450" />
      {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M ${-100 + i * 140} 1920 L ${420 + i * 40} 1150`} stroke="#44a863" strokeWidth={5} opacity={0.35} />)}
    </svg>
  </AbsoluteFill>
);

/** pill label (HTML) */
export const Pill: React.FC<{ x: number; y: number; text: string; s: number; fill?: string; color?: string; size?: number; rot?: number; mono?: boolean }> = ({
  x, y, text, s, fill = WHITE, color = INK, size = 44, rot = 0, mono = false,
}) => (s <= 0.01 ? null : (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`, background: fill, color,
    border: `6px solid ${INK}`, borderRadius: 999, padding: "6px 26px 9px", fontFamily: mono ? MONO : MONT, fontWeight: 800, fontSize: size,
    lineHeight: 1.1, whiteSpace: "nowrap", boxShadow: `6px 7px 0 ${INK}`,
  }}>{text}</div>
));

export const Hud: React.FC<{ x: number; y: number; text: string; o?: number; color?: string; size?: number; align?: "left" | "right" | "center" }> = ({
  x, y, text, o = 1, color = CYAN, size = 30, align = "left",
}) => (
  <div style={{
    position: "absolute", left: align === "left" ? x : undefined, right: align === "right" ? 1080 - x : undefined, top: y,
    ...(align === "center" ? { left: x, transform: "translateX(-50%)" } : {}),
    fontFamily: MONO, fontWeight: 700, fontSize: size, color, opacity: o, letterSpacing: 2, whiteSpace: "nowrap", textShadow: `0 0 14px ${color}88, 0 2px 0 ${INK}`,
  }}>{text}</div>
);

export const Brackets: React.FC<{ x: number; y: number; w: number; h: number; color?: string; len?: number; sw?: number; o?: number }> = ({
  x, y, w, h, color = CYAN, len = 34, sw = 6, o = 1,
}) => (
  <g opacity={o} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round">
    <path d={`M ${x} ${y + len} V ${y} H ${x + len}`} /><path d={`M ${x + w - len} ${y} H ${x + w} V ${y + len}`} />
    <path d={`M ${x + w} ${y + h - len} V ${y + h} H ${x + w - len}`} /><path d={`M ${x + len} ${y + h} H ${x} V ${y + h - len}`} />
  </g>
);

/** a drone seen from above (centre 0,0, about 200 px across). spin = time for rotor blur */
export const DroneTop: React.FC<{ t: number; s?: number; spray?: number; color?: string }> = ({ t, s = 1, spray = 0, color = WHITE }) => (
  <g transform={`scale(${s})`}>
    {spray > 0 && <rect x={-110} y={0} width={220} height={120 * spray} rx={30} fill={GREEN} opacity={0.28} />}
    <g stroke={INK} strokeWidth={7} strokeLinecap="round">
      <line x1={-80} y1={-80} x2={80} y2={80} /><line x1={80} y1={-80} x2={-80} y2={80} />
    </g>
    {[[-80, -80], [80, -80], [-80, 80], [80, 80]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x},${y})`}>
        <circle r={44} fill="rgba(246,248,238,0.22)" stroke={INK} strokeWidth={5} />
        <g transform={`rotate(${t * 900 + i * 40})`}><rect x={-44} y={-4} width={88} height={8} rx={4} fill={INK} opacity={0.75} /></g>
        <circle r={7} fill={INK} />
      </g>
    ))}
    <rect x={-44} y={-44} width={88} height={88} rx={22} fill={color} stroke={INK} strokeWidth={7} />
    <circle r={13} fill={CYAN} stroke={INK} strokeWidth={4} /><circle cx={0} cy={-30} r={5} fill={ORANGE} />
  </g>
);

/** a drone from the side (centre 0,0, ~260 wide) */
export const DroneSide: React.FC<{ t: number; s?: number; spray?: number; tilt?: number }> = ({ t, s = 1, spray = 0, tilt = 0 }) => (
  <g transform={`scale(${s}) rotate(${tilt})`}>
    {spray > 0 && [-90, -30, 30, 90].map((x, i) => (
      <g key={i} opacity={spray}>
        <path d={`M ${x} 56 L ${x - 34} 190 L ${x + 34} 190 Z`} fill={CYAN} opacity={0.16} />
        {Array.from({ length: 5 }).map((_, k) => { const p = ((t * 2.2 + k / 5 + i * 0.13) % 1); return <circle key={k} cx={x + (k - 2) * 9 * p} cy={60 + p * 140} r={3 + p * 2} fill={CYAN} opacity={1 - p} />; })}
      </g>
    ))}
    <g stroke={INK} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
      <line x1={-110} y1={-30} x2={110} y2={-30} />
      <line x1={-110} y1={-30} x2={-110} y2={-52} /><line x1={110} y1={-30} x2={110} y2={-52} />
      <rect x={-70} y={-48} width={140} height={46} rx={20} fill={WHITE} />
      <rect x={-52} y={0} width={104} height={54} rx={14} fill="#dff3ff" />
      <rect x={-46} y={26 - 4 * Math.sin(t * 3)} width={92} height={22 + 4 * Math.sin(t * 3)} rx={8} fill={CYAN} opacity={0.75} />
      <circle cx={0} cy={-26} r={8} fill={ORANGE} />
    </g>
    {[-110, 110].map((x, i) => <g key={i} transform={`translate(${x},-58)`}><ellipse rx={74} ry={7 + 2 * Math.sin(t * 40 + i)} fill="rgba(246,248,238,0.55)" stroke={INK} strokeWidth={3} /></g>)}
  </g>
);

/** simple flat person (feet at 0,0, ~330 tall). pose: 'tablet' | 'jug' */
export const Person: React.FC<{ s?: number; shirt?: string; skin?: string; hat?: string; pose?: "tablet" | "jug" | "stand"; t?: number }> = ({ s = 1, shirt = ORANGE, skin = "#e0a77a", hat = SUN, pose = "stand", t = 0 }) => (
  <g transform={`scale(${s})`} stroke={INK} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round">
    <rect x={-34} y={-130} width={26} height={130} rx={10} fill="#25405a" /><rect x={8} y={-130} width={26} height={130} rx={10} fill="#25405a" />
    <rect x={-52} y={-250} width={104} height={140} rx={34} fill={shirt} />
    {pose === "tablet" && <>
      <path d="M -40 -220 L -70 -150 L -20 -140" fill="none" stroke={shirt} strokeWidth={26} /><path d="M 40 -220 L 64 -160 L 20 -150" fill="none" stroke={shirt} strokeWidth={26} />
      <rect x={-34} y={-190} width={72} height={52} rx={8} fill={INK} stroke={CYAN} strokeWidth={5} /><circle cx={4} cy={-164} r={6 + 2 * Math.sin(t * 6)} fill={CYAN} stroke="none" />
    </>}
    {pose === "jug" && <>
      <path d="M -40 -220 L -64 -150" fill="none" stroke={shirt} strokeWidth={26} /><path d="M 40 -220 L 78 -160 L 84 -120" fill="none" stroke={shirt} strokeWidth={26} />
      <rect x={60} y={-140} width={60} height={86} rx={12} fill="#dff3ff" /><rect x={66} y={-96} width={48} height={36} rx={6} fill={CYAN} stroke="none" opacity={0.85} /><rect x={74} y={-156} width={32} height={16} rx={5} fill={INK} />
    </>}
    {pose === "stand" && <><path d="M -40 -220 L -62 -140" fill="none" stroke={shirt} strokeWidth={26} /><path d="M 40 -220 L 62 -140" fill="none" stroke={shirt} strokeWidth={26} /></>}
    <circle cx={0} cy={-290} r={42} fill={skin} />
    <path d="M -56 -296 Q 0 -352 56 -296 Z" fill={hat} /><rect x={-70} y={-300} width={140} height={14} rx={7} fill={hat} />
    <circle cx={-14} cy={-286} r={4} fill={INK} stroke="none" /><circle cx={14} cy={-286} r={4} fill={INK} stroke="none" />
  </g>
);

/** tractor (side, ~300 wide, ground at 0) */
export const Tractor: React.FC<{ s?: number; t?: number; color?: string }> = ({ s = 1, t = 0, color = ORANGE }) => (
  <g transform={`scale(${s})`} stroke={INK} strokeWidth={7} strokeLinejoin="round">
    <rect x={-60} y={-190} width={100} height={90} rx={12} fill={color} /><rect x={-48} y={-180} width={70} height={60} rx={8} fill="#cfeaf2" />
    <rect x={-150} y={-120} width={250} height={70} rx={16} fill={color} />
    <circle cx={-90} cy={-60} r={64} fill="#2b2b2b" /><circle cx={-90} cy={-60} r={26} fill={SUN} />
    <circle cx={80} cy={-34} r={36} fill="#2b2b2b" /><circle cx={80} cy={-34} r={14} fill={SUN} />
    <g transform={`rotate(${t * 120} -90 -60)`}><line x1={-90} y1={-120} x2={-90} y2={0} stroke={INK} strokeWidth={5} /><line x1={-150} y1={-60} x2={-30} y2={-60} stroke={INK} strokeWidth={5} /></g>
  </g>
);

/** water bucket with level 0..1 (centre-bottom at 0,0, w x h) */
export const Bucket: React.FC<{ w?: number; h?: number; level: number; color?: string; t?: number }> = ({ w = 200, h = 240, level, color = CYAN, t = 0 }) => {
  const lv = clamp(level), top = -h * lv;
  return (
    <g>
      <clipPath id={`bk${w}${h}`}><path d={`M ${-w / 2} ${-h} L ${-w / 2 + 14} 0 L ${w / 2 - 14} 0 L ${w / 2} ${-h} Z`} /></clipPath>
      <path d={`M ${-w / 2} ${-h} L ${-w / 2 + 14} 0 L ${w / 2 - 14} 0 L ${w / 2} ${-h} Z`} fill="rgba(246,248,238,0.12)" />
      <g clipPath={`url(#bk${w}${h})`}>
        <rect x={-w / 2} y={top} width={w} height={h} fill={color} opacity={0.9} />
        <path d={`M ${-w / 2} ${top} q ${w / 8} ${-8 * Math.sin(t * 5)} ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0 t ${w / 4} 0 V ${top + 20} H ${-w / 2} Z`} fill={WHITE} opacity={0.35} />
      </g>
      <path d={`M ${-w / 2} ${-h} L ${-w / 2 + 14} 0 L ${w / 2 - 14} 0 L ${w / 2} ${-h}`} fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <rect x={-w / 2 - 6} y={-h - 10} width={w + 12} height={14} rx={7} fill={WHITE} stroke={INK} strokeWidth={6} />
    </g>
  );
};

export const Crop: React.FC<{ s?: number; sway?: number }> = ({ s = 1, sway = 0 }) => (
  <g transform={`scale(${s}) rotate(${sway})`} stroke={INK} strokeWidth={5} strokeLinejoin="round">
    <path d="M0 0 Q -6 -80 0 -150" fill="none" stroke={GREEN} strokeWidth={14} />
    <path d="M0 -30 Q -50 -50 -70 -100 Q -20 -90 0 -30 Z" fill={GREEN} /><path d="M0 -60 Q 50 -80 74 -130 Q 20 -118 0 -60 Z" fill="#6bf0a2" />
    <path d="M0 -150 Q -24 -176 0 -214 Q 24 -176 0 -150 Z" fill={SUN} />
  </g>
);
export const unused = [MONT, NIGHT, SOIL];
