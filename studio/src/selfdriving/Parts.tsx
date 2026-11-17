import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, FPS, INK, NIGHT, NIGHT2, ORANGE, WHITE, rnd } from "./common";

export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
export const useT = () => useCurrentFrame() / FPS;

/* ---------- night blueprint background ---------- */
export const Night: React.FC<{ grid?: number; glow?: string }> = ({ grid = 0.07, glow = "rgba(46,196,241,0.10)" }) => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, ${glow}, transparent 62%)` }} />
    {grid > 0 && (
      <AbsoluteFill style={{
        backgroundImage: `linear-gradient(rgba(46,196,241,${grid}) 2px, transparent 2px), linear-gradient(90deg, rgba(46,196,241,${grid}) 2px, transparent 2px)`,
        backgroundSize: "90px 90px", backgroundPosition: "0 0",
      }} />
    )}
  </AbsoluteFill>
);

/* ---------- a car seen from above (nose points up). w ≈ 130, h ≈ 250 at scale 1 ---------- */
export const CarTop: React.FC<{ x: number; y: number; rot?: number; s?: number; body?: string; dome?: boolean; hazard?: number; glow?: number; brake?: number }> = ({
  x, y, rot = 0, s = 1, body = WHITE, dome = true, hazard = 0, glow = 0, brake = 0,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {glow > 0 && <ellipse cx={0} cy={0} rx={120} ry={180} fill={CYAN} opacity={0.18 * glow} />}
    <rect x={-62} y={-122} width={124} height={244} rx={40} fill={INK} transform="translate(7,9)" opacity={0.6} />
    {/* wheels */}
    {[[-66, -72], [66, -72], [-66, 72], [66, 72]].map(([wx, wy], i) => <rect key={i} x={wx - 12} y={wy - 26} width={24} height={52} rx={8} fill={INK} />)}
    <rect x={-62} y={-122} width={124} height={244} rx={40} fill={body} stroke={INK} strokeWidth={7} />
    {/* windshields */}
    <path d="M -46 -60 Q 0 -84 46 -60 L 40 -26 Q 0 -38 -40 -26 Z" fill={CYAN} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -42 62 Q 0 74 42 62 L 38 36 Q 0 44 -38 36 Z" fill={CYAN} stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={0.85} />
    <rect x={-40} y={-24} width={80} height={58} rx={12} fill={body} stroke={INK} strokeWidth={5} />
    {/* roof LiDAR dome */}
    {dome && <><circle cx={0} cy={4} r={20} fill={NIGHT2} stroke={INK} strokeWidth={6} /><circle cx={0} cy={4} r={8} fill={CYAN} /></>}
    {/* lights */}
    {[-40, 40].map((lx, i) => <ellipse key={i} cx={lx} cy={-112} rx={14} ry={7} fill="#fff6c8" stroke={INK} strokeWidth={4} />)}
    {[-40, 40].map((lx, i) => <ellipse key={i} cx={lx} cy={114} rx={14} ry={6} fill={brake > 0 ? "#ff3048" : "#a3283a"} stroke={INK} strokeWidth={4} />)}
    {hazard > 0 && [[-48, -110], [48, -110], [-48, 112], [48, 112]].map(([hx, hy], i) => (
      <circle key={i} cx={hx} cy={hy} r={30} fill={ORANGE} opacity={0.75 * hazard} />
    ))}
  </g>
);

/* ---------- sensor glyphs (drawn in a 100x100 box centred on 0,0) ---------- */
export type SensorKind = "camera" | "lidar" | "radar" | "ultra" | "gps" | "imu" | "chip";
export const Glyph: React.FC<{ kind: SensorKind; color?: string }> = ({ kind, color = WHITE }) => {
  const st = { fill: "none", stroke: color, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (kind) {
    case "camera": return <g><rect x={-34} y={-22} width={68} height={46} rx={10} {...st} /><circle cx={0} cy={1} r={13} {...st} /><path d="M -14 -22 L -8 -32 L 8 -32 L 14 -22" {...st} /></g>;
    case "lidar": return <g><rect x={-16} y={-8} width={32} height={30} rx={6} {...st} /><path d="M -16 -8 Q 0 -26 16 -8" {...st} />{[-150, -110, -70, -30].map((a) => { const r = (a * Math.PI) / 180; return <line key={a} x1={Math.cos(r) * 28} y1={Math.sin(r) * 28 - 4} x2={Math.cos(r) * 40} y2={Math.sin(r) * 40 - 4} {...st} strokeWidth={5} />; })}</g>;
    case "radar": return <g><circle cx={-26} cy={14} r={6} fill={color} />{[22, 40].map((r) => <path key={r} d={`M ${-26 + r * Math.cos(-1)} ${14 + r * Math.sin(-1)} A ${r} ${r} 0 0 1 ${-26 + r * Math.cos(0.6)} ${14 + r * Math.sin(0.6)}`} {...st} />)}<path d={`M ${-26 + 58 * Math.cos(-0.9)} ${14 + 58 * Math.sin(-0.9)} A 58 58 0 0 1 ${-26 + 58 * Math.cos(0.4)} ${14 + 58 * Math.sin(0.4)}`} {...st} /></g>;
    case "ultra": return <g><circle cx={-22} cy={0} r={11} {...st} />{[16, 30].map((r) => <path key={r} d={`M ${-22 + r * 0.6} ${-r * 0.8} A ${r} ${r} 0 0 1 ${-22 + r * 0.6} ${r * 0.8}`} {...st} />)}<line x1={30} y1={-30} x2={30} y2={30} {...st} strokeWidth={9} /></g>;
    case "gps": return <g><path d="M 0 34 C -10 18 -28 4 -28 -10 A 28 28 0 0 1 28 -10 C 28 4 10 18 0 34 Z" {...st} /><circle cx={0} cy={-10} r={9} {...st} /></g>;
    case "imu": return <g><circle cx={0} cy={0} r={30} {...st} /><ellipse cx={0} cy={0} rx={30} ry={11} {...st} strokeWidth={5} /><ellipse cx={0} cy={0} rx={11} ry={30} {...st} strokeWidth={5} /><circle cx={0} cy={0} r={5} fill={color} /></g>;
    case "chip": return <g><rect x={-24} y={-24} width={48} height={48} rx={7} {...st} /><rect x={-10} y={-10} width={20} height={20} rx={3} fill={color} />{[-12, 0, 12].map((p) => <g key={p}><line x1={p} y1={-24} x2={p} y2={-36} {...st} strokeWidth={5} /><line x1={p} y1={24} x2={p} y2={36} {...st} strokeWidth={5} /><line x1={-24} y1={p} x2={-36} y2={p} {...st} strokeWidth={5} /><line x1={24} y1={p} x2={36} y2={p} {...st} strokeWidth={5} /></g>)}</g>;
  }
};

/** round badge with a glyph and a label underneath (SVG) */
export const Badge: React.FC<{ x: number; y: number; kind: SensorKind; label?: string; s: number; ring?: string; fill?: string; dim?: number }> = ({
  x, y, kind, label, s, ring = CYAN, fill = NIGHT2, dim = 0,
}) => (s <= 0.01 ? null : (
  <g transform={`translate(${x},${y}) scale(${s})`} opacity={1 - dim * 0.7}>
    <circle cx={6} cy={8} r={70} fill={INK} opacity={0.7} />
    <circle cx={0} cy={0} r={70} fill={fill} stroke={ring} strokeWidth={7} />
    <g transform="scale(1.15)"><Glyph kind={kind} /></g>
    {label && (
      <g transform="translate(0,104)">
        <rect x={-label.length * 13 - 18} y={-28} width={label.length * 26 + 36} height={54} rx={27} fill={WHITE} stroke={INK} strokeWidth={5} />
        <text x={0} y={11} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={34} fill={INK}>{label}</text>
      </g>
    )}
  </g>
));

/** pill tag (HTML) */
export const Tag: React.FC<{ x: number; y: number; text: string; s: number; fill?: string; color?: string; size?: number; mono?: boolean; rot?: number }> = ({
  x, y, text, s, fill = WHITE, color = INK, size = 42, mono = false, rot = 0,
}) => (s <= 0.01 ? null : (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`, background: fill, color,
    border: `6px solid ${INK}`, borderRadius: 999, padding: "6px 26px 9px", fontFamily: mono ? MONO : MONT, fontWeight: 800, fontSize: size,
    lineHeight: 1.1, whiteSpace: "nowrap", boxShadow: `6px 7px 0 ${INK}`,
  }}>{text}</div>
));

