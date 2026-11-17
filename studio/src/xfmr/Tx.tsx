import React from "react";
import { BG, BG2, COPPER, DIM, FIELD, GLOW, INK, NORTH, SOUTH, clamp, lerp, prog } from "./common";
import { Lamp, Pt, route } from "./Parts";
import { JM, SG } from "./fonts";

/* ------------------------------------------------------------------------------------
   The transformer drawing (core type): iron core as a rectangle ring, primary coil on the
   left limb (copper), secondary coil on the right limb (gold).
   ------------------------------------------------------------------------------------ */
export const G = {
  cl: 310, cr: 770,                       // limb centres
  y1: 810, yn: 1090,                      // first / last loop
  rx: 84, ry: 20,
  oL: 250, oR: 830, oT: 660, oB: 1240,    // core outer
  wL: 370, wR: 710, wT: 780, wB: 1120,    // window
  sx: 108, sy: 950,                       // source
  lx: 948, ly: 950,                       // lamp
};

const loopsY = (n: number) => Array.from({ length: n }).map((_, i) => lerp(G.y1, G.yn, n === 1 ? 0.5 : i / (n - 1)));

const CoilV: React.FC<{ cx: number; n: number; col: string; back?: boolean; w?: number; o?: number }> = ({ cx, n, col, back, w = 12, o = 1 }) => (
  <g opacity={o}>
    {loopsY(n).map((y, i) =>
      back ? (
        <path key={i} d={`M ${cx - G.rx} ${y} A ${G.rx} ${G.ry} 0 0 1 ${cx + G.rx} ${y}`} fill="none" stroke={col} strokeOpacity={0.4} strokeWidth={w} />
      ) : (
        <path key={i} d={`M ${cx - G.rx} ${y} A ${G.rx} ${G.ry} 0 0 0 ${cx + G.rx} ${y}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" />
      ),
    )}
  </g>
);

const dotsOn = (pts: Pt[], sp: number, off: number, o: number, r = 10) => {
  const rt = route(pts);
  const n = Math.max(1, Math.floor(rt.total / sp));
  return (
    <g opacity={o}>
      {Array.from({ length: n }).map((_, i) => {
        const p = rt.at(i * sp + off);
        return <g key={i}><circle cx={p[0]} cy={p[1]} r={r * 2} fill={INK} opacity={0.2} /><circle cx={p[0]} cy={p[1]} r={r} fill={INK} /></g>;
      })}
    </g>
  );
};

/** battery or AC source */
const Source: React.FC<{ cx: number; cy: number; dc: number; o: number }> = ({ cx, cy, dc, o }) => (
  <g opacity={o}>
    <circle cx={cx} cy={cy} r={58} fill={BG} stroke={INK} strokeWidth={8} opacity={1 - dc} />
    <path d={`M ${cx - 36} ${cy} q 18 -40 36 0 t 36 0`} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" opacity={1 - dc} />
    <g opacity={dc}>
      <line x1={cx - 44} y1={cy - 16} x2={cx + 44} y2={cy - 16} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <line x1={cx - 22} y1={cy + 18} x2={cx + 22} y2={cy + 18} stroke={INK} strokeWidth={9} strokeLinecap="round" />
      <text x={cx + 62} y={cy - 4} fontFamily={JM} fontWeight={700} fontSize={34} fill={COPPER}>+</text>
      <text x={cx + 62} y={cy + 36} fontFamily={JM} fontWeight={700} fontSize={34} fill={DIM}>-</text>
    </g>
  </g>
);

export type TXProps = {
  t: number;
  n1?: number; n2?: number;
  /** AC phase (radians); ignored in dc mode */
  phi?: number;
  /** 0 = AC, 1 = DC (battery). Fractions blend visually. */
  dc?: number;
  amp1?: number; amp2?: number;       // current size (dots density and speed): primary / secondary
  coreO?: number; c1O?: number; c2O?: number; srcO?: number; lampO?: number;
  field?: number;                      // 0..1 visibility of the field arrows
  flow?: number;                       // 0..1 visibility of current dots
  lamp?: number;                       // lamp brightness 0..1
  glowCore?: number; glowL?: number; glowR?: number;
  fieldStatic?: boolean;
  scale?: number; x?: number; y?: number;
  noWire?: number;
};

export const TX: React.FC<TXProps> = ({
  t, n1 = 6, n2 = 6, phi = 0, dc = 0, amp1 = 1, amp2 = 1, coreO = 1, c1O = 1, c2O = 1, srcO = 1, lampO = 1, field = 0, flow = 0, lamp = 0,
  glowCore = 0, glowL = 0, glowR = 0, fieldStatic = false, scale = 1, x = 0, y = 0, noWire = 0,
}) => {
  const i1 = dc > 0.5 ? 0 : Math.sin(phi);
  const flux = dc > 0.5 ? 1 : Math.sin(phi);
  // dot offsets: current i is the speed, so offset = integral of i
  const off1 = dc > 0.5 ? t * 120 * amp1 : -Math.cos(phi) * 70 * amp1;
  const off2 = dc > 0.5 ? 0 : Math.sin(phi) * 70 * amp2;
  void i1;
  const sp1 = 56 / Math.max(0.12, Math.min(1.6, amp1)), sp2 = 56 / Math.max(0.12, Math.min(1.6, amp2));
  const leadP1: Pt[] = [[G.sx, G.sy - 62], [G.sx, G.y1], [G.cl - G.rx, G.y1]];
  const leadP2: Pt[] = [[G.cl - G.rx, G.yn], [G.sx, G.yn], [G.sx, G.sy + 62]];
  const leadS1: Pt[] = [[G.cr + G.rx, G.y1], [G.lx, G.y1], [G.lx, G.ly - 52]];
  const leadS2: Pt[] = [[G.lx, G.ly + 70], [G.lx, G.yn], [G.cr + G.rx, G.yn]];
  const coreD = `M ${G.oL} ${G.oT} H ${G.oR} V ${G.oB} H ${G.oL} Z M ${G.wL} ${G.wT} V ${G.wB} H ${G.wR} V ${G.wT} Z`;
  // field arrows along the middle of the core ring
  const ring: Pt[] = [[G.cl, G.oT + 60], [G.cr, G.oT + 60], [G.cr, G.oB - 60], [G.cl, G.oB - 60], [G.cl, G.oT + 60]];
  const rt = route(ring);
  const fa = field * (fieldStatic ? 0.9 : clamp(Math.abs(flux) * 1.4));
  const dir = flux >= 0 ? 1 : -1;
  const arrows = Array.from({ length: 10 }).map((_, i) => {
    const s = (i + 0.5) * (rt.total / 10);
    const p = rt.at(s), q = rt.at(s + dir * 6);
    const ang = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    return <path key={i} transform={`translate(${p[0]} ${p[1]}) rotate(${ang})`} d="M -16 -20 L 14 0 L -16 20" fill="none" stroke={FIELD} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />;
  });
  const glow = (o: number, d: string, col: string) => o > 0.01 && <path d={d} fill="none" stroke={col} strokeWidth={26} strokeOpacity={0.35 * o} strokeLinejoin="round" />;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        {/* leads */}
        <g opacity={clamp(c1O * srcO)} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
          <path d={route(leadP1).d} /><path d={route(leadP2).d} />
        </g>
        <g opacity={clamp(c2O * lampO)} fill="none" stroke={GLOW} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
          <path d={route(leadS1).d} /><path d={route(leadS2).d} />
        </g>
        {/* coils behind the core */}
        <CoilV cx={G.cl} n={n1} col={COPPER} back o={c1O} />
        <CoilV cx={G.cr} n={n2} col={GLOW} back o={c2O} />
        {/* core */}
        <g opacity={coreO}>
          {glowCore > 0.01 && <path d={coreD} fill="none" stroke={GLOW} strokeWidth={20} strokeOpacity={0.5 * glowCore} fillRule="evenodd" />}
          <path d={coreD} fill="#3A434F" fillRule="evenodd" stroke={DIM} strokeWidth={6} strokeLinejoin="round" />
          {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={lerp(G.oL, G.wL, f)} y1={G.wT} x2={lerp(G.oL, G.wL, f)} y2={G.wB} stroke={BG} strokeOpacity={0.35} strokeWidth={3} />)}
          {[0.25, 0.5, 0.75].map((f) => <line key={"r" + f} x1={lerp(G.wR, G.oR, f)} y1={G.wT} x2={lerp(G.wR, G.oR, f)} y2={G.wB} stroke={BG} strokeOpacity={0.35} strokeWidth={3} />)}
        </g>
        {/* field arrows */}
        <g opacity={fa}>{arrows}</g>
        {/* coil fronts */}
        <CoilV cx={G.cl} n={n1} col={COPPER} o={c1O} />
        <CoilV cx={G.cr} n={n2} col={GLOW} o={c2O} />
        {glowL > 0.01 && <ellipse cx={G.cl} cy={(G.y1 + G.yn) / 2} rx={G.rx + 40} ry={170} fill={COPPER} opacity={0.18 * glowL} />}
        {glowR > 0.01 && <ellipse cx={G.cr} cy={(G.y1 + G.yn) / 2} rx={G.rx + 40} ry={170} fill={GLOW} opacity={0.2 * glowR} />}
        {/* current dots */}
        {dotsOn(leadP1, sp1, off1, flow * srcO * c1O)}
        {dotsOn(leadP2, sp1, off1, flow * srcO * c1O)}
        {dotsOn(leadS1, sp2, off2, flow * lampO * c2O * clamp(amp2 * 6))}
        {dotsOn(leadS2, sp2, off2, flow * lampO * c2O * clamp(amp2 * 6))}
        {/* source + lamp */}
        <Source cx={G.sx} cy={G.sy} dc={dc} o={srcO} />
        <g opacity={lampO}><Lamp cx={G.lx} cy={G.ly} b={lamp} s={0.55} /></g>
        {/* "no wire" marker between the two sides */}
        {noWire > 0.01 && (
          <g opacity={noWire}>
            <line x1={G.cl + G.rx + 14} y1={950} x2={G.cr - G.rx - 14} y2={950} stroke={NORTH} strokeWidth={8} strokeDasharray="22 16" strokeLinecap="round" />
            <path d="M 520 915 L 560 985 M 560 915 L 520 985" stroke={NORTH} strokeWidth={13} strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------------------------ */
export const Bar: React.FC<{ x: number; yb: number; h?: number; w?: number; v: number; col: string; label?: string; o?: number }> = ({ x, yb, h = 260, w = 84, v, col, label, o = 1 }) => (
  <g opacity={o}>
    <rect x={x - w / 2} y={yb - h} width={w} height={h} rx={14} fill="none" stroke={INK} strokeWidth={6} />
    <rect x={x - w / 2 + 8} y={yb - 8 - (h - 16) * clamp(v)} width={w - 16} height={(h - 16) * clamp(v)} rx={8} fill={col} />
    {label && <text x={x} y={yb + 44} textAnchor="middle" fontFamily={JM} fontWeight={700} fontSize={32} fill={DIM}>{label}</text>}
  </g>
);

/** scrolling wave graph (AC) that flattens for DC */
export const Wave: React.FC<{ x?: number; y: number; w?: number; phi: number; amp: number; o?: number; label?: string }> = ({ x = 160, y, w = 760, phi, amp, o = 1, label }) => {
  const pts: string[] = [];
  for (let i = 0; i <= 96; i++) {
    const px = (i / 96) * w;
    pts.push(`${i === 0 ? "M" : "L"} ${x + px} ${y - amp * 70 * Math.sin((px / w) * Math.PI * 4 - phi + Math.PI * 0)}`);
  }
  const cx = x + w * 0.5, cyp = y - amp * 70 * Math.sin(0.5 * Math.PI * 4 - phi);
  return (
    <g opacity={o}>
      <line x1={x} y1={y} x2={x + w} y2={y} stroke={DIM} strokeWidth={3} strokeOpacity={0.5} />
      <path d={pts.join(" ")} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      <line x1={cx} y1={y - 95} x2={cx} y2={y + 95} stroke={DIM} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="8 8" />
      <circle cx={cx} cy={cyp} r={13} fill={GLOW} />
      {label && <text x={x} y={y + 138} fontFamily={JM} fontWeight={700} fontSize={34} fill={DIM}>{label}</text>}
    </g>
  );
};

export const SGfont = SG;
void BG2; void SOUTH; void prog;
