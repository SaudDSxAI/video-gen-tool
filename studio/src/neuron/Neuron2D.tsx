import React from "react";
import { INK, MINT, TANGERINE, TEAL, OFFWHITE, clamp, eio, lerp } from "./common";

/* ---------------- geometry (screen coordinates, 1080 x 1920) ---------------- */
export type P = { x: number; y: number };
type Bez = [P, P, P, P];

export const SOMA: P = { x: 450, y: 660 };
export const SOMA_R = 74;
const rad = (d: number) => (d * Math.PI) / 180;
const at = (c: P, r: number, a: number): P => ({ x: c.x + r * Math.cos(rad(a)), y: c.y + r * Math.sin(rad(a)) });

export const bez = (b: Bez, t: number): P => {
  const u = 1 - t;
  return {
    x: u * u * u * b[0].x + 3 * u * u * t * b[1].x + 3 * u * t * t * b[2].x + t * t * t * b[3].x,
    y: u * u * u * b[0].y + 3 * u * u * t * b[1].y + 3 * u * t * t * b[2].y + t * t * t * b[3].y,
  };
};
const tangent = (b: Bez, t: number) => {
  const a = bez(b, Math.max(0, t - 0.01));
  const c = bez(b, Math.min(1, t + 0.01));
  return (Math.atan2(c.y - a.y, c.x - a.x) * 180) / Math.PI;
};
const lerpP = (a: P, b: P, t: number): P => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
const lerpB = (a: Bez, b: Bez, t: number): Bez => [lerpP(a[0], b[0], t), lerpP(a[1], b[1], t), lerpP(a[2], b[2], t), lerpP(a[3], b[3], t)];
const d = (b: Bez) => `M${b[0].x} ${b[0].y} C${b[1].x} ${b[1].y} ${b[2].x} ${b[2].y} ${b[3].x} ${b[3].y}`;

/* dendrites: from the soma edge out to a tip. The first 3 become the perceptron's inputs. */
const DENDRITE_SPEC = [
  { a: 205, len: 330, bend: 40 },   // input 1 (top-left)
  { a: 180, len: 360, bend: -30 },  // input 2 (left)
  { a: 155, len: 330, bend: 35 },   // input 3 (bottom-left)
  { a: 240, len: 260, bend: -40 },  // extra (up)
  { a: 125, len: 250, bend: 40 },   // extra (down)
];
export const DENDRITES: Bez[] = DENDRITE_SPEC.map(({ a, len, bend }) => {
  const p0 = at(SOMA, SOMA_R - 6, a);
  const p3 = at(SOMA, SOMA_R + len, a);
  const n = { x: -Math.sin(rad(a)), y: Math.cos(rad(a)) };
  const p1 = { x: lerp(p0.x, p3.x, 0.33) + n.x * bend, y: lerp(p0.y, p3.y, 0.33) + n.y * bend };
  const p2 = { x: lerp(p0.x, p3.x, 0.66) - n.x * bend * 0.7, y: lerp(p0.y, p3.y, 0.66) - n.y * bend * 0.7 };
  return [p0, p1, p2, p3];
});
/* small side branches on every dendrite (they fade away in the morph) */
export const TWIGS: Bez[] = DENDRITES.flatMap((b, i) => {
  const out: Bez[] = [];
  for (const [t, turn] of [[0.55, 32], [0.8, -30]] as [number, number][]) {
    const p0 = bez(b, t);
    const ang = tangent(b, t) + turn * (i % 2 ? 1 : -1);
    const p3 = at(p0, 85 - t * 30, ang);
    out.push([p0, lerpP(p0, p3, 0.35), lerpP(p0, p3, 0.7), p3]);
  }
  return out;
});
export const AXON: Bez = [at(SOMA, SOMA_R - 4, 0), { x: 650, y: 560 }, { x: 800, y: 860 }, { x: 960, y: 800 }];
export const TERMINALS: Bez[] = [-40, 0, 40].map((da) => {
  const p0 = AXON[3];
  const p3 = at(p0, 80, -10 + da);
  return [p0, lerpP(p0, p3, 0.3), lerpP(p0, p3, 0.7), p3];
});
export const NEXT_CELLS: P[] = TERMINALS.map((b) => at(b[3], 26, -10 + 0));

