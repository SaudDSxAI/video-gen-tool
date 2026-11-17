import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BG, CARD, DIM, ENT, FPS, GOOD, H, INK, POWER, SIG, SOFT, W, appear, clamp, eb, eo, lerp, prog } from "./common";
import { FONT, loadFonts } from "./fonts";

loadFonts();
export const useT = () => useCurrentFrame() / FPS;
export const FILL = { position: "absolute" as const, left: 0, top: 0, width: W, height: H };

export const Bg: React.FC = () => (
  <svg width={W} height={H} style={FILL}>
    <defs>
      <pattern id="dots" width="60" height="60" patternUnits="userSpaceOnUse"><circle cx="30" cy="30" r="2.4" fill={INK} fillOpacity="0.11" /></pattern>
      <radialGradient id="vig" cx="50%" cy="48%" r="78%"><stop offset="62%" stopColor="#2f5a55" stopOpacity="0" /><stop offset="100%" stopColor="#2f5a55" stopOpacity="0.14" /></radialGradient>
    </defs>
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
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={W} height={H} style={FILL}>{children}</svg>;

/* ---------------- text ---------------- */
type Anchor = "start" | "middle" | "end";
export const mk = (s: string, hi = POWER): React.ReactNode =>
  s.split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={hi}>{p}</tspan> : <tspan key={i}>{p}</tspan>));
