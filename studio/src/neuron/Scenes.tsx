import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { MONT } from "../fonts";
import { Paper, useBoil } from "../robot/common";
import { Neuron2D, AXON, DENDRITES, INPUT_NODES, NEXT_CELLS, OUTPUT_NODE, STEP_BOX, SUM, SUM_R, bez } from "./Neuron2D";
import { Network3D } from "./Network3D";
import {
  FPS, INK, LINE_START, MINT, OFFWHITE, TANGERINE, TEAL, clamp, ebk, eio, eo, lerp, pop, prog, wordAt,
} from "./common";

export const FILL = { position: "absolute" as const, left: 0, top: 0, width: 1080, height: 1920 };
export const useT = () => useCurrentFrame() / FPS;

/* ---------- small parts ---------- */
export const Pill: React.FC<{ x: number; y: number; text: string; fill?: string; color?: string; size?: number; s: number; rot?: number }> = ({
  x, y, text, fill = TANGERINE, color = INK, size = 44, s, rot = 0,
}) => (s <= 0.01 ? null : (
  <div style={{
    position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${s}) rotate(${rot}deg)`, background: fill, color,
    border: `6px solid ${INK}`, borderRadius: 999, padding: "6px 26px 9px", fontFamily: MONT, fontWeight: 800, fontSize: size, lineHeight: 1.1,
    whiteSpace: "nowrap", boxShadow: `6px 7px 0 ${INK}`,
  }}>{text}</div>
));

const ArtLayer: React.FC<{ file: string; scale: number; x?: number; y?: number; ox?: number; oy?: number }> = ({ file, scale, x = 0, y = 0, ox = 540, oy = 900 }) => (
  <div style={{ ...FILL, transform: `translate(${x}px,${y}px) scale(${scale})`, transformOrigin: `${ox}px ${oy}px` }}>
    <Img src={staticFile(`neuron/${file}`)} style={{ position: "absolute", left: -100, top: 0, width: 1280, height: 1920 }} />
  </div>
);

/* ===================== 1. Hook: the brain picture, sparks, then a dive into the cells ===================== */
const DIVE = { x: 405, y: 455 };          // a drawn neuron near her head
export const S1Hook: React.FC = () => {
  const t = useT();
  const diveStart = 6.55;
  const dive = prog(t, diveStart, diveStart + 0.75, Easing2);
  const scale = 1.04 + 0.08 * prog(t, 0, diveStart, (x) => x) + dive * 6;
  const cellsAt = wordAt(1, "cells");
  const ring = prog(t, cellsAt, cellsAt + 1.1, eo);
  return (
    <div style={{ ...FILL, opacity: 1 - prog(t, diveStart + 0.55, diveStart + 0.8, (x) => x) }}>
      <ArtLayer file="art1.png" scale={scale} ox={DIVE.x} oy={DIVE.y} />
      {/* soft sparks running around the drawn brain cells */}
      <svg width="1080" height="1920" style={{ ...FILL, transform: `scale(${scale})`, transformOrigin: `${DIVE.x}px ${DIVE.y}px` }}>
        {Array.from({ length: 9 }).map((_, i) => {
          const cx = 250 + ((i * 97) % 520), cy = 200 + ((i * 61) % 420);
          const ph = ((t * 0.9 + i * 0.37) % 1);
          const a = i * 0.9 + t * 0.7;
          return <circle key={i} cx={cx + Math.cos(a) * 46 * ph} cy={cy + Math.sin(a) * 46 * ph} r={7 + 4 * (1 - ph)} fill={i % 3 ? MINT : TANGERINE} opacity={(1 - ph) * prog(t, 0.2, 0.8)} />;
        })}
        {t > cellsAt && <circle cx={DIVE.x} cy={DIVE.y} r={40 + 160 * ring} fill="none" stroke={TANGERINE} strokeWidth={10 * (1 - ring) + 2} opacity={1 - ring} />}
      </svg>
    </div>
  );
};
function Easing2(x: number) { return x * x * x; }

/* ===================== 2-4. One neuron: draws itself, signals arrive, strong/weak, it fires ===================== */
export const SIGNAL_ARRIVALS = [10.05, 10.65, 11.25, 11.9];      // also used for sounds
export const METER_TICKS = [16.25, 16.55, 16.85, 18.25, 18.65, 19.05];
export const S2to4Neuron: React.FC = () => {
  const t = useT();
  const boil = useBoil();
  const start = LINE_START(2) - 0.35;
  const iris = prog(t, start - 0.1, start + 0.55, eo);
  const draw = prog(t, start + 0.15, start + 1.9, eio);
  const strongAt = wordAt(3, "strong"), weakAt = wordAt(3, "weak"), upAt = wordAt(3, "adds");
  const firesAt = wordAt(4, "fires");
  // signals: line 2 = all branches; line 3 = big ones on the strong branch, small on the weak one
  const signals: { dendrite: number; t: number; size?: number; color?: string }[] = [];
  SIGNAL_ARRIVALS.forEach((arr, k) => signals.push({ dendrite: [0, 1, 2, 1][k], t: prog(t, arr - 1.2, arr, (x) => x) }));
  for (let k = 0; k < 6; k++) {
    const a0 = strongAt + 0.2 + k * 0.55;
    signals.push({ dendrite: 0, t: prog(t, a0, a0 + 0.9, (x) => x), size: 18 });
    const b0 = weakAt + 0.1 + k * 0.7;
    signals.push({ dendrite: 2, t: prog(t, b0, b0 + 1.3, (x) => x), size: 8, color: MINT });
  }
  const widths = [lerp(22, 38, prog(t, strongAt, strongAt + 0.4, ebk)), 22, lerp(22, 9, prog(t, weakAt, weakAt + 0.4, ebk))];
  const meter = Math.min(0.82 * prog(t, upAt - 0.2, upAt + 1.2) + 0.18 * prog(t, LINE_START(4), firesAt - 0.05), 1);
  const fire = prog(t, firesAt, firesAt + 0.7, eo) * (t >= firesAt ? 1 : 0);
  const pulse = t > firesAt + 0.05 ? prog(t, firesAt + 0.05, firesAt + 1.3, eio) : null;
  const cells = [0, 1, 2].map((i) => prog(t, firesAt + 1.35 + i * 0.25, firesAt + 1.9 + i * 0.25, eo));
  // camera: settle in, then follow the spike to the right
  const follow = prog(t, firesAt + 0.1, firesAt + 1.5, eio);
  const shake = t > firesAt && t < firesAt + 0.35 ? Math.sin(t * 90) * 10 * (1 - (t - firesAt) / 0.35) : 0;
  // the neuron stands upright (branches on top, axon going down) to fill the tall screen; the camera follows the spike down
  const cam = { x: shake, y: -follow * 170, s: 1.08 + 0.04 * prog(t, start, firesAt) };
  const M = (p: { x: number; y: number }) => ({ x: 540 + cam.x + cam.s * -(p.y - 660), y: 720 + cam.y + cam.s * (p.x - 560) });
  const branchAt = wordAt(2, "branches");
  const tip0 = M(DENDRITES[0][3]), tip2 = M(DENDRITES[2][3]), tip1 = M(DENDRITES[1][3]), soma = M({ x: 450, y: 660 }), ax = M(AXON[2]);
  return (
    <div style={{ ...FILL, clipPath: `circle(${iris * 1500}px at ${DIVE.x}px ${DIVE.y}px)` }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil} transform={`translate(${540 + cam.x},${720 + cam.y}) scale(${cam.s}) rotate(90) translate(-560,-660)`}>
          <Neuron2D draw={draw} widths={widths} signals={signals} meter={meter} showLimit={t > upAt} fire={fire} pulse={pulse} cells={cells} />
        </g>
      </svg>
      <Pill x={tip1.x} y={tip1.y + 40} text="branches" fill={MINT} s={pop(t, branchAt) * (1 - prog(t, strongAt - 0.3, strongAt))} size={42} />
      <Pill x={tip0.x + 40} y={tip0.y + 110} text="strong" s={pop(t, strongAt) * (1 - prog(t, firesAt - 0.6, firesAt - 0.2))} size={42} rot={-4} />
      <Pill x={tip2.x - 30} y={tip2.y + 110} text="weak" fill={OFFWHITE} s={pop(t, weakAt) * (1 - prog(t, firesAt - 0.6, firesAt - 0.2))} size={42} rot={4} />
      <Pill x={soma.x + 190} y={soma.y - 40} text="limit" fill={OFFWHITE} s={pop(t, upAt + 0.3) * (1 - prog(t, firesAt + 0.2, firesAt + 0.5))} size={36} />
      <Pill x={ax.x + 230} y={ax.y} text="it fires!" s={pop(t, firesAt + 0.1) * (1 - prog(t, firesAt + 2.4, firesAt + 2.8))} size={50} rot={-3} />
    </div>
  );
};
void NEXT_CELLS;

/* ===================== 5. History: the 1950s lab, the grid of 400 light sensors, "the perceptron" ===================== */
const TRIANGLE = (r: number, c: number) => r >= 4 && r <= 16 && Math.abs(c - 9.5) <= (r - 4) * 0.62 + 0.6;
export const GRID_BEEPS = [26.55, 27.15, 27.75];
export const S5History: React.FC = () => {
  const t = useT();
  const start = LINE_START(5) - 0.35;
  const turn = prog(t, start, start + 0.55, eo);
  const pan = prog(t, start + 0.4, LINE_START(5) + 3.0, eio);
  const gridIn = prog(t, 26.3, 26.9, ebk);
  const scan = prog(t, 26.5, 28.3, (x) => x);
  const percAt = wordAt(5, "perceptron");
  const lateAt = wordAt(5, "late");
  const cell = 22, gap = 4, n = 20, size = n * cell + (n - 1) * gap;
  return (
    <div style={{ ...FILL, transform: `perspective(2200px) rotateY(${(1 - turn) * -80}deg)`, transformOrigin: "0px 960px", opacity: clamp(turn * 3) }}>
      <ArtLayer file="art2.png" scale={1 + 0.22 * pan} x={-150 * pan} y={60 * pan} ox={900} oy={520} />
      <div style={{ ...FILL, background: `rgba(20,21,26,${0.35 * gridIn})` }} />
      {/* the 20 x 20 grid of light sensors */}
      {gridIn > 0.01 && (
        <div style={{
          position: "absolute", left: 540 - (size + 60) / 2, top: 560, width: size + 60, padding: 30, background: OFFWHITE, border: `8px solid ${INK}`,
          borderRadius: 26, boxShadow: `10px 12px 0 ${INK}`, transform: `scale(${gridIn}) rotate(${(1 - gridIn) * 8}deg)`, transformOrigin: "80% 0%",
        }}>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${n}, ${cell}px)`, gap }}>
            {Array.from({ length: n * n }).map((_, i) => {
              const r = Math.floor(i / n), c = i % n;
              const lit = TRIANGLE(r, c) && scan > (r + c * 0.4) / (n * 1.4);
              const sweep = Math.abs(scan * n * 1.4 - (r + c * 0.4)) < 1.2 && scan < 1;
              return <div key={i} style={{ width: cell, height: cell, borderRadius: 5, border: `3px solid ${INK}`, background: lit ? TANGERINE : sweep ? MINT : "#e8e3d8" }} />;
            })}
          </div>
          <div style={{ fontFamily: MONT, fontWeight: 800, fontSize: 30, color: INK, textAlign: "center", marginTop: 18 }}>400 light sensors (20 × 20)</div>
        </div>
      )}
      <Pill x={540} y={300} text="late 1950s" fill={MINT} s={pop(t, lateAt)} size={48} />
      <Pill x={540} y={440} text="THE PERCEPTRON" fill={TANGERINE} s={pop(t, percAt)} size={58} rot={-2} />
    </div>
  );
};

