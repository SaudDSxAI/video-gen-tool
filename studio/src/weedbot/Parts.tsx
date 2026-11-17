import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { MONO, MONT, DISPLAY } from "../fonts";
import { AMBER, BG, BG2, CYAN, CYAN2, DIM, FPS, GREEN, GRID, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, prog, rnd } from "./common";

export const useT = () => useCurrentFrame() / FPS;
export const FULL = { position: "absolute" as const, left: 0, top: 0, width: 1920, height: 1080 };

/* ------------------------------------------------------------------ background */
export const Bg: React.FC<{ t?: number; tint?: string }> = ({ t = 0, tint = "#0f1418" }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #1a252d 0%, ${tint} 70%)` }} />
    <svg width={1920} height={1080} style={FULL}>
      <defs>
        <pattern id="g1" width={40} height={40} patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke={GRID} strokeWidth={1} /></pattern>
        <pattern id="g2" width={200} height={200} patternUnits="userSpaceOnUse"><path d="M 200 0 L 0 0 0 200" fill="none" stroke="#273842" strokeWidth={1.5} /></pattern>
      </defs>
      <rect width={1920} height={1080} fill="url(#g1)" />
      <rect width={1920} height={1080} fill="url(#g2)" />
      <rect x={0} y={((t * 60) % 1300) - 200} width={1920} height={2} fill={CYAN} opacity={0.05} />
    </svg>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
  </AbsoluteFill>
);

/** the permanent honest tag */
export const Tag: React.FC<{ o?: number }> = ({ o = 1 }) => (
  <div style={{ position: "absolute", left: 56, top: 40, opacity: o, display: "flex", alignItems: "center", gap: 12, fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 5, color: AMBER }}>
    <div style={{ width: 14, height: 14, borderRadius: 7, background: AMBER, boxShadow: `0 0 14px ${AMBER}` }} />CONCEPT
  </div>
);

export const Chip: React.FC<{ x: number; y: number; text: string; s?: number; color?: string; size?: number; align?: "left" | "center" | "right"; fill?: string }> = ({
  x, y, text, s = 1, color = AMBER, size = 30, align = "left", fill = "rgba(15,20,24,0.82)",
}) => (s <= 0.01 ? null : (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(${align === "center" ? "-50%" : align === "right" ? "-100%" : "0"},-50%) scale(${s})`, transformOrigin: align === "center" ? "50% 50%" : align === "right" ? "100% 50%" : "0% 50%",
    background: fill, border: `2px solid ${color}`, color, borderRadius: 10, padding: "6px 18px 8px", fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: 2, whiteSpace: "nowrap",
    boxShadow: `0 0 22px ${color}33`,
  }}>{text}</div>
));

export const Title: React.FC<{ x: number; y: number; text: string; o?: number; size?: number; color?: string; align?: "left" | "center" | "right"; sub?: string }> = ({
  x, y, text, o = 1, size = 54, color = TEXT, align = "left", sub,
}) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `translateX(${align === "center" ? "-50%" : align === "right" ? "-100%" : "0"}) translateY(${(1 - o) * 14}px)`, fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color, letterSpacing: -0.5, lineHeight: 1.05, textAlign: align, whiteSpace: "nowrap", textShadow: "0 3px 24px rgba(0,0,0,0.6)" }}>
    {text}
    {sub && <div style={{ fontFamily: MONO, fontWeight: 500, fontSize: size * 0.42, color: DIM, letterSpacing: 3, marginTop: 10 }}>{sub}</div>}
  </div>
);

/* ------------------------------------------------------------------ photo cards & full-bleed photos */
export const FullPhoto: React.FC<React.PropsWithChildren<{ file: string; t: number; from: number; to: number; z0?: number; z1?: number; x0?: number; x1?: number; y0?: number; y1?: number; dim?: number; filter?: string; ease?: (x: number) => number }>> = ({
  file, t, from, to, z0 = 1.04, z1 = 1.14, x0 = 0, x1 = 0, y0 = 0, y1 = 0, dim = 0, filter, ease = eio, children,
}) => {
  const p = ease(clamp((t - from) / (to - from)));
  const z = z0 + (z1 - z0) * p, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p;
  /* the picture is drawn at 1944 x 1296 (cover); children use the picture's own 1536 x 1024 coordinates */
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -12, top: -108, width: 1944, height: 1296, transform: `translate(${x}px,${y}px) scale(${z})`, transformOrigin: "972px 648px" }}>
        <Img src={staticFile(`weedbot/${file}`)} style={{ position: "absolute", left: 0, top: 0, width: 1944, height: 1296, filter }} />
        {dim > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(15,20,24,${dim})` }} />}
        <svg viewBox="0 0 1536 1024" width={1944} height={1296} style={{ position: "absolute", left: 0, top: 0 }}>{children}</svg>
      </div>
    </AbsoluteFill>
  );
};