export const RT: React.FC<{ t: number; at: number; x: number; y: number; s: number; c?: string; wt?: number; anchor?: Anchor; ls?: number; out?: number; rise?: number; children: React.ReactNode }> = ({ t, at, x, y, s, c = INK, wt = 800, anchor = "middle", ls = 0, out, rise = 26, children }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = appear(t, at);
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={p * o} transform={`translate(0 ${(1 - p) * rise})`}>
      <text x={x} y={y} fontFamily={FONT} fontWeight={wt} fontSize={s} fill={c} textAnchor={anchor} letterSpacing={ls}>{children}</text>
    </g>
  );
};
export type SL = { text: string; at: number };
export const Say: React.FC<{ t: number; lines: SL[]; y?: number; s?: number; lh?: number; out?: number; c?: string; x?: number }> = ({ t, lines, y = 300, s = 72, lh = 88, out, c = INK, x = W / 2 }) => (
  <g>{lines.map((l, i) => <RT key={i} t={t} at={l.at} x={x} y={y + i * lh} s={s} c={c} out={out !== undefined ? out - 0.2 : undefined}>{mk(l.text)}</RT>)}</g>
);
export const Tag: React.FC<{ t: number; at: number; text: string; y?: number; out?: number; c?: string; x?: number }> = ({ t, at, text, y = 215, out, c = SIG, x = W / 2 }) => (
  <RT t={t} at={at} x={x} y={y} s={36} c={c} wt={600} ls={7} out={out} rise={12}>{text}</RT>
);
export const Pill: React.FC<{ t: number; at: number; cx: number; cy: number; text: string; c?: string; s?: number; tc?: string; out?: number; wd?: number }> = ({ t, at, cx, cy, text, c = POWER, s = 40, tc = "#fff", out, wd: fixedW }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const wd = fixedW ?? text.length * s * 0.64 + 60;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.7 + 0.3 * p})`}>
      <rect x={-wd / 2} y={-s * 0.95} width={wd} height={s * 1.9} rx={s * 0.95} fill={c} />
      <text x={0} y={s * 0.36} fontFamily={FONT} fontWeight={800} fontSize={s} fill={tc} textAnchor="middle" letterSpacing={2}>{text}</text>
    </g>
  );
};

/* ---------------- photo cards (square AI product photos) ---------------- */
export const padOf = (cw: number) => Math.round(clamp(cw * 0.045, 7, 16));
export const PhotoCard: React.FC<{ t: number; at: number; name: string; cx: number; cy: number; cw: number; out?: number; filter?: string; glow?: string; glowA?: number; shake?: number; scale?: number; rot?: number; ring?: string; zoom?: number; name2?: string; swapAt?: number }> = ({ t, at, name, cx, cy, cw, out, filter, glow, glowA = 0, shake = 0, scale = 1, rot = 0, ring, zoom = 1, name2, swapAt = 1e9 }) => {
  if (t < at || (out !== undefined && t > out + 0.35)) return null;
  const p = eb(prog(t, at, at + 0.4));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.3) : 1;
  const pad = padOf(cw);
  const sx = shake * Math.sin(t * 70), sy = shake * 0.6 * Math.cos(t * 83);
  const sh = glow && glowA > 0.01 ? `0 0 ${60 * glowA}px ${14 * glowA}px ${glow}, ` : "";
  return (
    <foreignObject x={0} y={0} width={W} height={H} style={{ overflow: "visible" }}><div style={{ position: "relative", width: W, height: H }}>
    <div style={{ position: "absolute", left: cx - cw / 2 - pad, top: cy - cw / 2 - pad + (1 - o) * 50, width: cw + 2 * pad, height: cw + 2 * pad, opacity: clamp(p) * o, transform: `translate(${sx}px, ${sy}px) rotate(${rot}deg) scale(${(0.84 + 0.16 * p) * scale})`, background: CARD, borderRadius: Math.round(cw * 0.09) + 10, boxShadow: `${sh}0 16px 34px rgba(18,54,58,0.22), 0 0 0 ${ring ? 6 : 3}px ${ring ?? "rgba(18,54,58,0.9)"}`, padding: pad, boxSizing: "border-box" }}>
      <div style={{ position: "relative", width: cw, height: cw, overflow: "hidden", borderRadius: Math.round(cw * 0.06) + 4, background: BG }}>
        <Img src={staticFile(`relay/img/${name}.png`)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", filter, transform: `scale(${zoom})` }} />
        {name2 && t >= swapAt ? <Img src={staticFile(`relay/img/${name2}.png`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", filter, opacity: prog(t, swapAt, swapAt + 0.12), transform: `scale(${zoom})` }} /> : null}
      </div>
    </div>
    </div></foreignObject>
  );
};

/* ---------------- wires with flowing chevrons ---------------- */
export type Pt = [number, number];
const segLen = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const totalLen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + segLen(pts[i], p), 0);
export const pointAt = (pts: Pt[], d: number): [number, number, number] => {
  let rem = d;
  for (let i = 1; i < pts.length; i++) {
    const L = segLen(pts[i - 1], pts[i]);
    if (rem <= L || i === pts.length - 1) {
      const k = L === 0 ? 0 : clamp(rem / L, 0, 1);
      return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])];
    }
    rem -= L;
  }
  return [pts[0][0], pts[0][1], 0];
};
const upTo = (pts: Pt[], d: number): Pt[] => {
  const out: Pt[] = [pts[0]];
  let rem = d;
  for (let i = 1; i < pts.length; i++) {
    const L = segLen(pts[i - 1], pts[i]);
    if (rem >= L) { out.push(pts[i]); rem -= L; }
    else { const k = rem / L; out.push([lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]); break; }
  }
  return out;
};
export const Wire: React.FC<{ t: number; at: number; pts: Pt[]; c?: string; sw?: number; dur?: number; flow?: number; speed?: number; out?: number; chev?: string; gap?: number }> = ({ t, at, pts, c = POWER, sw = 26, dur = 0.7, flow = 0, speed = 220, out, chev = "#fff", gap = 96 }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const L = totalLen(pts);
  const p = eo(prog(t, at, at + dur));
  const drawn = L * p;
  const part = upTo(pts, drawn);
  const d = part.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  const chevs: React.ReactNode[] = [];
  if (flow > 0.01 && p > 0.98) {
    const n = Math.floor(L / gap) + 1;
    for (let k = 0; k < n; k++) {
      const s = ((t * speed) % gap) + k * gap;
      if (s > L) continue;
      const [x, y, a] = pointAt(pts, s);
      const fade = Math.min(1, s / 30, (L - s) / 30);
      const z = sw * 0.42;
      chevs.push(<polyline key={k} points={`${-z},${-z * 1.1} ${z * 0.7},0 ${-z},${z * 1.1}`} transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI})`} fill="none" stroke={chev} strokeWidth={Math.max(3, sw * 0.2)} strokeLinecap="round" strokeLinejoin="round" opacity={flow * fade} />);
    }
  }
  return (
    <g opacity={o}>
      <path d={d} fill="none" stroke={INK} strokeWidth={sw + 8} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      {chevs}
    </g>
  );
};
/** radio-style signal arcs (remote control) */
export const SigArcs: React.FC<{ t: number; at: number; cx: number; cy: number; ang: number; level?: number; out?: number; c?: string }> = ({ t, at, cx, cy, ang, level = 1, out, c = SIG }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const o = clamp(level) * (out !== undefined ? 1 - prog(t, out, out + 0.2) : 1) * appear(t, at, 0.2);
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${ang})`} opacity={o}>
      {[0, 1, 2].map((i) => {
        const ph = ((t * 1.4 + i / 3) % 1);
        const r = 50 + ph * 150;
        const a = 0.7 * (1 - ph);
        return <path key={i} d={`M${-r * 0.7} ${-r * 0.7} A${r} ${r} 0 0 1 ${r * 0.7} ${-r * 0.7}`} fill="none" stroke={c} strokeWidth={10} strokeLinecap="round" opacity={a} />;
      })}
    </g>
  );
};
export const Check: React.FC<{ t: number; at: number; cx: number; cy: number; r?: number; c?: string; out?: number }> = ({ t, at, cx, cy, r = 44, c = GOOD, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.6 + 0.4 * p})`}>
      <circle r={r} fill={c} stroke={INK} strokeWidth={6} />
      <polyline points={`${-r * 0.42},${r * 0.02} ${-r * 0.1},${r * 0.34} ${r * 0.46},${-r * 0.32}`} fill="none" stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};