/* ===================== 6. The transformation: brain neuron becomes the perceptron ===================== */
export const S6Morph: React.FC = () => {
  const t = useT();
  const boil = useBoil();
  const start = LINE_START(6) - 0.3;
  const swipe = prog(t, start - 0.25, start + 0.35, eio);
  const inAt = wordAt(6, "inputs"), wAt = wordAt(6, "weights"), addAt = wordAt(6, "add"), limAt = wordAt(6, "limit"), fireAt = wordAt(6, "fire");
  const morph = prog(t, inAt - 0.1, wAt + 0.3, eio);
  const signals = [0, 1, 2].map((i) => ({ dendrite: i, t: prog(t, addAt - 0.2 + i * 0.15, addAt + 0.7 + i * 0.15, (x) => x), size: 15 }));
  const fire = t > fireAt ? prog(t, fireAt, fireAt + 0.7, eo) : 0;
  const pulse = t > fireAt ? prog(t, fireAt, fireAt + 0.6, eio) : null;
  const rows = [
    { at: inAt, from: "branches", to: "inputs" },
    { at: wAt, from: "connection strength", to: "weights" },
    { at: addAt, from: "cell adds up", to: "sum" },
    { at: limAt, from: "fires past a limit", to: "threshold" },
  ];
  return (
    <div style={{ ...FILL }}>
      <Paper />
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil} transform="translate(0,190)">
          <Neuron2D draw={1} morph={morph} widths={[34, 22, 10]} signals={signals} fire={fire} pulse={pulse} sumGlow={prog(t, addAt, addAt + 0.6) * (1 - prog(t, limAt, limAt + 0.6))} />
          {/* weight marks on the three input lines */}
          {morph > 0.9 && INPUT_NODES.map((nd, i) => {
            const mid = { x: (nd.x + SUM.x) / 2, y: (nd.y + SUM.y) / 2 };
            const s = pop(t, wAt + i * 0.12);
            return s > 0.01 ? (
              <g key={i} transform={`translate(${mid.x},${mid.y - 34}) scale(${s})`}>
                <rect x={-34} y={-30} width={68} height={56} rx={14} fill={i === 0 ? TANGERINE : i === 1 ? MINT : OFFWHITE} stroke={INK} strokeWidth={6} />
                <text x={0} y={14} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={38} fill={INK}>w</text>
              </g>
            ) : null;
          })}
          {t > limAt && <rect x={STEP_BOX.x - 62} y={STEP_BOX.y - 54} width={124} height={108} rx={20} fill="none" stroke={TANGERINE} strokeWidth={8}
            opacity={1 - prog(t, limAt + 0.6, limAt + 1.2)} />}
        </g>
      </svg>
      {/* the matching pairs, stacking up at the top */}
      {rows.map((r, i) => {
        const s = pop(t, r.at);
        return s > 0.01 ? (
          <div key={i} style={{
            position: "absolute", left: 60, top: 190 + i * 84, width: 960, display: "flex", alignItems: "center", gap: 14,
            fontFamily: MONT, fontWeight: 800, fontSize: 40, color: INK, transform: `translateX(${(1 - clamp(s)) * -60}px)`, opacity: clamp(s),
          }}>
            <span style={{ background: MINT, border: `5px solid ${INK}`, borderRadius: 999, padding: "2px 20px 6px" }}>{r.from}</span>
            <span style={{ fontSize: 44 }}>→</span>
            <span style={{ background: TANGERINE, border: `5px solid ${INK}`, borderRadius: 999, padding: "2px 20px 6px" }}>{r.to}</span>
          </div>
        ) : null;
      })}
      <Pill x={OUTPUT_NODE.x - 10} y={OUTPUT_NODE.y + 300} text="fire!" s={pop(t, fireAt)} size={42} rot={-4} />
      {/* teal panel that wipes us in from the history scene */}
      <div style={{ ...FILL, background: TEAL, borderRight: `14px solid ${INK}`, transform: `translateX(${swipe * 105}%)` }} />
    </div>
  );
};
void SUM_R;