export const PhotoCard: React.FC<{ file: string; x: number; y: number; w: number; h: number; t: number; from: number; to: number; o?: number; bracket?: string; z0?: number; z1?: number; label?: string; filter?: string; rot?: number; ox0?: number; ox1?: number }> = ({
  file, x, y, w, h, t, from, to, o = 1, bracket = AMBER, z0 = 1.05, z1 = 1.18, label, filter, rot = 0, ox0 = 0, ox1 = 0,
}) => {
  const p = clamp((t - from) / (to - from));
  const z = z0 + (z1 - z0) * p;
  if (o <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: o, transform: `rotate(${rot}deg)`, borderRadius: 14, overflow: "hidden", border: `3px solid ${bracket}`, boxShadow: `0 20px 60px rgba(0,0,0,0.55), 0 0 30px ${bracket}33` }}>
      <Img src={staticFile(`weedbot/${file}`)} style={{ position: "absolute", left: (ox0 + (ox1 - ox0) * p) - w * 0.05, top: -h * 0.05, width: w * 1.1, height: h * 1.1, objectFit: "cover", transform: `scale(${z})`, filter }} />
      {label && <div style={{ position: "absolute", left: 14, bottom: 12, fontFamily: MONO, fontWeight: 700, fontSize: 22, letterSpacing: 3, color: TEXT, background: "rgba(15,20,24,0.78)", padding: "4px 12px", borderRadius: 6 }}>{label}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ the parts tray */
export type PartKey = "chassis" | "wheels" | "solar" | "battery" | "tank" | "computer" | "cams" | "leds" | "nozzles" | "gps" | "lidar" | "radar";
export const TRAY: { key: PartKey; label: string }[] = [
  { key: "solar", label: "SOLAR" }, { key: "battery", label: "BATTERY" }, { key: "tank", label: "TANK" }, { key: "computer", label: "AI CHIP" },
  { key: "cams", label: "CAMERAS" }, { key: "leds", label: "LEDS" }, { key: "nozzles", label: "NOZZLES" }, { key: "gps", label: "GPS" },
  { key: "lidar", label: "LIDAR" }, { key: "radar", label: "RADAR" },
];
export const Glyph: React.FC<{ k: PartKey; c: string }> = ({ k, c }) => {
  const p = { fill: "none", stroke: c, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (k) {
    case "solar": return <g {...p}><path d="M-18 8 L-12 -10 H18 L12 8 Z" /><path d="M-5 8 L-1 -10 M6 8 L9 -10 M-15 -1 H15" strokeWidth={2} /></g>;
    case "battery": return <g {...p}><rect x={-18} y={-10} width={32} height={20} rx={3} /><path d="M18 -4 V4" /><path d="M-10 -4 V4 M-3 -4 V4 M4 -4 V4" strokeWidth={2.5} /></g>;
    case "tank": return <g {...p}><path d="M-12 -12 H12 V12 H-12 Z" /><path d="M-12 0 H12" strokeWidth={2} /><path d="M-5 -16 H5" /></g>;
    case "computer": return <g {...p}><rect x={-12} y={-12} width={24} height={24} rx={3} /><path d="M-6 -6 H6 V6 H-6 Z" strokeWidth={2} /><path d="M-16 -6 H-12 M-16 0 H-12 M-16 6 H-12 M12 -6 H16 M12 0 H16 M12 6 H16 M-6 -16 V-12 M0 -16 V-12 M6 -16 V-12 M-6 12 V16 M0 12 V16 M6 12 V16" strokeWidth={2} /></g>;
    case "cams": return <g {...p}><rect x={-16} y={-9} width={32} height={20} rx={4} /><circle cx={0} cy={1} r={6} /><path d="M-8 -9 L-5 -14 H5 L8 -9" strokeWidth={2} /></g>;
    case "leds": return <g {...p}><circle cx={0} cy={0} r={5} /><path d="M0 -9 V-15 M0 9 V15 M-9 0 H-15 M9 0 H15 M-7 -7 L-11 -11 M7 -7 L11 -11 M-7 7 L-11 11 M7 7 L11 11" strokeWidth={2.5} /></g>;
    case "nozzles": return <g {...p}><path d="M-16 -10 H16" /><path d="M-10 -10 V0 M0 -10 V2 M10 -10 V0" /><path d="M-10 6 V12 M0 8 V14 M10 6 V12" strokeWidth={2} strokeDasharray="2 4" /></g>;
    case "gps": return <g {...p}><circle cx={0} cy={0} r={6} /><circle cx={0} cy={0} r={13} strokeWidth={2} /><path d="M0 -17 V-11 M0 11 V17 M-17 0 H-11 M11 0 H17" strokeWidth={2.5} /></g>;
    case "lidar": return <g {...p}><ellipse cx={0} cy={-4} rx={11} ry={5} /><path d="M-11 -4 V8 M11 -4 V8" /><ellipse cx={0} cy={8} rx={11} ry={5} /></g>;
    case "radar": return <g {...p}><path d="M-14 8 A 16 16 0 0 1 14 8" /><path d="M-8 8 A 9 9 0 0 1 8 8" strokeWidth={2.5} /><circle cx={0} cy={8} r={2.5} /></g>;
    default: return <g />;
  }
};
export const Tray: React.FC<{ t: number; at: Partial<Record<PartKey, number>>; o?: number }> = ({ t, at, o = 1 }) => {
  const n = TRAY.length, w = 112, x0 = 960 - (n * w) / 2;
  return (
    <svg width={1920} height={1080} style={{ ...FULL, opacity: o, pointerEvents: "none" }}>
      <rect x={x0 - 20} y={978} width={n * w + 40} height={86} rx={18} fill="rgba(10,14,17,0.82)" stroke="#2a3a44" strokeWidth={2} />
      {TRAY.map((p, i) => {
        const a = at[p.key]; const on = a !== undefined && t >= a;
        const k = on ? clamp((t - a!) / 0.5) : 0;
        const cx = x0 + i * w + w / 2;
        const glow = on ? Math.max(0, 1 - (t - a!) / 1.4) : 0;
        const c = on ? (p.key === "solar" ? SUN : AMBER) : "#34454f";
        return (
          <g key={p.key} transform={`translate(${cx},1008)`}>
            {glow > 0 && <circle r={20 + glow * 24} fill="none" stroke={c} strokeWidth={3} opacity={glow * 0.8} />}
            <g transform={`scale(${on ? 0.8 + 0.2 * eo(k) : 0.8})`} opacity={on ? 1 : 0.55}><Glyph k={p.key} c={c} /></g>
            <text y={44} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={13} letterSpacing={2} fill={on ? TEXT : "#4a5d68"}>{p.label}</text>
          </g>
        );
      })}
    </svg>
  );
};

/* ------------------------------------------------------------------ the robot blueprint (side view), drawn in a 1000 x 560 box */
export const ANCHOR = {
  solar: { x: 500, y: 200 }, battery: { x: 425, y: 282 }, computer: { x: 630, y: 282 }, tank: { x: 130, y: 272 }, cams: { x: 850, y: 270 },
  leds: { x: 520, y: 362 }, nozzles: { x: 520, y: 405 }, gps: { x: 230, y: 150 }, lidar: { x: 500, y: 150 }, radar: { x: 625, y: 176 },
  wheelF: { x: 740, y: 440 }, wheelR: { x: 260, y: 440 },
};
export type RobotProps = {
  r?: Partial<Record<PartKey, number>>; dy?: number; ang?: number[]; spray?: number[]; glow?: Partial<Record<PartKey | "motors", number>>;
  wheelRot?: number; lidarRot?: number; batt?: number; tank?: number; ledOn?: number; sunHit?: number; lift?: number; bodyOffsetY?: number;
  wheelR?: number; stroke?: number; dim?: number; nozzleTilt?: number;
};
const dash = (p: number): React.CSSProperties => ({ strokeDasharray: 1, strokeDashoffset: 1 - clamp(p) });

export const RobotSide: React.FC<RobotProps & { x: number; y: number; s: number }> = ({
  x, y, s, r = {}, dy = 0, ang = [], spray = [], glow = {}, wheelRot = 0, lidarRot = 0, batt = 0.8, tank = 0.8, ledOn = 0, sunHit = 0, lift = 0, wheelR = 92, stroke = 4, dim = 1, nozzleTilt = 0,
}) => {
  const g = (k: PartKey | "motors") => glow[k] ?? 0;
  const R = (k: PartKey) => (r[k] === undefined ? 1 : r[k]!);
  const wc = (k: PartKey | "motors") => (g(k) > 0 ? mix(AMBER, "#fff1c4", g(k)) : AMBER);
  const nW = 9;
  const barY = 400 + dy;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} opacity={dim}>
      {/* ground */}
      <path d="M-40 535 H1040" stroke="#2c3d47" strokeWidth={2} strokeDasharray="10 8" opacity={R("wheels") * 0.8} />
      {/* wheels + rocker arms */}
      <g opacity={R("wheels")}>
        {[ANCHOR.wheelR, ANCHOR.wheelF].map((w, i) => (
          <g key={i} transform={`translate(${w.x},${w.y + lift * 0})`}>
            <circle r={wheelR} fill="rgba(255,176,32,0.04)" stroke={AMBER} strokeWidth={stroke} pathLength={1} style={dash(R("wheels"))} />
            <circle r={wheelR - 16} fill="none" stroke={AMBER} strokeWidth={2} opacity={0.5} />
            <g transform={`rotate(${wheelRot})`}>
              {Array.from({ length: 16 }).map((_, k) => <path key={k} d={`M ${wheelR - 15} 0 L ${wheelR - 2} 0`} stroke={AMBER} strokeWidth={4} opacity={0.8} transform={`rotate(${k * 22.5})`} />)}
              <circle r={30} fill="#10161a" stroke={wc("motors")} strokeWidth={stroke - 1} />
              <path d="M-14 0 H14 M0 -14 V14" stroke={wc("motors")} strokeWidth={3} />
            </g>
            {g("motors") > 0 && <circle r={34 + g("motors") * 14} fill="none" stroke={SUN} strokeWidth={3} opacity={g("motors") * 0.7} />}
          </g>
        ))}
        <path d="M300 336 L 262 440 M 700 336 L 738 440" stroke={AMBER} strokeWidth={stroke} fill="none" strokeLinecap="round" pathLength={1} style={dash(R("wheels"))} />
        <circle cx={300} cy={336} r={9} fill={BG} stroke={AMBER} strokeWidth={3} /><circle cx={700} cy={336} r={9} fill={BG} stroke={AMBER} strokeWidth={3} />
      </g>
      {/* chassis */}
      <path d="M150 300 L190 222 L812 222 L862 300 L862 342 L150 342 Z" fill="rgba(255,176,32,0.07)" stroke={AMBER} strokeWidth={stroke} strokeLinejoin="round" pathLength={1} style={dash(R("chassis"))} opacity={R("chassis") > 0 ? 1 : 0} />
      <path d="M190 262 H820 M150 300 H862" stroke={AMBER} strokeWidth={1.5} opacity={0.35 * R("chassis")} />
      {/* tank */}
      <g opacity={R("tank")} transform={`translate(${(1 - R("tank")) * -60},0)`}>
        <rect x={78} y={198} width={96} height={138} rx={12} fill="rgba(79,216,255,0.08)" stroke={CYAN} strokeWidth={stroke - 1} />
        <rect x={86} y={206 + (1 - tank) * 122} width={80} height={Math.max(0, tank * 122)} rx={7} fill={CYAN} opacity={0.38} />
        <path d="M105 190 H147 V198 H105 Z" fill="none" stroke={CYAN} strokeWidth={3} />
        <path d="M86 240 H100 M86 270 H100 M86 300 H100" stroke={CYAN2} strokeWidth={2} opacity={0.6} />
        {g("tank") > 0 && <rect x={74} y={194} width={104} height={146} rx={14} fill="none" stroke={CYAN2} strokeWidth={3} opacity={g("tank")} />}
      </g>
      {/* battery */}
      <g opacity={R("battery")} transform={`translate(0,${(1 - R("battery")) * 20})`}>
        <rect x={330} y={246} width={190} height={74} rx={8} fill="rgba(255,216,77,0.07)" stroke={mix(SUN, "#fff", g("battery") * 0.6)} strokeWidth={stroke - 1} />
        <path d="M520 270 H534 V296 H520" fill="none" stroke={SUN} strokeWidth={3} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={340 + i * 35} y={256} width={28} height={54} rx={4} fill={SUN} opacity={clamp(batt * 5 - i, 0, 1) * 0.75 + 0.08} />)}
      </g>
      {/* computer */}
      <g opacity={R("computer")} transform={`translate(${(1 - R("computer")) * 40},0)`}>
        <rect x={576} y={248} width={116} height={72} rx={8} fill="rgba(79,216,255,0.07)" stroke={mix(CYAN, "#fff", g("computer") * 0.6)} strokeWidth={stroke - 1} />
        <rect x={602} y={262} width={64} height={44} rx={5} fill="none" stroke={CYAN} strokeWidth={2.5} />
        {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M ${586 + i * 16} 248 V 240 M ${586 + i * 16} 320 V 328`} stroke={CYAN} strokeWidth={2.5} opacity={0.7} />)}
        <path d="M612 284 H656 M612 292 H640" stroke={CYAN2} strokeWidth={2} opacity={0.7} />
      </g>
      {/* solar roof */}
      <g opacity={R("solar")} transform={`translate(0,${(1 - eo(R("solar"))) * -70})`}>
        <path d="M168 220 L190 190 H810 L836 220 Z" fill="#0e2a46" stroke={SUN} strokeWidth={stroke - 1} strokeLinejoin="round" />
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M ${215 + i * 66} 191 L ${200 + i * 70} 219`} stroke={SUN} strokeWidth={1.4} opacity={0.55} />)}
        <path d="M180 205 H826" stroke={SUN} strokeWidth={1.2} opacity={0.5} />
        {sunHit > 0 && <path d="M190 190 H810 L836 220 H168 Z" fill={SUN} opacity={0.12 + 0.2 * sunHit} />}
        {sunHit > 0 && <rect x={170 + ((sunHit * 1.7) % 1) * 600} y={190} width={60} height={30} fill="url(#shine)" opacity={0.65} />}
      </g>
      <defs><linearGradient id="shine" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset="0.5" stopColor="#fff" stopOpacity={0.9} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient></defs>
      {/* gps mast */}
      <g opacity={R("gps")} transform={`translate(0,${(1 - R("gps")) * 16})`}>
        <path d="M230 190 V150" stroke={AMBER} strokeWidth={3} /><path d="M214 150 A16 16 0 0 1 246 150 Z" fill="rgba(255,176,32,0.15)" stroke={wc("gps")} strokeWidth={3} />
        {g("gps") > 0 && [1, 2].map((k) => <path key={k} d={`M ${230 - 12 - k * 14} ${142 - k * 4} A ${22 + k * 14} ${22 + k * 14} 0 0 1 ${230 + 12 + k * 14} ${142 - k * 4}`} fill="none" stroke={CYAN} strokeWidth={2.5} opacity={g("gps") * (1 - k * 0.3)} />)}
      </g>
      {/* lidar */}
      <g opacity={R("lidar")} transform={`translate(0,${(1 - R("lidar")) * 24})`}>
        <path d="M468 190 V166 H532 V190" fill="rgba(255,176,32,0.1)" stroke={AMBER} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={500} cy={166} rx={32} ry={8} fill="#10161a" stroke={wc("lidar")} strokeWidth={3} />
        <path d="M468 178 H532" stroke={AMBER} strokeWidth={2} opacity={0.6} />
        <circle cx={500 + Math.cos(lidarRot) * 24} cy={166 + Math.sin(lidarRot) * 5} r={3.5} fill={RED} />
      </g>
      {/* radar */}
      <g opacity={R("radar")} transform={`translate(0,${(1 - R("radar")) * 20})`}>
        <rect x={580} y={174} width={90} height={16} rx={4} fill="rgba(255,176,32,0.12)" stroke={wc("radar")} strokeWidth={3} />
        <path d="M592 182 H658" stroke={AMBER} strokeWidth={2} strokeDasharray="4 6" opacity={0.7} />
      </g>
      {/* front cameras */}
      <g opacity={R("cams")} transform={`translate(${(1 - R("cams")) * 26},0)`}>
        {[252, 290].map((cy, i) => (
          <g key={i}><rect x={836} y={cy - 13} width={30} height={26} rx={5} fill="#10161a" stroke={wc("cams")} strokeWidth={3} /><circle cx={851} cy={cy} r={7} fill="none" stroke={CYAN} strokeWidth={2.5} /></g>
        ))}
      </g>
      {/* belly camera pod + led ring */}
      <g opacity={Math.max(R("cams"), R("leds"))}>
        <path d="M486 342 L494 366 H546 L554 342" fill="rgba(255,176,32,0.08)" stroke={AMBER} strokeWidth={3} strokeLinejoin="round" opacity={R("cams")} />
        <circle cx={520} cy={364} r={12} fill="#10161a" stroke={CYAN} strokeWidth={3} opacity={R("cams")} />
        <g opacity={R("leds")}>
          {Array.from({ length: 8 }).map((_, i) => { const a = (i / 8) * Math.PI * 2; return <circle key={i} cx={520 + Math.cos(a) * 26} cy={364 + Math.sin(a) * 8} r={3.4} fill={ledOn > 0 ? "#fff" : "#4a5d68"} opacity={ledOn > 0 ? 0.55 + 0.45 * ledOn : 0.8} />; })}
          {ledOn > 0 && <ellipse cx={520} cy={364} rx={44 + ledOn * 30} ry={14 + ledOn * 10} fill="#fff" opacity={0.12 * ledOn} />}
        </g>
      </g>
      {/* nozzle rails + bar + nozzles */}
      <g opacity={R("nozzles")} transform={`translate(0,${(1 - R("nozzles")) * -30})`}>
        <path d={`M356 342 V ${barY + 8} M684 342 V ${barY + 8}`} stroke={AMBER} strokeWidth={stroke - 1} />
        <path d="M356 352 V420 M684 352 V420" stroke={AMBER} strokeWidth={10} opacity={0.12} />
        <rect x={330} y={barY} width={380} height={14} rx={5} fill="#10161a" stroke={AMBER} strokeWidth={stroke - 1} />
        {Array.from({ length: nW }).map((_, i) => {
          const nx = 352 + i * 37;
          const a = ((ang[i] ?? 0) + nozzleTilt * Math.sin(i * 1.7)) * (Math.PI / 180);
          const L = 34;
          const ex = nx + Math.sin(a) * L, ey = barY + 14 + Math.cos(a) * L;
          const sp = spray[i] ?? 0;
          return (
            <g key={i} opacity={clamp((R("nozzles") * 10) - i * 0.6, 0, 1)}>
              <circle cx={nx} cy={barY + 14} r={7} fill="#10161a" stroke={SUN} strokeWidth={2.5} />
              <path d={`M ${nx} ${barY + 14} L ${ex} ${ey}`} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
              <circle cx={ex} cy={ey} r={3} fill={CYAN2} />
              {sp > 0.01 && (
                <path d={`M ${ex} ${ey} L ${ex + Math.sin(a) * 20 * sp - 9 * sp} ${Math.min(530, ey + 80 * sp)} L ${ex + Math.sin(a) * 20 * sp + 9 * sp} ${Math.min(530, ey + 80 * sp)} Z`} fill={CYAN} opacity={0.55} />
              )}
            </g>
          );
        })}
        {g("nozzles") > 0 && <rect x={324} y={barY - 6} width={392} height={26} rx={9} fill="none" stroke={CYAN2} strokeWidth={3} opacity={g("nozzles")} />}
      </g>
    </g>
  );
};
/** blend two #rrggbb colours */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