/** HUD corner brackets around a box (SVG) */
export const Brackets: React.FC<{ x: number; y: number; w: number; h: number; color?: string; len?: number; sw?: number; o?: number }> = ({
  x, y, w, h, color = CYAN, len = 34, sw = 6, o = 1,
}) => (
  <g opacity={o} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round">
    <path d={`M ${x} ${y + len} V ${y} H ${x + len}`} />
    <path d={`M ${x + w - len} ${y} H ${x + w} V ${y + len}`} />
    <path d={`M ${x + w} ${y + h - len} V ${y + h} H ${x + w - len}`} />
    <path d={`M ${x + len} ${y + h} H ${x} V ${y + h - len}`} />
  </g>
);

/** detection box with a label on top (SVG) */
export const DetBox: React.FC<{ x: number; y: number; w: number; h: number; label: string; s: number; color?: string }> = ({ x, y, w, h, label, s, color = CYAN }) => {
  if (s <= 0.01) return null;
  const cx = x + w / 2, cy = y + h / 2;
  return (
    <g transform={`translate(${cx},${cy}) scale(${0.6 + 0.4 * s}) translate(${-cx},${-cy})`} opacity={Math.min(1, s * 1.4)}>
      <rect x={x} y={y} width={w} height={h} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={5} rx={6} />
      <Brackets x={x - 8} y={y - 8} w={w + 16} h={h + 16} color={color} len={24} sw={7} />
      <rect x={x - 3} y={y - 50} width={label.length * 23 + 26} height={44} rx={8} fill={color} />
      <text x={x + 10} y={y - 17} fontFamily={MONT} fontWeight={800} fontSize={32} fill={INK}>{label}</text>
    </g>
  );
};