/* ===================== 7-8. Side by side: how both learn, living cell vs piece of math, then the huge network ===================== */
const half = (cx: number, cy: number, s: number) => `translate(${cx - 565 * s},${cy - 660 * s}) scale(${s})`;
export const S7to8Compare: React.FC = () => {
  const t = useT();
  const boil = useBoil();
  const start = LINE_START(7) - 0.3;
  const split = prog(t, start, start + 0.8, eio);
  const leftDraw = prog(t, start + 0.3, start + 1.3, eio);
  const learn = prog(t, wordAt(7, "changing"), wordAt(7, "connections") + 0.4, eio);
  const diffAt = wordAt(7, "different");
  const livingAt = wordAt(8, "living"), mathAt = wordAt(8, "math"), hugeAt = wordAt(8, "huge"), layersAt = wordAt(8, "layers");
  const breathe = t > livingAt ? 1 + 0.04 * Math.sin((t - livingAt) * 5) : 1;
  const net = prog(t, hugeAt - 0.9, hugeAt - 0.2, eio);                 // the AI side takes over the screen
  const reveal = prog(t, hugeAt - 0.6, layersAt + 0.3, eio);              // camera pulls back over the network
  const aiS = lerp(1, 0.82, split);
  const aiY = lerp(850, 1060, split);
  const weight = lerp(0.2, 0.8, learn);
  const end = prog(t, LINE_START(9) - 0.3, LINE_START(9) + 0.6, eio);
  return (
    <div style={{ ...FILL }}>
      <Paper />
      <div style={{ ...FILL, opacity: 1 - net }}>
        <svg width="1080" height="1920" style={FILL}>
          <g filter={boil}>
            <line x1={70} y1={845} x2={1010} y2={845} stroke={INK} strokeWidth={6} strokeDasharray="14 14" opacity={split * (t > diffAt ? 1 : 0.5)} />
            <g transform={`${half(560, 560, 0.82)} translate(565 660) scale(${breathe}) translate(-565 -660)`} opacity={leftDraw > 0 ? 1 : 0}>
              <Neuron2D draw={leftDraw} widths={[lerp(22, 38, learn), 22, lerp(22, 12, learn)]} dimExtras={0} />
              {learn > 0 && learn < 1 && [0, 1, 2, 3].map((k) => {
                const p = bez(DENDRITES[0], 0.25 + k * 0.08);
                return <circle key={k} cx={p.x + Math.sin(t * 6 + k) * 18} cy={p.y + Math.cos(t * 5 + k) * 18} r={9} fill={MINT} stroke={INK} strokeWidth={4} />;
              })}
            </g>
            <g transform={half(565, aiY, aiS)}>
              <Neuron2D draw={1} morph={1} widths={[lerp(34, 22, learn) + 6, 22, lerp(10, 30, learn)]} />
            </g>
          </g>
        </svg>
        <Pill x={150} y={330} text="Brain" fill={MINT} s={pop(t, start + 0.5)} size={52} />
        <Pill x={140} y={1255} text="AI" fill={TANGERINE} s={pop(t, start + 0.6)} size={52} />
        <Pill x={760} y={905} text={`weight ${weight.toFixed(1)}`} fill={OFFWHITE} s={pop(t, wordAt(7, "changing"))} size={38} />
        <Pill x={800} y={330} text="chemical changes" fill={MINT} s={pop(t, diffAt) * (1 - prog(t, livingAt - 0.4, livingAt - 0.1))} size={36} />
        <Pill x={780} y={1255} text="number updates" fill={TANGERINE} s={pop(t, diffAt + 0.15) * (1 - prog(t, mathAt - 0.7, mathAt - 0.4))} size={36} />
        <Pill x={800} y={330} text="a living cell" fill={OFFWHITE} s={pop(t, livingAt)} size={40} rot={-3} />
        <Pill x={700} y={1255} text="a small piece of math" fill={OFFWHITE} s={pop(t, mathAt - 0.3)} size={36} rot={2} />
      </div>
      {/* the AI side grows into a huge layered network */}
      {net > 0.01 && (
        <div style={{ ...FILL, opacity: net * (1 - 0.55 * end), transform: `scale(${1 - 0.15 * end})`, transformOrigin: "540px 700px" }}>
          <div style={{ position: "absolute", left: 0, top: 160, width: 1080, height: 1100 }}>
            <Network3D width={1080} height={1100} reveal={reveal} t={t} />
          </div>
          <Pill x={540} y={1210} text="huge numbers, in layers" fill={TANGERINE} s={pop(t, layersAt - 0.2) * (1 - end)} size={44} />
        </div>
      )}
    </div>
  );
};