/* ------------------------------------------------------------------ top-down sprites */
export const CropTop: React.FC<{ x: number; y: number; s?: number; rot?: number; o?: number }> = ({ x, y, s = 1, rot = 0, o = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx={0} cy={-13} rx={7.5} ry={15} fill="#3fa862" stroke="#79e09f" strokeWidth={1.2} transform={`rotate(${a})`} />)}
    <circle r={4} fill="#a6f0c0" />
  </g>
);
export const WeedTop: React.FC<{ x: number; y: number; s?: number; rot?: number; o?: number; color?: string }> = ({ x, y, s = 1, rot = 0, o = 1, color = MAGENTA }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    {[0, 51, 103, 154, 206, 257, 309].map((a) => <path key={a} d="M0 0 L-6 -10 L-3 -20 L0 -26 L3 -20 L6 -10 Z" fill={color} fillOpacity={0.55} stroke={color} strokeWidth={1.4} transform={`rotate(${a})`} />)}
    <circle r={3.5} fill="#fff" opacity={0.8} />
  </g>
);
export const Droplet: React.FC<{ x: number; y: number; s?: number; o?: number; color?: string }> = ({ x, y, s = 1, o = 1, color = CYAN }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} d="M0 -14 C 8 -2 10 4 10 8 A10 10 0 0 1 -10 8 C -10 4 -8 -2 0 -14 Z" fill={color} fillOpacity={0.85} stroke={CYAN2} strokeWidth={1.5} opacity={o} />
);