/* perceptron layout (morph target) */
export const SUM: P = { x: 520, y: 660 };
export const SUM_R = 88;
export const INPUT_NODES: P[] = [{ x: 120, y: 470 }, { x: 120, y: 660 }, { x: 120, y: 850 }];
export const STEP_BOX: P = { x: 760, y: 660 };
export const OUTPUT_NODE: P = { x: 960, y: 660 };
const straight = (a: P, b: P): Bez => [a, lerpP(a, b, 0.33), lerpP(a, b, 0.66), b];
const INPUT_LINES: Bez[] = INPUT_NODES.map((n) => {
  const ang = (Math.atan2(n.y - SUM.y, n.x - SUM.x) * 180) / Math.PI;
  return straight(at(SUM, SUM_R - 6, ang), at(n, 36, ang + 180));
});
const OUTPUT_LINE: Bez = straight(at(SUM, SUM_R - 4, 0), at(OUTPUT_NODE, 40, 180));

/* ---------------- drawing ---------------- */
export type NeuronProps = {
  draw?: number;              // 0..1 line-drawing reveal
  morph?: number;             // 0 = brain neuron, 1 = perceptron
  widths?: number[];          // dendrite fill width per input (default 22)
  signals?: { dendrite: number; t: number; size?: number; color?: string }[]; // t: 0 at the tip -> 1 at the soma
  meter?: number;             // 0..1 how full the cell is
  showLimit?: boolean;
  fire?: number;              // 0..1 flash at the soma
  pulse?: number | null;      // 0..1 position of the spike along the axon
  cells?: number[];           // 0..1 glow of each next cell
  dimExtras?: number;         // 0..1 fade out extra branches
  sumGlow?: number;
  weightLabels?: string[];
};