/* ===================== 9. End card ===================== */
export const S9End: React.FC = () => {
  const t = useT();
  const boil = useBoil();
  const sendAt = wordAt(9, "send"), comAt = wordAt(9, "comment");
  const plane = pop(t, sendAt), bubble = pop(t, comAt);
  const fly = prog(t, sendAt + 0.6, sendAt + 1.6, eio);
  return (
    <div style={FILL}>
      <svg width="1080" height="1920" style={FILL}>
        <g filter={boil}>
          <g transform={`translate(${300 + fly * 30},${640 - fly * 30}) scale(${Math.max(0, plane)}) rotate(${(1 - clamp(plane)) * -20})`}>
            <circle r={130} fill={TANGERINE} stroke={INK} strokeWidth={10} />
            <polygon points="-66,-6 70,-52 30,62 8,12" fill={OFFWHITE} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
            <line x1={8} y1={12} x2={70} y2={-52} stroke={INK} strokeWidth={8} strokeLinecap="round" />
          </g>
          <g transform={`translate(780,640) scale(${Math.max(0, bubble)}) rotate(${(1 - clamp(bubble)) * 20})`}>
            <circle r={130} fill={MINT} stroke={INK} strokeWidth={10} />
            <path d="M-66,-42 Q-66,-66 -42,-66 L42,-66 Q66,-66 66,-42 L66,18 Q66,42 42,42 L-6,42 L-42,74 L-36,42 L-42,42 Q-66,42 -66,18 Z" fill={OFFWHITE} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
            <circle cx={-28} cy={-12} r={9} fill={INK} /><circle cx={0} cy={-12} r={9} fill={INK} /><circle cx={28} cy={-12} r={9} fill={INK} />
          </g>
        </g>
      </svg>
      <Pill x={300} y={830} text="SEND IT" fill={OFFWHITE} s={plane} size={48} />
      <Pill x={780} y={830} text="COMMENT" fill={OFFWHITE} s={bubble} size={48} />
    </div>
  );
};
void eo; void lerp; void STEP_BOX;