/** RGB split + jitter glitch around children, strength 0..1 */
export const Glitch: React.FC<React.PropsWithChildren<{ k: number; seed?: number }>> = ({ k, seed = 0, children }) => {
  const f = useCurrentFrame();
  if (k <= 0.01) return <AbsoluteFill>{children}</AbsoluteFill>;
  const j = (n: number) => (rnd(f * 3.1 + n + seed) - 0.5) * 2;
  const dx = j(1) * 26 * k, dy = j(2) * 8 * k;
  const bars = Array.from({ length: 5 }, (_, i) => ({ y: rnd(f * 1.7 + i + seed) * 1920, h: 20 + rnd(f + i * 9) * 90, s: j(i + 7) * 90 * k }));
  return (
    <AbsoluteFill style={{ transform: `translate(${dx}px,${dy}px)` }}>
      <AbsoluteFill style={{ opacity: 0.55 * k, transform: `translateX(${-18 * k}px)`, filter: "sepia(1) saturate(8) hue-rotate(-50deg)", mixBlendMode: "screen" }}>{children}</AbsoluteFill>
      <AbsoluteFill>{children}</AbsoluteFill>
      <AbsoluteFill style={{ opacity: 0.5 * k, transform: `translateX(${18 * k}px)`, filter: "sepia(1) saturate(8) hue-rotate(160deg)", mixBlendMode: "screen" }}>{children}</AbsoluteFill>
      {bars.map((b, i) => (
        <div key={i} style={{ position: "absolute", left: 0, top: b.y, width: 1080, height: b.h, overflow: "hidden", opacity: k }}>
          <div style={{ position: "absolute", left: b.s, top: -b.y, width: 1080, height: 1920 }}>{children}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** small mono HUD text */
export const Hud: React.FC<{ x: number; y: number; text: string; o?: number; color?: string; size?: number; align?: "left" | "right" | "center" }> = ({
  x, y, text, o = 1, color = CYAN, size = 30, align = "left",
}) => (
  <div style={{
    position: "absolute", left: align === "left" ? x : undefined, right: align === "right" ? 1080 - x : undefined, top: y,
    ...(align === "center" ? { left: x, transform: "translateX(-50%)" } : {}),
    fontFamily: MONO, fontWeight: 700, fontSize: size, color, opacity: o, letterSpacing: 2, whiteSpace: "nowrap",
    textShadow: `0 0 14px ${color}88`,
  }}>{text}</div>
);