export const Neuron2D: React.FC<NeuronProps> = ({
  draw = 1, morph = 0, widths = [22, 22, 22], signals = [], meter = 0, showLimit = false, fire = 0, pulse = null,
  cells = [0, 0, 0], dimExtras = 0, sumGlow = 0,
}) => {
  const m = eio(clamp(morph));
  const extraOpacity = 1 - clamp(Math.max(m * 1.6, dimExtras));
  const somaC = lerpP(SOMA, SUM, m);
  const somaR = lerp(SOMA_R, SUM_R, m);
  const dash = (len: number) => ({ strokeDasharray: len, strokeDashoffset: len * (1 - clamp(draw)) });
  const dend = (i: number) => (i < 3 ? lerpB(DENDRITES[i], INPUT_LINES[i], m) : DENDRITES[i]);
  const axon = lerpB(AXON, OUTPUT_LINE, m);
  const w = (i: number) => (i < 3 ? widths[i] : 18);
  return (
    <g>
      {/* twigs + extra dendrites (they disappear when it becomes a perceptron) */}
      <g opacity={extraOpacity}>
        {TWIGS.map((b, i) => (
          <g key={`tw${i}`}>
            <path d={d(b)} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" pathLength={1} {...dash(1)} />
            <path d={d(b)} fill="none" stroke={TEAL} strokeWidth={10} strokeLinecap="round" pathLength={1} {...dash(1)} />
          </g>
        ))}
        {[3, 4].map((i) => (
          <g key={`ex${i}`}>
            <path d={d(DENDRITES[i])} fill="none" stroke={INK} strokeWidth={w(i) + 12} strokeLinecap="round" pathLength={1} {...dash(1)} />
            <path d={d(DENDRITES[i])} fill="none" stroke={TEAL} strokeWidth={w(i)} strokeLinecap="round" pathLength={1} {...dash(1)} />
          </g>
        ))}
        {TERMINALS.map((b, i) => (
          <g key={`te${i}`}>
            <path d={d(b)} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" pathLength={1} {...dash(1)} />
            <path d={d(b)} fill="none" stroke={TEAL} strokeWidth={11} strokeLinecap="round" pathLength={1} {...dash(1)} />
            <circle cx={NEXT_CELLS[i].x} cy={NEXT_CELLS[i].y} r={24 + 8 * cells[i]} fill={cells[i] > 0.05 ? TANGERINE : MINT}
              stroke={INK} strokeWidth={8} opacity={clamp(draw * 2 - 1)} />
            {cells[i] > 0.05 && <circle cx={NEXT_CELLS[i].x} cy={NEXT_CELLS[i].y} r={30 + 50 * cells[i]} fill="none" stroke={TANGERINE} strokeWidth={6} opacity={1 - cells[i]} />}
          </g>
        ))}
      </g>
      {/* inputs (dendrites 0..2) */}
      {[0, 1, 2].map((i) => (
        <g key={`in${i}`}>
          <path d={d(dend(i))} fill="none" stroke={INK} strokeWidth={w(i) + 12} strokeLinecap="round" pathLength={1} {...dash(1)} />
          <path d={d(dend(i))} fill="none" stroke={TEAL} strokeWidth={w(i)} strokeLinecap="round" pathLength={1} {...dash(1)} />
        </g>
      ))}
      {/* axon -> output line */}
      <path d={d(axon)} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" pathLength={1} {...dash(1)} />
      <path d={d(axon)} fill="none" stroke={TEAL} strokeWidth={20} strokeLinecap="round" pathLength={1} {...dash(1)} />
      {/* myelin segments on the axon (fade in the morph) */}
      <g opacity={(1 - m) * clamp(draw * 2 - 1)}>
        {[0.25, 0.45, 0.65, 0.85].map((t) => {
          const p = bez(AXON, t);
          return <rect key={t} x={p.x - 30} y={p.y - 19} width={60} height={38} rx={18} fill={MINT} stroke={INK} strokeWidth={7}
            transform={`rotate(${tangent(AXON, t)} ${p.x} ${p.y})`} />;
        })}
      </g>
      {/* input + output nodes of the perceptron */}
      <g opacity={clamp(m * 2 - 1)}>
        {INPUT_NODES.map((n, i) => <circle key={i} cx={n.x} cy={n.y} r={36} fill={OFFWHITE} stroke={INK} strokeWidth={8} />)}
        <circle cx={OUTPUT_NODE.x} cy={OUTPUT_NODE.y} r={40} fill={fire > 0.05 ? TANGERINE : OFFWHITE} stroke={INK} strokeWidth={8} />
        <g transform={`translate(${STEP_BOX.x},${STEP_BOX.y})`}>
          <rect x={-50} y={-42} width={100} height={84} rx={14} fill={OFFWHITE} stroke={INK} strokeWidth={8} />
          <path d="M-32 22 L0 22 L0 -22 L32 -22" fill="none" stroke={TANGERINE} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
      {/* soma -> sum */}
      {fire > 0 && <circle cx={somaC.x} cy={somaC.y} r={somaR + 30 + 160 * fire} fill="none" stroke={TANGERINE} strokeWidth={14 * (1 - fire) + 2} opacity={1 - fire} />}
      <circle cx={somaC.x} cy={somaC.y} r={somaR + 10 * fire} fill={fire > 0.02 ? "#ffb27d" : TANGERINE} stroke={INK} strokeWidth={10}
        opacity={clamp(draw * 1.5)} style={{ filter: sumGlow > 0 ? `drop-shadow(0 0 ${30 * sumGlow}px ${TANGERINE})` : undefined }} />
      {/* fill meter inside the cell */}
      {meter > 0 && m < 0.5 && (
        <g opacity={1 - m * 2}>
          <clipPath id="somaClip"><circle cx={somaC.x} cy={somaC.y} r={somaR - 12} /></clipPath>
          <rect x={somaC.x - somaR} y={somaC.y + somaR - 12 - (2 * somaR - 24) * clamp(meter)} width={somaR * 2} height={2 * somaR} fill={fire > 0.02 ? OFFWHITE : "#ffd0ad"} clipPath="url(#somaClip)" />
          {showLimit && <line x1={somaC.x - somaR + 10} x2={somaC.x + somaR - 10} y1={somaC.y - somaR + 30} y2={somaC.y - somaR + 30} stroke={INK} strokeWidth={6} strokeDasharray="10 8" />}
        </g>
      )}
      <circle cx={somaC.x} cy={somaC.y} r={lerp(24, 0, m)} fill={TEAL} stroke={INK} strokeWidth={lerp(7, 0, m)} opacity={1 - m} />
      {m > 0.5 && (
        <text x={somaC.x} y={somaC.y + 30} textAnchor="middle" fontSize={96} fontWeight={800} fontFamily="FlagshipMontserrat" fill={INK} opacity={clamp(m * 2 - 1)}>Σ</text>
      )}
      {/* signals travelling to the soma */}
      {signals.map((s, k) => {
        const p = bez(dend(s.dendrite), 1 - clamp(s.t));
        if (s.t <= 0 || s.t >= 1) return null;
        return <circle key={k} cx={p.x} cy={p.y} r={s.size ?? 13} fill={s.color ?? TANGERINE} stroke={INK} strokeWidth={4} />;
      })}
      {/* the spike running down the axon */}
      {pulse !== null && pulse > 0 && pulse < 1 && (() => {
        const p = bez(axon, pulse);
        return (
          <g>
            <circle cx={p.x} cy={p.y} r={46} fill={TANGERINE} opacity={0.25} />
            <circle cx={p.x} cy={p.y} r={24} fill={TANGERINE} stroke={INK} strokeWidth={6} />
          </g>
        );
      })()}
    </g>
  );
};

export const pointOn = { bez, tangent };
void OFFWHITE;