/** top-down farm ground: soil with furrows; rows horizontal */
export const SoilField: React.FC<{ x: number; y: number; w: number; h: number; rows?: number; scrollX?: number }> = ({ x, y, w, h, rows = 5, scrollX = 0 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill="#2b1f18" />
    {Array.from({ length: rows }).map((_, i) => {
      const ry = y + (h / rows) * (i + 0.5);
      return <rect key={i} x={x} y={ry - 14} width={w} height={28} fill="#3a291f" />;
    })}
    {Array.from({ length: 70 }).map((_, i) => <circle key={i} cx={x + ((rnd(i) * w + scrollX) % w + w) % w} cy={y + rnd(i + 99) * h} r={1.6 + rnd(i + 5) * 2} fill="#4a362a" opacity={0.7} />)}
  </g>
);

/* ------------------------------------------------------------------ phone with a notification */
export const Phone: React.FC<{ x: number; y: number; s?: number; o?: number; title?: string; body?: string; color?: string; card?: number; map?: React.ReactNode; rot?: number }> = ({
  x, y, s = 1, o = 1, title, body, color = AMBER, card = 0, map, rot = 0,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    <rect x={-130} y={-260} width={260} height={520} rx={36} fill="#0a0f12" stroke="#3a4d58" strokeWidth={5} />
    <rect x={-116} y={-246} width={232} height={492} rx={26} fill="#10191e" />
    <rect x={-34} y={-238} width={68} height={10} rx={5} fill="#05080a" />
    {map}
    {title && (
      <g transform={`translate(0,${-170 + (1 - eo(card)) * -60})`} opacity={clamp(card * 2)}>
        <rect x={-104} y={-40} width={208} height={106} rx={16} fill="#1c2a33" stroke={color} strokeWidth={3} />
        <circle cx={-80} cy={-14} r={9} fill={color} />
        <text x={-60} y={-8} fontFamily={MONT} fontWeight={800} fontSize={20} fill={TEXT}>{title}</text>
        <text x={-88} y={26} fontFamily={MONO} fontWeight={500} fontSize={17} fill={DIM}>{body}</text>
        <text x={-88} y={50} fontFamily={MONO} fontWeight={500} fontSize={14} fill={color}>now</text>
      </g>
    )}
  </g>
);

export { AMBER, BG, BG2, CYAN, CYAN2, DIM, GREEN, GRID, MAGENTA, RED, SUN, TEXT };
export const ease = { eio, eo, prog };