export const Cross: React.FC<{ t: number; at: number; cx: number; cy: number; r?: number; c?: string; out?: number }> = ({ t, at, cx, cy, r = 44, c = "#E5392B", out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eb(prog(t, at, at + 0.35));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return (
    <g opacity={clamp(p) * o} transform={`translate(${cx} ${cy}) scale(${0.6 + 0.4 * p})`}>
      <circle r={r} fill={c} stroke={INK} strokeWidth={6} />
      <path d={`M${-r * 0.36} ${-r * 0.36} L${r * 0.36} ${r * 0.36} M${r * 0.36} ${-r * 0.36} L${-r * 0.36} ${r * 0.36}`} stroke="#fff" strokeWidth={r * 0.2} strokeLinecap="round" />
    </g>
  );
};

/* ---------------- relay cutaway (my own drawing, shaded) ---------------- */
export type CutProps = { t: number; cx: number; cy: number; s: number; coil: number; field: number; pull: number; flow: number; spark: number; op?: number };
/** where wires meet the cutaway (absolute coordinates) */
export const cutPorts = (cx: number, cy: number, s: number) => ({
  c1: [cx - 340 * s, cy + 340 * s] as Pt, c2: [cx - 270 * s, cy + 340 * s] as Pt,
  a: [cx + 110 * s, cy + 340 * s] as Pt, b: [cx + 331 * s, cy + 340 * s] as Pt,
});
const rot = (px: number, py: number, hx: number, hy: number, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  const dx = px - hx, dy = py - hy;
  return [hx + dx * Math.cos(a) - dy * Math.sin(a), hy + dx * Math.sin(a) + dy * Math.cos(a)];
};
export const RelayCut: React.FC<CutProps> = ({ t, cx, cy, s, coil, field, pull, flow, spark, op = 1 }) => {
  const th = 14 * (1 - clamp(pull));
  const HX = 110, HY = -110;
  const zig = (x: number, y0: number, y1: number, n = 9, amp = 14) => {
    let d = `M${x} ${y0}`;
    for (let i = 1; i <= n; i++) d += ` L${x + (i % 2 ? amp : -amp)} ${lerp(y0, y1, i / (n + 1))}`;
    return d + ` L${x} ${y1}`;
  };
  const sp0 = rot(20, -128, HX, HY, th);
  // flow path pieces
  const segA: Pt[] = [[110, 340], [110, -110]];
  const segB: Pt[] = [rot(110, -110, HX, HY, th), rot(270, -128, HX, HY, th)];
  const segC: Pt[] = [[270, -150], [270, -190], [331, -190], [331, 340]];
  const lA = totalLen(segA), lB = totalLen(segB), lC = totalLen(segC);
  const path = (d: number): [number, number, number] => (d < lA ? pointAt(segA, d) : d < lA + lB ? pointAt(segB, d - lA) : pointAt(segC, d - lA - lB));
  const LT = lA + lB + lC;
  const chev: React.ReactNode[] = [];
  if (flow > 0.01) {
    const gap = 110, n = Math.floor(LT / gap) + 1;
    for (let k = 0; k < n; k++) {
      const d = ((t * 230) % gap) + k * gap;
      if (d > LT) continue;
      const [x, y, a] = path(d);
      const fade = Math.min(1, d / 30, (LT - d) / 30);
      chev.push(<polyline key={k} points="-9,-12 8,0 -9,12" transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI})`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={flow * fade} />);
    }
  }
  const windY = Array.from({ length: 12 }, (_, i) => -38 + i * 18);
  const pulse = 0.65 + 0.35 * Math.sin(t * 9);
  return (
    <g opacity={op} transform={`translate(${cx} ${cy}) scale(${s})`}>
      <defs>
        <linearGradient id="rcSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E8EDF0" /><stop offset="0.45" stopColor="#B4BEC6" /><stop offset="1" stopColor="#7E8A94" /></linearGradient>
        <linearGradient id="rcSteelV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8A96A0" /><stop offset="0.4" stopColor="#E6EBEE" /><stop offset="1" stopColor="#8A96A0" /></linearGradient>
        <linearGradient id="rcCopper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F4A561" /><stop offset="0.5" stopColor="#C5702F" /><stop offset="1" stopColor="#8F4A1A" /></linearGradient>
        <linearGradient id="rcGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE9A0" /><stop offset="1" stopColor="#D9A42B" /></linearGradient>
        <radialGradient id="rcGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={SIG} stopOpacity="0.85" /><stop offset="1" stopColor={SIG} stopOpacity="0" /></radialGradient>
        <radialGradient id="rcSpark" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="0.35" stopColor="#FFD84A" stopOpacity="0.9" /><stop offset="1" stopColor={POWER} stopOpacity="0" /></radialGradient>
        <clipPath id="rcCoilClip"><rect x={-295} y={-50} width={190} height={235} rx={22} /></clipPath>
      </defs>
      {/* casing (see-through) */}
      <rect x={-380} y={-290} width={760} height={600} rx={44} fill="#FFFFFF" fillOpacity={0.5} stroke={INK} strokeWidth={9} />
      <rect x={-380} y={246} width={760} height={64} rx={30} fill="#3C4A52" stroke={INK} strokeWidth={9} />
      {/* terminals */}
      {[[-340, SIG], [-270, SIG], [110, POWER], [331, POWER]].map(([x, c], i) => (
        <g key={i}><rect x={(x as number) - 14} y={250} width={28} height={92} rx={8} fill="url(#rcGold)" stroke={INK} strokeWidth={6} /><rect x={(x as number) - 14} y={300} width={28} height={14} fill={c as string} /></g>
      ))}
      {/* yoke + post + core */}
      <rect x={-230} y={196} width={360} height={46} fill="url(#rcSteel)" stroke={INK} strokeWidth={6} />
      <rect x={90} y={-112} width={40} height={354} fill="url(#rcSteelV)" stroke={INK} strokeWidth={6} />
      <rect x={-230} y={-92} width={60} height={290} fill="url(#rcSteelV)" stroke={INK} strokeWidth={6} />
      {/* coil */}
      <rect x={-295} y={-50} width={190} height={235} rx={22} fill="url(#rcCopper)" stroke={INK} strokeWidth={7} />
      <g clipPath="url(#rcCoilClip)">
        {windY.map((y, i) => <path key={i} d={`M-300 ${y + 8} Q-200 ${y - 8} -100 ${y + 8}`} fill="none" stroke="#6E3510" strokeOpacity={0.55} strokeWidth={7} />)}
        {coil > 0.02 ? windY.map((y, i) => <path key={"c" + i} d={`M-300 ${y + 8} Q-200 ${y - 8} -100 ${y + 8}`} fill="none" stroke="#C9FFF7" strokeWidth={6} strokeLinecap="round" strokeDasharray="22 40" strokeDashoffset={-t * 120 - i * 9} opacity={0.95 * coil} />) : null}
        <rect x={-295} y={-50} width={190} height={60} fill="#fff" opacity={0.12} />
      </g>
      <path d="M-280 185 V250" stroke="url(#rcCopper)" strokeWidth={10} /><path d="M-295 120 H-340 V250" fill="none" stroke="url(#rcCopper)" strokeWidth={10} />
      {coil > 0.02 ? <><path d="M-270 190 V250 M-340 125 V250" stroke="#C9FFF7" strokeWidth={6} strokeLinecap="round" strokeDasharray="14 26" strokeDashoffset={-t * 90} opacity={coil} /></> : null}
      {/* magnetic field */}
      {field > 0.02 ? (
        <g opacity={field}>
          <ellipse cx={-200} cy={-100} rx={90} ry={70} fill="url(#rcGlow)" opacity={0.7 * pulse} />
          {[0, 1, 2].map((i) => <path key={i} d={`M-232 ${-96 - i * 6} C${-330 - i * 40} ${-96 - 70 - i * 46}, ${-60 + i * 40} ${-96 - 70 - i * 46}, -168 ${-96 - i * 6}`} fill="none" stroke={SIG} strokeWidth={7} strokeLinecap="round" strokeDasharray="16 14" strokeDashoffset={-t * 70 - i * 6} opacity={0.9 - i * 0.2} />)}
        </g>
      ) : null}
      {/* spring */}
      <path d={zig(20, -270, sp0[1] - 1)} fill="none" stroke="#4B5962" strokeWidth={6} strokeLinejoin="round" />
      <circle cx={20} cy={-270} r={9} fill="#4B5962" stroke={INK} strokeWidth={4} />
      {/* fixed contact bracket (right wall) */}
      <rect x={316} y={-212} width={30} height={462} fill="url(#rcSteelV)" stroke={INK} strokeWidth={6} />
      <rect x={236} y={-212} width={110} height={40} fill="url(#rcSteel)" stroke={INK} strokeWidth={6} />
      <rect x={244} y={-172} width={62} height={24} rx={6} fill="url(#rcGold)" stroke={INK} strokeWidth={5} />
      {/* armature (rotates about the hinge) */}
      <g transform={`rotate(${th} ${HX} ${HY})`}>
        <rect x={-290} y={-128} width={590} height={36} rx={6} fill="url(#rcSteel)" stroke={INK} strokeWidth={6} />
        <rect x={240} y={-150} width={62} height={22} rx={6} fill="url(#rcGold)" stroke={INK} strokeWidth={5} />
        <rect x={-285} y={-124} width={580} height={8} rx={4} fill="#fff" opacity={0.45} />
      </g>
      <circle cx={HX} cy={HY} r={17} fill="url(#rcSteelV)" stroke={INK} strokeWidth={6} />
      {/* power flow */}
      {chev}
      {spark > 0.02 ? <circle cx={272} cy={-150} r={40 + 50 * spark} fill="url(#rcSpark)" opacity={spark} /> : null}
      {/* glass highlight */}
      <path d="M-360 -270 L-120 -270 L-300 300 L-360 300 Z" fill="#fff" opacity={0.1} />
    </g>
  );
};

export { CARD, DIM, INK, SOFT };
