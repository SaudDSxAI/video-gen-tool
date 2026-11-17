import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { C, CAPS, CUES, FPS, K, LS, LE, Q, TOTAL, VOICE_END, W, H, clamp, eb, eio, eo, lerp, prog, sf } from "./common";
import { FONT, loadFonts } from "./fonts";
import { BallG, Card, Cam, F_BOWL, F_BUMPY, FF, Pop, Ring, RubberWord, Sparks, Surface, Tag, fmt, gdPath, grad, proj, useT } from "./Parts";

export const DT_GD_TOTAL = TOTAL;
const END = TOTAL / FPS;
const INK = C.ink, YEL = C.yellow, ORG = C.orange;

/* ================= TIMES (all from spoken words) ================= */
const T = {
  /* g01 */ s1: LS("g01"), descent: K("g01", "descent", 1, 0.1), nn: K("g01", "neural", 1, 0.15), mist: K("g01", "mistakes", 1, 0.1), adj: K("g01", "adjusting", 1, 0.1), wts: K("g01", "weights", 1, 0.05), st1: K("g01", "step", 1, 0.05), st2: K("g01", "step", 2, 0.05),
  /* g02 */ s2: LS("g02"), pred: K("g02", "prediction", 1, 0.1), comp: K("g02", "compare"), right: K("g02", "right", 1, 0.1), answer: K("g02", "answer"), number: K("g02", "number"), loss: K("g02", "loss", 1, 0.1), higher: K("g02", "Higher", 1, 0.1), bigger: K("g02", "bigger", 1, 0.1), mist2: K("g02", "mistakes", 1, 0.1),
  /* g03 */ s3: LS("g03"), imagine: K("g03", "Imagine", 1, 0.1), hill: K("g03", "hill", 1, 0.1), higher3: K("g03", "higher", 1, 0.1), greater: K("g03", "greater"), loss3: K("g03", "loss", 1, 0.1), goal: K("g03", "goal"), bottom: K("g03", "bottom", 1, 0.1),
  /* g04 */ s4: LS("g04"), lost: K("g04", "lost", 1, 0.15), fog: K("g04", "fog", 1, 0.1), only: K("g04", "only", 1, 0.1), feels: K("g04", "feels", 1, 0.05), slope4: K("g04", "slope", 1, 0.1), feet: K("g04", "feet", 1, 0.1),
  /* g05 */ s5: LS("g05"), that: K("g05", "That", 1, 0.1), slope5: K("g05", "slope", 1, 0.1), gradient: K("g05", "gradient", 1, 0.1), dir: K("g05", "direction"), incr: K("g05", "increases"), fastest: K("g05", "fastest"), so: K("g05", "So", 1, 0.1), mv: K("g05", "moves", 1, 0.05), opp: K("g05", "opposite", 1, 0.25),
  /* g06 */ s6: LS("g06"), newW: K("g06", "New", 1, 0.1), eq: K("g06", "equals", 1, 0.1), old: K("g06", "old", 1, 0.1), minus1: K("g06", "minus", 1, 0.1), lr1: K("g06", "learning", 1, 0.1), times: K("g06", "times", 1, 0.1), grad6: K("g06", "gradient", 1, 0.1),
  say: K("g06", "Say", 1, 0.1), loss6: K("g06", "loss", 1, 0.1), minus2: K("g06", "minus", 2, 0.1), three1: K("g06", "3", 1, 0.1), squared: K("g06", "squared", 1, 0.15), best: K("g06", "best", 1, 0.1), three2: K("g06", "3", 2, 0.1),
  at0: K("g06", "At", 1, 0.1), zero1: K("g06", "0", 1, 0.1), slope: K("g06", "slope", 1, 0.1), minus3: K("g06", "minus", 3, 0.1), six: K("g06", "6", 1, 0.1),
  with: K("g06", "With", 1, 0.1), lr2: K("g06", "learning", 2, 0.1), zero2: K("g06", "0", 2, 0.1), moves: K("g06", "moves", 1, 0.1), zero3: K("g06", "0", 3, 0.1), then: K("g06", "then", 1, 0.1), one2: K("g06", "1", 2, 0.1),
  /* g07 */ s7: LS("g07"), sets: K("g07", "sets", 1, 0.1), small: K("g07", "small", 1, 0.1), slow: K("g07", "slow", 1, 0.1), big: K("g07", "big", 1, 0.2), jumps: K("g07", "jumps", 1, 0.1),
  /* g08 */ s8: LS("g08"), large: K("g08", "Large", 1, 0.1), bill: K("g08", "billions", 1, 0.1), back: K("g08", "Backpropagation", 1, 0.1), grads: K("g08", "gradients", 1, 0.1), train: K("g08", "Training", 1, 0.1), batches: K("g08", "batches", 1, 0.2), speed: K("g08", "speed", 1, 0.1), adam: K("g08", "Adam", 1, 0.2), each: K("g08", "each", 1, 0.1),
  /* g09 */ s9: LS("g09"), hill9: K("g09", "hill", 1, 0.1), smooth: K("g09", "smooth", 1, 0.1), guar: K("g09", "guaranteed", 1, 0.2), prac: K("g09", "practice", 1, 0.1), well: K("g09", "well", 1, 0.2),
  /* g10 */ s10: LS("g10"), meas: K("g10", "measure", 1, 0.1), calc10: K("g10", "calculate", 1, 0.1), upd: K("g10", "update", 1, 0.1), rep: K("g10", "repeat", 1, 0.1), thats: K("g10", "That's", 1, 0.1), learn: K("g10", "learn", 1, 0.1),
};
const E = { s1: LS("g02") - 0.12, s2: LS("g03") - 0.12, s3: LS("g06") - 0.1, s6: LS("g07") - 0.12, s7: LS("g08") - 0.1, s8: LS("g09") - 0.12, s9: LS("g10") - 0.12 };

/* ================= SOUND CUES ================= */
const POPS = ["ui_pop_1", "ui_pop_2", "ui_pop_3", "ui_pop_4", "bubble_pop_1", "bubble_pop_2"];
let pi = 0;
const pop = (at: number, v = 0.18) => Q(at, POPS[pi++ % POPS.length], v);
const tk = (at: number, v = 0.1) => Q(at, "tick", v);
const hit = (at: number, v = 0.24) => Q(at, "impact_soft_1", v);
const blip = (at: number, v = 0.1) => Q(at, "data_blips_1", v);
const snap = (at: number, v = 0.2) => Q(at, "lock_snap_1", v);
const key = (at: number, v = 0.1) => Q(at, "keyboard_typing_1", v);
const ding = (at: number, v = 0.16) => Q(at, "success_chime_1", v);

/* S1 */
Q(0.55, "ui_slide_in_3", 0.14); [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => tk(0.55 + i * 0.045, 0.1)); Q(T.descent - 0.12, "whoosh_hit_1", 0.26); hit(T.descent + 0.05, 0.22);
[0, 1, 2, 3, 4, 5, 6].forEach((i) => tk(T.descent + i * 0.045, 0.1));
pop(T.nn, 0.18); [0, 0.15, 0.3].forEach((d) => pop(T.nn + 0.2 + d, 0.12)); Q(T.nn + 0.5, "scan_beep_1", 0.1);
hit(T.mist + 0.05, 0.24); Q(T.mist, "switch_click_3", 0.14);
Q(T.adj, "data_blips_1", 0.12); [0, 0.25, 0.5, 0.75].forEach((d) => tk(T.wts + d, 0.1));
pop(T.st1 + 0.05, 0.18); pop(T.st2 + 0.05, 0.2); Q(T.st2 + 0.3, "magic_sparkle_1", 0.1);
/* S2 */
Q(E.s1 + 0.02, "ui_slide_in_1", 0.13); pop(T.pred, 0.18); Q(T.pred - 0.1, "swish_fast_1", 0.1);
Q(T.right - 0.1, "swish_fast_3", 0.1); pop(T.right + 0.1, 0.18);
hit(T.answer + 0.45, 0.28); Q(T.answer + 0.45, "glitch_3", 0.2);
key(T.number - 0.1, 0.1); blip(T.number + 0.2, 0.1); snap(T.loss + 0.35, 0.2); ding(T.loss + 0.5, 0.12);
pop(T.higher, 0.16); Q(T.bigger - 0.05, "ui_confirm_2", 0.1); hit(T.mist2 + 0.15, 0.24);
/* S3 */
Q(E.s2 + 0.02, "ui_slide_in_3", 0.13); pop(T.imagine, 0.15); Q(T.imagine, "riser_short_3", 0.1); hit(T.imagine + 0.85, 0.2);
pop(T.higher3, 0.18); pop(T.goal, 0.16); Q(T.bottom - 0.05, "swish_fast_1", 0.14); pop(T.bottom + 0.2, 0.2); Q(T.bottom + 0.25, "magic_sparkle_1", 0.12);
/* S4: fog, can't see */
Q(T.lost - 0.1, "reveal_shimmer_1", 0.12); hit(T.lost + 0.05, 0.2); hit(T.fog, 0.22);
pop(T.only, 0.14); pop(T.feels, 0.12); Q(T.slope4 - 0.05, "swish_fast_3", 0.12); snap(T.slope4 + 0.1, 0.18); hit(T.feet, 0.18);
/* S5 */
Q(T.that - 0.04, "electric_zap_1", 0.12); pop(T.gradient, 0.2); Q(T.gradient + 0.1, "ui_confirm_1", 0.14);
Q(T.incr, "ui_confirm_2", 0.1); Q(T.so - 0.05, "swish_fast_3", 0.18); snap(T.so + 0.3, 0.22); Q(T.mv - 0.05, "swish_fast_1", 0.16);
[0.0, 0.18, 0.36, 0.54, 0.72, 0.9, 1.08].forEach((d) => pop(T.mv + 0.1 + d, 0.1)); ding(T.mv + 1.35, 0.18);
/* S6: formula sounds */
Q(E.s3 + 0.02, "ui_slide_in_1", 0.12);
([[T.newW, 0], [T.eq, 1], [T.old, 0], [T.minus1, 1], [T.lr1, 0], [T.times, 1], [T.grad6, 0]] as [number, number][]).forEach(([a, op], i) => { key(a - 0.05, 0.08); op ? snap(a + 0.02, 0.16) : pop(a + 0.02, 0.16); void i; });
Q(T.grad6 + 0.55, "reveal_shimmer_1", 0.12); ding(T.grad6 + 0.7, 0.1);
key(T.say, 0.1); blip(T.loss6 + 0.1, 0.1); pop(T.minus2, 0.14); pop(T.three1, 0.16); Q(T.squared - 0.05, "scan_beep_1", 0.1); Q(T.squared + 0.1, "data_blips_1", 0.14);
[0, 0.18, 0.36, 0.54, 0.72].forEach((d) => tk(T.squared + 0.2 + d, 0.1));
Q(T.best - 0.02, "reveal_shimmer_1", 0.16); pop(T.best + 0.05, 0.18); ding(T.three2 + 0.1, 0.22); Q(T.three2 + 0.1, "magic_sparkle_2", 0.14);
pop(T.zero1, 0.2); hit(T.zero1 + 0.05, 0.2); Q(T.slope, "swish_fast_1", 0.12); hit(T.six, 0.26);
Q(T.lr2, "ui_confirm_2", 0.14); key(T.zero2 - 0.05, 0.09); pop(T.zero2 + 0.05, 0.16);
key(T.moves, 0.1); blip(T.moves + 0.2, 0.1); Q(T.zero3 - 0.1, "swish_fast_3", 0.14); hit(T.zero3 + 0.35, 0.24); Q(T.zero3 + 0.35, "magic_sparkle_1", 0.14);
key(T.then, 0.1); Q(T.one2 - 0.12, "swish_fast_1", 0.14); hit(T.one2 + 0.38, 0.24); Q(T.one2 + 0.38, "magic_sparkle_2", 0.14); ding(T.one2 + 0.6, 0.16);
/* S7 */
Q(E.s6 + 0.02, "ui_slide_in_3", 0.12); pop(T.sets, 0.16); pop(T.small, 0.18); [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => tk(T.small + 0.35 + i * 0.28, 0.09));
Q(T.big - 0.05, "ui_confirm_3", 0.14); pop(T.big + 0.05, 0.2);
[0, 1, 2, 3].forEach((i) => { Q(T.big + 0.35 + i * 0.6, "swish_fast_1", 0.14); hit(T.big + 0.7 + i * 0.6, 0.2); });
/* S8 */
Q(E.s7 + 0.02, "ui_slide_in_1", 0.12); pop(T.large, 0.16); Q(T.bill - 0.05, "ui_confirm_2", 0.1); [0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach((d) => blip(T.bill + d, 0.06)); hit(T.bill + 0.1, 0.22);
Q(T.back - 0.05, "electric_zap_1", 0.12); pop(T.back + 0.05, 0.18); [0, 0.25, 0.5, 0.75].forEach((d) => tk(T.back + 0.4 + d, 0.1));
pop(T.train, 0.16); [0, 0.12, 0.24, 0.36].forEach((d) => pop(T.batches - 0.4 + d, 0.1)); snap(T.batches + 0.2, 0.22);
Q(T.adam - 0.05, "ui_confirm_1", 0.16); pop(T.adam + 0.05, 0.2); [0, 0.2, 0.4, 0.6, 0.8].forEach((d) => tk(T.adam + 0.3 + d, 0.09)); ding(T.adam + 1.4, 0.14);
/* S9 */
Q(E.s8 + 0.02, "ui_slide_in_3", 0.12); Q(T.hill9 - 0.1, "riser_short_3", 0.12); hit(T.smooth, 0.24); Q(T.smooth, "glitch_3", 0.14);
pop(T.guar, 0.16); Q(T.guar - 0.05, "switch_click_3", 0.12); Q(T.prac, "swish_fast_3", 0.14); ding(T.well + 0.1, 0.2);
/* S10 */
Q(E.s9 + 0.02, "ui_slide_in_1", 0.12);
[T.meas, T.calc10, T.upd, T.rep].forEach((a, i) => { hit(a + 0.08, 0.2); Q(a + 0.08, "switch_click_3", 0.12); pop(a + 0.2, 0.12); void i; });
Q(T.thats - 0.05, "magic_sparkle_2", 0.14); snap(T.learn + 0.1, 0.2); ding(T.learn + 0.3, 0.2);

const SHAKES = [T.descent + 0.05, T.mist + 0.05, T.answer + 0.45, T.fog, T.gradient + 0.02, T.zero3 + 0.35, T.one2 + 0.38, T.smooth, T.meas + 0.08, T.calc10 + 0.08, T.upd + 0.08, T.rep + 0.08];

/* ================= helpers ================= */
const Scene: React.FC<{ t: number; a: number; b: number; fadeIn?: number; fadeOut?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ t, a, b, fadeIn = 0.15, fadeOut = 0.15, children, style }) => {
  if (t < a - 0.01 || t > b + 0.01) return null;
  const o = clamp((t - a) / fadeIn) * clamp((b - t) / fadeOut);
  return <AbsoluteFill style={{ opacity: o, ...style }}>{children}</AbsoluteFill>;
};
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>{children}</svg>;
const wob = (t: number, i: number, k = 1) => Math.sin(t * 7 + i * 2.1) * k;

/* ================= S1: title + neural net ================= */
const NET_N = [5, 8, 8, 6, 3];
const NET_X = [120, 330, 540, 750, 960];
const NET: [number, number][][] = NET_N.map((n, li) => Array.from({ length: n }, (_, i) => [NET_X[li], 1060 + (i - (n - 1) / 2) * 56] as [number, number]));
const NET_LABELS: [number, number, number][] = [[0, 1, 2], [0, 3, 6], [1, 2, 1], [1, 6, 5], [2, 1, 3], [2, 5, 4], [3, 1, 0], [3, 4, 2]];
const NET_W = [0.8, -0.3, 1.2, 0.5, -0.9, 0.4, 1.1, -0.6];
const S1: React.FC<{ t: number }> = ({ t }) => {
  const zoom = prog(t, E.s1 - 0.5, E.s1);
  const sc = 1 + eio(zoom) * 1.1;
  const netA = eo(prog(t, T.nn, T.nn + 0.5));
  const wrong = eo(prog(t, T.mist, T.mist + 0.3)) * (1 - prog(t, T.adj - 0.05, T.adj + 0.4));
  const flick = prog(t, T.adj, T.adj + 0.2);
  const edges: { a: [number, number]; b: [number, number]; i: number }[] = [];
  NET.forEach((L, li) => { if (li < NET.length - 1) L.forEach((p, pi2) => NET[li + 1].forEach((q, qi) => edges.push({ a: p, b: q, i: li * 31 + pi2 * 7 + qi }))); });
  const stairs = [0, 1, 2, 3].map((i) => ({ x: 250 + i * 150, y: 1440 + i * 50 }));
  const ballStep = t < T.st1 ? 0 : t < T.st2 ? clamp((t - T.st1) / 0.35) + 0 : 1 + clamp((t - T.st2) / 0.35);
  const bi = Math.min(ballStep, 3);
  const bx = lerp(stairs[Math.floor(Math.min(bi, 2.999))].x, stairs[Math.floor(Math.min(bi, 2.999)) + 1].x, bi - Math.floor(Math.min(bi, 2.999)));
  const by = lerp(stairs[Math.floor(Math.min(bi, 2.999))].y, stairs[Math.floor(Math.min(bi, 2.999)) + 1].y, bi - Math.floor(Math.min(bi, 2.999))) - 54 - Math.sin((bi % 1) * Math.PI) * 50;
  return (
    <Scene t={t} a={0.3} b={E.s1} fadeIn={0.3} fadeOut={0.4}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${sc})`, transformOrigin: "50% 330px" }}>
        <div style={{ position: "absolute", left: 0, top: 150, width: W }}><RubberWord text="GRADIENT" t={t} a={0.55} size={176} /></div>
        <div style={{ position: "absolute", left: 0, top: 340, width: W }}><RubberWord text="DESCENT" t={t} a={T.descent} size={176} /></div>
        <Svg>
          {edges.map((e, i) => {
            const w = 2 + (flick > 0 ? 2 + Math.abs(wob(t, e.i, 3)) : 0);
            return <line key={i} x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} stroke={INK} strokeWidth={w} opacity={netA * (flick > 0 ? 0.5 : 0.28)} />;
          })}
          {NET.map((L, li) => L.map((p, i) => {
            const isOut = li === NET.length - 1;
            const pulse = (t * 1.6 - li * 0.3) % 1.6;
            return <circle key={`${li}-${i}`} cx={p[0]} cy={p[1]} r={(isOut ? 27 : 18) * (0.3 + 0.7 * netA)} fill={isOut && wrong > 0 ? ORG : li === 0 ? YEL : "#fff"} stroke={INK} strokeWidth={isOut ? 6 : 5} opacity={netA} style={{ filter: pulse < 0.3 && t > T.nn ? "brightness(0.95)" : undefined }} />;
          }))}
          {/* travelling signal */}
          {t > T.nn + 0.4 && t < T.mist + 0.6 && edges.filter((e) => e.i % 5 === 0).map((e, i) => {
            const p = ((t * 0.9 + i * 0.13) % 1);
            return <circle key={i} cx={lerp(e.a[0], e.b[0], p)} cy={lerp(e.a[1], e.b[1], p)} r={11} fill={YEL} stroke={INK} strokeWidth={4} />;
          })}
          {wrong > 0 && NET[3].map((p, i) => <text key={i} x={p[0]} y={p[1] + 13} textAnchor="middle" fontSize={38} fontWeight={700} fill="#fff" style={{ ...FF, opacity: wrong }}>✗</text>)}
          {/* stairs + ball */}
          {t > T.st1 - 0.3 && stairs.map((s, i) => <rect key={i} x={s.x - 60} y={s.y} width={170} height={20 + (3 - i) * 0} rx={8} fill={i === 3 ? YEL : INK} opacity={eo(prog(t, T.st1 - 0.3, T.st1 + 0.1))} />)}
          {t > T.st1 - 0.1 && <BallG x={bx} y={by} r={40} spin={t * 200} />}
        </Svg>
        <Pop t={t} a={T.nn} style={{ left: 60, top: 740 }}><Tag bg={INK} fg={YEL} size={40}>NEURAL NETWORK</Tag></Pop>
        <Pop t={T.mist < t ? t : -1} a={T.mist} o0={T.adj - 0.05} o1={T.adj + 0.25} style={{ left: 640, top: 740 }}><Tag size={44} rot={4}>WRONG ANSWER</Tag></Pop>
        {flick > 0 && <Svg>{NET_LABELS.map(([li, i, j], k) => {
          const A = NET[li][i], B = NET[li + 1][j];
          const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
          const v = NET_W[k] + (flick >= 1 ? Math.sin(t * 6 + k * 2) * 0.4 : 0);
          const txt = fmt(v, 1);
          return <g key={k} opacity={flick}><rect x={mx - 36} y={my - 19} width={72} height={38} rx={10} fill="#fff" stroke={INK} strokeWidth={4} /><text x={mx} y={my + 1} textAnchor="middle" dominantBaseline="central" fontSize={28} fontWeight={700} fill={INK} style={FF}>{txt}</text></g>;
        })}</Svg>}
        <Pop t={t} a={T.adj + 0.1} style={{ left: 60, top: 1330 }}><Tag bg={YEL} fg={INK} size={40}>WEIGHTS</Tag></Pop>
      </div>
    </Scene>
  );
};

/* ================= S2: prediction vs answer = loss ================= */
const S2: React.FC<{ t: number }> = ({ t }) => {
  const clash = clamp((t - (T.answer + 0.45)) / 0.8);
  const L = (a: number) => (a - 3) * (a - 3);
  const ex = [{ pred: 3.4, x: 120 }, { pred: 7.0, x: 600 }];
  const mA = prog(t, T.higher, T.bigger + 0.3);
  const lossCount = lerp(0, 1.44, eo(prog(t, T.loss + 0.1, T.loss + 0.6)));
  return (
    <Scene t={t} a={E.s1} b={E.s2} fadeIn={0.25} fadeOut={0.2}>
      {/* model with flickering weights */}
      <Pop t={t} a={T.s2 + 0.05} style={{ left: 190, top: 170 }}>
        <Card style={{ width: 700, height: 190, padding: "14px 24px" }}>
          <div style={{ fontWeight: 700, fontSize: 40 }}>MODEL <span style={{ fontWeight: 500, fontSize: 30, opacity: 0.6 }}>weights</span></div>
          <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} style={{ flex: 1, background: C.card, border: `4px solid ${INK}`, borderRadius: 12, textAlign: "center", fontWeight: 700, fontSize: 40, padding: "6px 0", ...FF }}>
                {t < T.pred ? fmt(Math.sin(t * 5 + i * 1.7) * 1.2, 1) : fmt(Math.sin(i * 1.7) * 1.2, 1)}
              </div>
            ))}
          </div>
        </Card>
      </Pop>
      {/* prediction card from left, answer from right */}
      <div style={{ position: "absolute", left: lerp(-500, 110, eo(prog(t, T.pred, T.pred + 0.4))) + clash * 55, top: 500, opacity: prog(t, T.pred, T.pred + 0.1) }}>
        <Card style={{ width: 380, padding: "16px 24px", textAlign: "center" }} bg={YEL}><div style={{ fontSize: 34, fontWeight: 600 }}>PREDICTION</div><div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.05 }}>4.2</div></Card>
      </div>
      <div style={{ position: "absolute", left: lerp(1200, 590, eo(prog(t, T.right, T.right + 0.4))) - clash * 55, top: 500, opacity: prog(t, T.right, T.right + 0.1) }}>
        <Card style={{ width: 380, padding: "16px 24px", textAlign: "center" }}><div style={{ fontSize: 34, fontWeight: 600 }}>RIGHT ANSWER</div><div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1.05 }}>3.0</div></Card>
      </div>
      <Svg>
        <Sparks x={540} y={620} age={t - (T.answer + 0.45)} n={14} len={150} />
        <Ring x={540} y={620} age={t - (T.answer + 0.45)} color={ORG} />
      </Svg>
      {/* loss formula */}
      <Pop t={t} a={T.number} style={{ left: 0, top: 820, width: W }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <Card style={{ padding: "18px 30px", ...FF }} bg="#fff">
            <div style={{ fontSize: 30, fontWeight: 600, opacity: 0.65, textAlign: "center" }}>one way to measure it</div>
            <div style={{ fontSize: 58, fontWeight: 700, textAlign: "center", marginTop: 4 }}>loss = (4.2 {"−"} 3.0)² = <span style={{ color: ORG }}>{fmt(lossCount, 2)}</span></div>
          </Card>
        </div>
      </Pop>
      {/* two meters */}
      <Pop t={t} a={T.higher} style={{ left: 0, top: 1040, width: W }}>
        <div style={{ textAlign: "center", fontSize: 40, fontWeight: 700, ...FF }}>HIGHER LOSS = BIGGER MISTAKE</div>
      </Pop>
      <Svg>
        {mA > 0 && ex.map((e, i) => {
          const loss = L(e.pred), hh = (loss / 16) * 360 * eo(mA) + 10;
          const base = 1560;
          return (
            <g key={i} opacity={clamp(mA * 3)}>
              <rect x={e.x} y={base - 380} width={360} height={380} rx={20} fill={C.card} stroke={INK} strokeWidth={6} />
              <rect x={e.x + 20} y={base - 10 - hh} width={320} height={hh} rx={10} fill={i ? ORG : YEL} stroke={INK} strokeWidth={5} />
              <text x={e.x + 180} y={base - 325} textAnchor="middle" fontSize={32} fontWeight={600} fill={INK} style={FF}>{`prediction ${e.pred.toFixed(1)}`}</text>
              <text x={e.x + 180} y={base - 400} textAnchor="middle" fontSize={0} fill={INK}>{""}</text>
              <text x={e.x + 180} y={base - 20 - Math.max(hh, 60) + (hh < 90 ? -10 : 52)} textAnchor="middle" fontSize={58} fontWeight={700} fill={i ? "#fff" : INK} style={FF}>{`LOSS ${(loss * eo(mA)).toFixed(i ? 0 : 2)}`}</text>
            </g>
          );
        })}
      </Svg>
    </Scene>
  );
};

/* ================= S3-S5: the 3D hill, fog, gradient arrow ================= */
const START: [number, number] = [-0.62, 0.55];
const PATH = gdPath(F_BOWL, START[0], START[1], 0.14, 7);
const bowlCam = (t: number): Cam => {
  const g = eo(prog(t, T.s3, T.s3 + 1.4));
  return { cx: 575, cy: 860, S: lerp(360, 465, eo(prog(t, T.s3, T.s3 + 1.2))), rot: 0.35 + (t - T.s3) * 0.075, k: lerp(0.8, 0.62, eio(prog(t, T.s3, T.s5 + 5))), zs: 235, grow: g, z0: 1.1, fmax: 1.1 };
};
const pathPos = (p: number): [number, number] => {
  const n = PATH.length - 1, x = clamp(p) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const e = eio(f);
  return [lerp(PATH[i][0], PATH[i + 1][0], e), lerp(PATH[i][1], PATH[i + 1][1], e)];
};
const lossAt = (x: number, y: number) => 10 * F_BOWL(x, y);

const Hill: React.FC<{ t: number }> = ({ t }) => {
  const a = T.s3 - 0.15, b = LS("g06") + 0.6;
  if (t < a || t > b) return null;
  const fadeIn = clamp((t - a) / 0.25), fadeOut = clamp((b - t) / 0.5);
  const cam = bowlCam(t);
  const roll = prog(t, T.mv - 0.05, T.mv + 1.3);
  const p = pathPos(roll);
  const [bx0, by0] = proj(cam, F_BOWL, p[0], p[1]);
  const R = 46;
  const bx = bx0, by = by0 - R * 0.9;
  const trail = PATH.slice(0, Math.max(1, Math.floor(roll * (PATH.length - 1)) + 1)).map(([x, y]) => proj(cam, F_BOWL, x, y));
  // fog: hides the hill, only a small circle around the ball stays clear
  const fogIn = clamp(prog(t, T.lost - 0.3, T.lost + 0.7));
  const fogOut = prog(t, T.so + 0.1, T.mv + 1.3);
  const fog = fogIn * (1 - fogOut);
  const vis = lerp(150, 330, fogOut);
  // gradient direction at the start point, projected to the screen
  const g = grad(F_BOWL, START[0], START[1]);
  const gl = Math.hypot(g[0], g[1]);
  const up: [number, number] = [g[0] / gl, g[1] / gl];
  const sP = proj(cam, F_BOWL, START[0], START[1]);
  const tipUp = proj(cam, F_BOWL, START[0] + up[0] * 0.25, START[1] + up[1] * 0.25);
  const tipDn = proj(cam, F_BOWL, START[0] - up[0] * 0.25, START[1] - up[1] * 0.25);
  const flip = eio(prog(t, T.so, T.so + 0.55));
  const vx = lerp(tipUp[0] - sP[0], tipDn[0] - sP[0], flip), vy = lerp(tipUp[1] - sP[1], tipDn[1] - sP[1], flip);
  const ax = sP[0], ay = sP[1] - R * 0.9;
  const ang = Math.atan2(vy, vx);
  const arrowOn = t > T.gradient && roll < 0.02;
  const alen = Math.hypot(vx, vy) * eo(prog(t, T.gradient, T.gradient + 0.35));
  const arrowCol = flip > 0.5 ? YEL : ORG;
  // local slope line under the feet (what the model feels)
  const slopeOn = t > T.slope4 - 0.05 && t < T.gradient - 0.05 && roll < 0.02;
  const ux = (tipUp[0] - sP[0]), uy = (tipUp[1] - sP[1]);
  const un = Math.hypot(ux, uy) || 1;
  const sx = ux / un, sy = uy / un;
  const rimPt = proj(cam, F_BOWL, -0.95, -0.3);
  const botPt = proj(cam, F_BOWL, 0.02, 0.02);
  const curLoss = lossAt(p[0], p[1]);
  const shake = t > T.fog && t < T.fog + 0.45 ? Math.sin(t * 60) * 10 : Math.sin(t * 9) * 2;
  return (
    <AbsoluteFill style={{ opacity: fadeIn * fadeOut }}>
      <Surface cam={cam} f={F_BOWL} />
      <Svg>
        {roll > 0 && <polyline points={trail.map((z) => `${z[0]},${z[1] - 8}`).join(" ")} fill="none" stroke={ORG} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />}
        {roll > 0 && trail.slice(1).map((z, i) => <circle key={i} cx={z[0]} cy={z[1] - 8} r={10} fill={INK} stroke="#fff" strokeWidth={4} />)}
        {t > T.bottom && t < T.lost && <g opacity={eo(prog(t, T.bottom, T.bottom + 0.3)) * (1 - prog(t, T.lost - 0.2, T.lost + 0.3))}>
          <polygon points={starPts(botPt[0], botPt[1] - 6, 46, 21)} fill={YEL} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        </g>}
      </Svg>
      {/* fog with a small clear circle around the ball */}
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${bx}px ${by}px, rgba(255,255,255,0) 0px, rgba(255,255,255,0) ${vis * 0.8}px, rgba(255,255,255,${0.97 * fog}) ${vis * 2.2}px)` }} />
      {fog > 0.3 && [0, 1, 2, 3].map((i) => (
        <div key={i} style={{ position: "absolute", left: 80 + i * 250 + Math.sin(t * 0.8 + i * 2) * 60, top: 520 + (i % 2) * 330 + Math.cos(t * 0.6 + i) * 40, width: 420, height: 170, borderRadius: 200, background: "rgba(255,255,255,0.9)", filter: "blur(26px)", opacity: fog * 0.9 }} />
      ))}
      <Svg>
        {/* the small area the model can "see" */}
        {fog > 0.5 && t > T.only - 0.1 && <circle cx={bx} cy={by + 14} r={vis * 0.8} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="16 12" opacity={fog * eo(prog(t, T.only - 0.1, T.only + 0.3))} />}
        {slopeOn && <g opacity={eo(prog(t, T.slope4 - 0.05, T.slope4 + 0.25))}>
          <line x1={bx - sx * 95} y1={by + 50 - sy * 95} x2={bx + sx * 95} y2={by + 50 + sy * 95} stroke={ORG} strokeWidth={14} strokeLinecap="round" />
        </g>}
        {arrowOn && alen > 4 && (
          <g transform={`translate(${ax},${ay}) rotate(${(ang * 180) / Math.PI})`}>
            <line x1={0} y1={0} x2={alen - 10} y2={0} stroke={INK} strokeWidth={34} strokeLinecap="round" />
            <line x1={0} y1={0} x2={alen - 10} y2={0} stroke={arrowCol} strokeWidth={20} strokeLinecap="round" />
            <polygon points={`${alen - 18},-42 ${alen + 54},0 ${alen - 18},42`} fill={arrowCol} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          </g>
        )}
        {fog > 0.4 && t < T.so && [0, 1, 2, 3, 4].map((i) => <text key={i} x={bx + Math.cos(t * 1.5 + i * 1.26) * (vis * 1.15)} y={by + Math.sin(t * 1.5 + i * 1.26) * (vis * 0.85)} fontSize={72} fontWeight={700} textAnchor="middle" fill={INK} opacity={fog} style={FF}>?</text>)}
        <BallG x={bx} y={by} r={R} spin={roll * 900} />
        <Sparks x={bx} y={by} age={t - (T.so + 0.55)} n={10} len={120} color={YEL} />
        <Ring x={bx} y={by} age={t - (T.mv + 1.3)} color={YEL} max={200} />
      </Svg>
      {/* labels that follow the 3D scene */}
      <Pop t={t} a={T.higher3} o0={T.lost - 0.2} o1={T.lost + 0.3} style={{ left: rimPt[0] - 150, top: rimPt[1] - 130 }}><Tag size={46} rot={-5}>HIGH LOSS</Tag></Pop>
      <Pop t={t} a={T.greater + 0.1} o0={T.lost - 0.2} o1={T.lost + 0.3} style={{ left: botPt[0] - 130, top: botPt[1] + 70 }}><Tag bg={INK} fg={YEL} size={46} rot={4}>LOW LOSS</Tag></Pop>
      <Pop t={t} a={T.loss3} o0={T.lost - 0.2} o1={T.lost + 0.2} style={{ left: 40, top: 360 }}><div style={{ ...FF, fontWeight: 700, fontSize: 44 }}>LOSS {"↑"}</div></Pop>
      <Pop t={t} a={T.bottom} o0={T.lost - 0.2} o1={T.lost + 0.2} style={{ left: 0, top: 1380, width: W }}><div style={{ textAlign: "center" }}><Tag bg={YEL} fg={INK} size={58}>GOAL: THE BOTTOM {"★"}</Tag></div></Pop>
      {/* S4: the problem */}
      {t > T.lost - 0.2 && t < T.slope5 + 0.1 && (
        <div style={{ position: "absolute", left: 0, top: 230, width: W, textAlign: "center", ...FF, fontWeight: 700, fontSize: 118, color: INK, opacity: clamp(prog(t, T.lost - 0.1, T.lost + 0.25)) * (1 - prog(t, T.slope5 - 0.1, T.slope5 + 0.1)), transform: `translateX(${shake}px) rotate(${Math.sin(t * 9) * 1.5}deg)`, textShadow: `9px 9px 0 ${YEL}` }}>LOST IN FOG</div>
      )}
      <Pop t={t} a={T.fog + 0.3} o0={T.so - 0.1} o1={T.so + 0.2} style={{ left: botPt[0] - 150, top: botPt[1] - 110 }}><div style={{ textAlign: "center", width: 300 }}><div style={{ ...FF, fontWeight: 700, fontSize: 120, lineHeight: 0.9 }}>?</div><Tag bg={INK} fg={YEL} size={34}>where is the bottom?</Tag></div></Pop>
      <Pop t={t} a={T.only + 0.1} o0={T.slope5 - 0.05} o1={T.slope5 + 0.2} style={{ left: 60, top: 1330 }}><Card style={{ padding: "12px 26px" }} bg="#fff"><div style={{ fontSize: 46, fontWeight: 700 }}>it can only feel the slope here</div><div style={{ fontSize: 32, fontWeight: 600 }}>not the whole hill, not the bottom</div></Card></Pop>
      <Pop t={t} a={T.gradient + 0.1} o0={T.so - 0.05} o1={T.so + 0.25} style={{ left: 60, top: 1330 }}><Card style={{ padding: "12px 26px" }} bg="#fff"><div style={{ fontSize: 56, fontWeight: 700, color: ORG }}>{"∇"}L = gradient</div><div style={{ fontSize: 32, fontWeight: 600 }}>points uphill, loss grows fastest</div></Card></Pop>
      <Pop t={t} a={T.so + 0.3} style={{ left: 60, top: 1330 }}><Card style={{ padding: "12px 26px" }} bg={YEL}><div style={{ fontSize: 56, fontWeight: 700 }}>{"−∇"}L = step downhill</div><div style={{ fontSize: 32, fontWeight: 600 }}>go the opposite way</div></Card></Pop>
      {t > T.s5 && (
        <div style={{ position: "absolute", left: 640, top: 240 }}>
          <Tag bg={roll > 0.05 ? INK : ORG} fg={roll > 0.05 ? YEL : "#fff"} size={54} rot={-3}>{`LOSS ${(roll > 0 ? curLoss : lossAt(START[0], START[1])).toFixed(1)}${roll > 0.98 ? " ✓" : ""}`}</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ================= S6: formula + graph ================= */
const GX0 = 110, GX1 = 990, GY0 = 1110, GY1 = 560; // GY0 is L=0, GY1 is L=16
const gxp = (w: number) => GX0 + ((w + 1) / 6) * (GX1 - GX0);
const gyp = (L: number) => GY0 - (L / 16) * (GY0 - GY1);
const Lf = (w: number) => (w - 3) * (w - 3);
const dL = (w: number) => 2 * (w - 3);
const curvePts = Array.from({ length: 121 }, (_, i) => -1 + (i * 6) / 120).map((w) => `${gxp(w).toFixed(1)},${gyp(Lf(w)).toFixed(1)}`);
const S6: React.FC<{ t: number }> = ({ t }) => {
  const draw = eo(prog(t, T.squared + 0.05, T.squared + 1.2));
  const hop = (a: number, from: number, to: number) => { const q = clamp((t - a) / 0.55); return { w: lerp(from, to, eio(q)), up: Math.sin(q * Math.PI) * 120, q }; };
  const h1 = hop(T.zero3 - 0.05, 0, 0.6), h2 = hop(T.one2 - 0.1, 0.6, 1.08);
  const wBall = t < T.zero3 - 0.05 ? 0 : t < T.one2 - 0.1 ? h1.w : h2.w;
  const up = t < T.one2 - 0.1 ? h1.up : h2.up;
  const ballOn = t > T.zero1 - 0.05;
  const bxp = gxp(wBall), byp = gyp(Lf(wBall)) - up - 46;
  const slopeShow = t > T.slope;
  const m = dL(wBall);
  const tw = 1.0;
  const tx0 = wBall - tw, tx1 = wBall + tw;
  const ty0 = Lf(wBall) + m * (-tw), ty1 = Lf(wBall) + m * tw;
  const trail = [0, 0.6].filter((w) => (w === 0 ? t > T.zero3 : t > T.one2));
  const blocks: { a: number; txt: string; sub: string; op?: boolean; w: number; bg?: string }[] = [
    { a: T.newW, txt: "wn", sub: "new weight", w: 190, bg: YEL },
    { a: T.eq, txt: "=", sub: "", op: true, w: 70 },
    { a: T.old, txt: "wo", sub: "old weight", w: 190 },
    { a: T.minus1, txt: "−", sub: "", op: true, w: 70 },
    { a: T.lr1, txt: "η", sub: "learning rate", w: 110, bg: ORG },
    { a: T.times, txt: "×", sub: "", op: true, w: 70 },
    { a: T.grad6, txt: "∇L", sub: "gradient", w: 140, bg: INK },
  ];
  const total = blocks.reduce((s, b) => s + b.w, 0) + (blocks.length - 1) * 12;
  let cx = (W - total) / 2;
  return (
    <Scene t={t} a={E.s3} b={E.s6} fadeIn={0.25} fadeOut={0.2}>
      {/* formula row */}
      {blocks.map((b, i) => {
        const left = cx; cx += b.w + 12;
        return (
          <Pop key={i} t={t} a={b.a} style={{ left, top: 150 }} from={0.6}>
            {b.op ? <div style={{ width: b.w, textAlign: "center", ...FF, fontWeight: 700, fontSize: 90, lineHeight: "110px" }}>{b.txt}</div>
              : <><div style={{ width: b.w, height: 110, textAlign: "center", background: b.bg || "#fff", color: b.bg === INK ? YEL : INK, border: `6px solid ${INK}`, borderRadius: 22, boxShadow: SHx, fontWeight: 700, fontSize: 60, lineHeight: "98px", whiteSpace: "nowrap", ...FF }}>{b.txt === "wn" ? <>w<span style={{ fontSize: 34, fontWeight: 600 }}> new</span></> : b.txt === "wo" ? <>w<span style={{ fontSize: 34, fontWeight: 600 }}> old</span></> : b.txt}</div>
                <div style={{ width: b.w + 30, marginLeft: -15, textAlign: "center", ...FF, fontWeight: 600, fontSize: 28, marginTop: 14 }}>{b.sub}</div></>}
          </Pop>
        );
      })}
      {/* loss definition */}
      <Pop t={t} a={T.say} style={{ left: 0, top: 380, width: W }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Card style={{ padding: "10px 34px" }}><div style={{ fontSize: 62, fontWeight: 700 }}>loss = (w {"−"} 3)²</div></Card></div>
      </Pop>
      {/* graph */}
      {t > T.squared - 0.2 && (
        <Svg>
          <g opacity={clamp(prog(t, T.squared - 0.2, T.squared + 0.2))}>
            <rect x={GX0 - 40} y={GY1 - 50} width={GX1 - GX0 + 80} height={GY0 - GY1 + 110} rx={26} fill={C.card} stroke={INK} strokeWidth={6} />
            {[0, 4, 8, 12, 16].map((L) => <line key={L} x1={GX0} x2={GX1} y1={gyp(L)} y2={gyp(L)} stroke={INK} strokeWidth={2} opacity={0.12} />)}
            {[-1, 0, 1, 2, 3, 4, 5].map((w) => (<g key={w}><line x1={gxp(w)} x2={gxp(w)} y1={GY1} y2={GY0} stroke={INK} strokeWidth={2} opacity={0.12} /><text x={gxp(w)} y={GY0 + 46} textAnchor="middle" fontSize={32} fontWeight={600} fill={INK} style={FF}>{w < 0 ? "−1" : w}</text></g>))}
            <line x1={GX0} x2={GX1} y1={GY0} y2={GY0} stroke={INK} strokeWidth={6} strokeLinecap="round" />
            <line x1={gxp(-1)} x2={gxp(-1)} y1={GY0} y2={GY1 - 10} stroke={INK} strokeWidth={6} strokeLinecap="round" />
            <text x={GX0 + 14} y={GY0 - 16} fontSize={34} fontWeight={700} fill={INK} style={FF}>weight w {"\u2192"}</text>
            <text x={GX0 + 14} y={GY1 + 8} fontSize={34} fontWeight={700} fill={INK} style={FF}>loss</text>
          </g>
          <polyline points={curvePts.join(" ")} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />
          <polyline points={curvePts.join(" ")} fill="none" stroke={YEL} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${draw} 1`} />
          {/* best weight */}
          {t > T.best && (<g opacity={eo(prog(t, T.best, T.best + 0.3))}>
            <line x1={gxp(3)} x2={gxp(3)} y1={GY0} y2={GY1 + 20} stroke={ORG} strokeWidth={6} strokeDasharray="14 12" />
            <polygon points={starPts(gxp(3), GY0 - 6, 38, 17)} fill={ORG} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <Sparks x={gxp(3)} y={GY0 - 6} age={t - (T.three2 + 0.05)} n={10} len={90} color={YEL} />
          </g>)}
          {/* trail dots */}
          {trail.map((w, i) => <circle key={i} cx={gxp(w)} cy={gyp(Lf(w))} r={13} fill={INK} stroke="#fff" strokeWidth={4} />)}
          {/* tangent */}
          {slopeShow && ballOn && <line x1={gxp(tx0)} y1={gyp(ty0)} x2={gxp(tx1)} y2={gyp(ty1)} stroke={ORG} strokeWidth={10} strokeLinecap="round" opacity={eo(prog(t, T.slope, T.slope + 0.3)) * (t > T.one2 + 0.9 ? 0.4 : 1)} />}
          {ballOn && <BallG x={bxp} y={byp} r={40} spin={wBall * 300} />}
          <Sparks x={gxp(0.6)} y={gyp(Lf(0.6)) - 40} age={t - (T.zero3 + 0.35)} n={10} len={100} color={YEL} />
          <Sparks x={gxp(1.08)} y={gyp(Lf(1.08)) - 40} age={t - (T.one2 + 0.38)} n={10} len={100} color={YEL} />
        </Svg>
      )}
      <Pop t={t} a={T.zero1} style={{ left: gxp(0) - 20, top: gyp(9) - 190 }}><Tag bg={INK} fg={YEL} size={40}>w = 0</Tag></Pop>
      <Pop t={t} a={T.six} style={{ left: gxp(1.2), top: gyp(12.2) }}><Tag size={52} rot={-4}>slope = {"−"}6</Tag></Pop>
      <Pop t={t} a={T.best} style={{ left: gxp(3) - 10, top: gyp(2) - 30 }}><Tag bg={YEL} fg={INK} size={38}>best: w = 3</Tag></Pop>
      <Pop t={t} a={T.zero2} style={{ left: 640, top: 620 }}><Tag bg={ORG} fg="#fff" size={52} rot={3}>{"η"} = 0.1</Tag></Pop>
      {/* calc lines */}
      <Pop t={t} a={T.moves} style={{ left: 0, top: 1210, width: W }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Card style={{ padding: "10px 30px" }} bg="#fff"><span style={{ fontSize: 54, fontWeight: 700 }}>0 {"−"} 0.1 {"×"} ({"−"}6) = <span style={{ color: ORG }}>0.6</span></span></Card></div>
      </Pop>
      <Pop t={t} a={T.then} style={{ left: 0, top: 1350, width: W }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Card style={{ padding: "10px 30px" }} bg={YEL}><span style={{ fontSize: 54, fontWeight: 700 }}>0.6 {"−"} 0.1 {"×"} ({"−"}4.8) = 1.08</span></Card></div>
      </Pop>
      <Pop t={t} a={T.then + 0.4} style={{ left: 0, top: 1490, width: W }}>
        <div style={{ textAlign: "center", ...FF, fontWeight: 700, fontSize: 40 }}>loss: 9 {"→"} 5.76 {"→"} 3.69</div>
      </Pop>
    </Scene>
  );
};
const SHx = `8px 8px 0 ${INK}`;
function starPts(cx: number, cy: number, R: number, r: number) {
  return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }).join(" ");
}

/* ================= S7: learning rate split screen ================= */
const P7 = (top: number) => ({ x0: 110, x1: 990, y0: top + 420, y1: top + 70 });
const S7: React.FC<{ t: number }> = ({ t }) => {
  const mk = (top: number) => {
    const g = P7(top);
    return { gx: (w: number) => g.x0 + ((w + 1) / 8) * (g.x1 - g.x0), gy: (L: number) => g.y0 - (L / 17) * (g.y0 - g.y1), g };
  };
  const A = mk(250), B = mk(870);
  const cur = (m: ReturnType<typeof mk>) => Array.from({ length: 81 }, (_, i) => -1 + (i * 8) / 80).map((w) => `${m.gx(w).toFixed(1)},${m.gy(Lf(w)).toFixed(1)}`).join(" ");
  // panel A: lr .02, one step per 0.28 s
  const tA = Math.max(0, t - (T.small + 0.3)); const nA = tA / 0.28;
  const wsA = [0]; for (let i = 0; i < 12; i++) wsA.push(wsA[i] - 0.02 * dL(wsA[i]));
  const iA = Math.min(11, Math.floor(nA)), fA = clamp(nA - iA);
  const wA = lerp(wsA[iA], wsA[iA + 1], eo(fA));
  // panel B: lr 1, bounce every .6 s
  const tB = Math.max(0, t - (T.big + 0.3)); const nB = tB / 0.6;
  const wsB = [0]; for (let i = 0; i < 6; i++) wsB.push(wsB[i] - 1 * dL(wsB[i]));
  const iB = Math.min(5, Math.floor(nB)), fB = clamp(nB - iB);
  const wB = lerp(wsB[iB], wsB[iB + 1], eio(fB));
  const upB = Math.sin(fB * Math.PI) * 150;
  const panel = (m: ReturnType<typeof mk>, top: number, label: string, bg: string, fg: string, wBall: number, lift: number, shown: number, extra: React.ReactNode) => (
    <g opacity={shown}>
      <rect x={m.g.x0 - 40} y={top + 30} width={m.g.x1 - m.g.x0 + 80} height={m.g.y0 - top + 56} rx={26} fill={C.card} stroke={INK} strokeWidth={6} />
      <line x1={m.g.x0} x2={m.g.x1} y1={m.g.y0} y2={m.g.y0} stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <line x1={m.gx(3)} x2={m.gx(3)} y1={m.g.y0} y2={m.g.y1} stroke={ORG} strokeWidth={5} strokeDasharray="12 10" />
      <polyline points={cur(m)} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={cur(m)} fill="none" stroke={YEL} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={starPts(m.gx(3), m.g.y0 - 4, 30, 14)} fill={ORG} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {extra}
      <BallG x={m.gx(wBall)} y={m.gy(Lf(wBall)) - lift - 40} r={34} spin={wBall * 300} />
      <g transform={`translate(${m.g.x0 - 20},${top + 56})`}><rect x={0} y={0} width={0} height={0} fill={bg} /></g>
      <text x={0} y={0} fill={fg} fontSize={0}>{label}</text>
    </g>
  );
  const aShow = clamp(prog(t, T.small - 0.1, T.small + 0.3)), bShow = clamp(prog(t, T.big - 0.1, T.big + 0.3));
  const stepsA = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => i <= iA + (fA > 0.5 ? 1 : 0)).map((i) => wsA[i]);
  const stepsB = wsB.slice(0, iB + (fB > 0.5 ? 2 : 1));
  return (
    <Scene t={t} a={E.s6} b={E.s7} fadeIn={0.25} fadeOut={0.2}>
      <Pop t={t} a={T.sets} style={{ left: 0, top: 130, width: W }}>
        <div style={{ textAlign: "center", ...FF, fontWeight: 700, fontSize: 52 }}>step = <span style={{ color: ORG }}>{"η"}</span> {"×"} slope</div>
      </Pop>
      <Svg>
        {panel(A, 250, "", YEL, INK, wA, Math.sin(fA * Math.PI) * 24, aShow, <>{stepsA.map((w, i) => <circle key={i} cx={A.gx(w)} cy={A.gy(Lf(w))} r={8} fill={INK} />)}</>)}
        {panel(B, 870, "", ORG, "#fff", wB, upB, bShow, <>{stepsB.map((w, i) => <circle key={i} cx={B.gx(w)} cy={B.gy(Lf(w))} r={10} fill={INK} />)}</>)}
        <Sparks x={B.gx(wsB[Math.min(6, iB + 1)])} y={B.gy(Lf(wsB[Math.min(6, iB + 1)])) - 40} age={fB > 0.9 ? 0.05 : -1} n={8} len={80} />
      </Svg>
      <Pop t={t} a={T.small} style={{ left: 70, top: 262 }}><Tag bg={YEL} fg={INK} size={44}>TOO SMALL {"η"} = 0.02</Tag></Pop>
      <Pop t={t} a={T.slow + 0.1} style={{ left: 640, top: 340 }}><Tag bg={INK} fg={YEL} size={40} rot={3}>slow {"…"} w = {wA.toFixed(2)}</Tag></Pop>
      <Pop t={t} a={T.big} style={{ left: 70, top: 882 }}><Tag bg={ORG} fg="#fff" size={44}>TOO BIG {"η"} = 1</Tag></Pop>
      <Pop t={t} a={T.jumps} style={{ left: 450, top: 1000 }}><Tag bg={INK} fg={YEL} size={40} rot={-3}>jumps over the lowest point</Tag></Pop>
      <Pop t={t} a={T.small + 1.8} style={{ left: 0, top: 1405, width: W }}><div style={{ textAlign: "center", ...FF, fontWeight: 600, fontSize: 36, opacity: 0.8 }}>after 8 small steps: w = {wsA[8].toFixed(2)}, best is 3</div></Pop>
      <Pop t={t} a={T.big + 1.6} style={{ left: 0, top: 1465, width: W }}><div style={{ textAlign: "center", ...FF, fontWeight: 600, fontSize: 36, opacity: 0.8 }}>it keeps bouncing: 0 {"→"} 6 {"→"} 0 {"→"} 6</div></Pop>
    </Scene>
  );
};

/* ================= S8: scale, backprop, batches, Adam ================= */
const S8: React.FC<{ t: number }> = ({ t }) => {
  const dots = Array.from({ length: 480 }, (_, i) => ({ c: i % 40, r: Math.floor(i / 40) }));
  const grow = eo(prog(t, T.bill - 0.05, T.bill + 1.3));
  const nShow = Math.floor(1 + grow * 479);
  const layers = [[0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1]];
  const nx = (l: number) => 190 + l * 230, ny = (l: number, i: number, n: number) => 840 + (i - (n - 1) / 2) * 62;
  const bp = t - T.back;
  const bAll = Array.from({ length: 24 }, (_, i) => i);
  const batchA = prog(t, T.batches - 0.4, T.batches + 0.5);
  const sel = new Set([3, 9, 12, 18, 21, 26, 30, 34]);
  const stepsLen = [180, 90, 250, 140, 60];
  const adamA = prog(t, T.adam, T.adam + 1.4);
  return (
    <Scene t={t} a={E.s7} b={E.s8} fadeIn={0.25} fadeOut={0.2}>
      {/* A: dots */}
      <Svg>
        {t > T.large && dots.slice(0, nShow).map((d, i) => (
          <circle key={i} cx={96 + d.c * 22.4} cy={290 + d.r * 22.4} r={7} fill={i % 7 === 0 ? ORG : i % 3 === 0 ? YEL : INK} opacity={0.9} />
        ))}
      </Svg>
      <Pop t={t} a={T.large} style={{ left: 60, top: 110 }}><Tag bg={INK} fg={YEL} size={40}>LARGE MODEL</Tag></Pop>
      <Pop t={t} a={T.bill + 0.3} style={{ left: 560, top: 110 }}><div style={{ ...FF, fontWeight: 700, fontSize: 96, color: ORG, textShadow: `5px 5px 0 ${INK}` }}>BILLIONS</div></Pop>
      <Pop t={t} a={T.bill + 0.6} style={{ left: 760, top: 225 }}><div style={{ ...FF, fontWeight: 700, fontSize: 40 }}>of weights</div></Pop>
      {/* B: backprop */}
      <Svg>
        {t > T.back - 0.1 && (
          <g opacity={eo(prog(t, T.back - 0.1, T.back + 0.3))}>
            {layers.slice(0, -1).map((L, li) => L.map((_, i) => layers[li + 1].map((__, j) => (
              <line key={`${li}${i}${j}`} x1={nx(li)} y1={ny(li, i, L.length)} x2={nx(li + 1)} y2={ny(li + 1, j, layers[li + 1].length)} stroke={INK} strokeWidth={3} opacity={0.4} />
            ))))}
            {layers.map((L, li) => L.map((_, i) => <circle key={`${li}-${i}`} cx={nx(li)} cy={ny(li, i, L.length)} r={24} fill="#fff" stroke={INK} strokeWidth={6} />))}
            {/* backwards pulses */}
            {bp > 0.2 && [0, 1, 2].map((k) => {
              const p = ((bp * 0.8 + k * 0.33) % 1);
              const li = 2 - Math.min(2, Math.floor(p * 3)), fr = (p * 3) % 1;
              const a = layers[li + 1].length, b = layers[li].length;
              const x = lerp(nx(li + 1), nx(li), fr), y = lerp(ny(li + 1, k % a, a), ny(li, (k + 1) % b, b), fr);
              return <circle key={k} cx={x} cy={y} r={14} fill={ORG} stroke={INK} strokeWidth={4} />;
            })}
          </g>
        )}
      </Svg>
      <Pop t={t} a={T.back} style={{ left: 60, top: 640 }}><Tag size={42}>BACKPROPAGATION</Tag></Pop>
      <Pop t={t} a={T.grads} style={{ left: 640, top: 640 }}><Tag bg={YEL} fg={INK} size={42}>finds each {"∇"}L</Tag></Pop>
      {/* C: batches */}
      <Pop t={t} a={T.train} style={{ left: 60, top: 1000 }}><Tag bg={INK} fg={YEL} size={40}>SMALL BATCH</Tag></Pop>
      <Svg>
        {t > T.train - 0.1 && bAll.map((i) => {
          const c = i % 8, r = Math.floor(i / 8), isSel = [1, 4, 6, 9, 11, 14, 17, 22].includes(i);
          const x = 90 + c * 62, y = 1080 + r * 62;
          const tx = 640 + (c % 4) * 70, ty = 1090 + Math.floor(c / 4) * 70;
          const k = isSel ? eio(batchA) : 0;
          return <rect key={i} x={isSel ? lerp(x, tx + (i % 4) * 0, k) : x} y={isSel ? lerp(y, ty + Math.floor((i % 8) / 4) * 0, k) : y} width={50} height={50} rx={10} fill={isSel ? YEL : C.soft} stroke={INK} strokeWidth={4} opacity={eo(prog(t, T.train - 0.1, T.train + 0.3))} />;
        })}
        <rect x={600} y={1070} width={340} height={170} rx={22} fill="none" stroke={INK} strokeWidth={6} strokeDasharray="14 10" opacity={batchA} />
        {sel.size > 0 && null}
      </Svg>
      <Pop t={t} a={T.speed} style={{ left: 640, top: 1255 }}><Tag bg={ORG} fg="#fff" size={40}>faster</Tag></Pop>
      {/* D: Adam */}
      <Pop t={t} a={T.adam} style={{ left: 60, top: 1375 }}><Tag bg={YEL} fg={INK} size={42}>ADAM</Tag></Pop>
      <Svg>
        {t > T.adam - 0.1 && stepsLen.map((L, i) => {
          const y = 1405 + i * 38, x0 = 330;
          return <g key={i} opacity={clamp(adamA * 3)}>
            <rect x={x0} y={y} width={L * eo(adamA) + 8} height={22} rx={11} fill={i % 2 ? ORG : YEL} stroke={INK} strokeWidth={4} />
            <text x={x0 - 14} y={y + 20} textAnchor="end" fontSize={28} fontWeight={600} fill={INK} style={FF}>{`w${i + 1}`}</text>
          </g>;
        })}
      </Svg>
      <Pop t={t} a={T.each} style={{ left: 640, top: 1470 }}><div style={{ ...FF, fontWeight: 700, fontSize: 34 }}>own step size{"\n"}for each weight</div></Pop>
    </Scene>
  );
};

/* ================= S9: bumpy landscape ================= */
const START9: [number, number] = [0.7, -0.5];
const PATH9 = gdPath(F_BUMPY, START9[0], START9[1], 0.12, 24);
const GLOBAL9: [number, number] = [-0.38, 0.16];
const S9: React.FC<{ t: number }> = ({ t }) => {
  const a = E.s8, b = E.s9;
  if (t < a - 0.05 || t > b + 0.05) return null;
  const q = (t - a);
  const cam: Cam = { cx: 540, cy: lerp(820, 900, eo(prog(t, a, a + 4))), S: lerp(430, 520, eo(prog(t, a, a + 4))), rot: 0.6 + q * 0.2, k: lerp(0.95, 0.62, eio(prog(t, a, a + 3.5))), zs: 260, grow: eo(prog(t, a, a + 0.9)), z0: 0.4, fmax: 1.3 };
  const roll = prog(t, T.smooth + 0.3, T.well - 0.6);
  const n = PATH9.length - 1, xx = clamp(roll) * n, i = Math.min(n - 1, Math.floor(xx)), fr = xx - i;
  const p: [number, number] = [lerp(PATH9[i][0], PATH9[i + 1][0], fr), lerp(PATH9[i][1], PATH9[i + 1][1], fr)];
  const R = 44;
  const sp = proj(cam, F_BUMPY, p[0], p[1]);
  const gp = proj(cam, F_BUMPY, GLOBAL9[0], GLOBAL9[1]);
  const trail = PATH9.slice(0, Math.floor(xx) + 1).map(([x, y]) => proj(cam, F_BUMPY, x, y));
  const end = PATH9[PATH9.length - 1];
  const ep = proj(cam, F_BUMPY, end[0], end[1]);
  return (
    <AbsoluteFill style={{ opacity: clamp((t - (a - 0.05)) / 0.3) * clamp((b + 0.05 - t) / 0.3) }}>
      <Surface cam={cam} f={F_BUMPY} R={22} Sg={48} />
      <Svg>
        {roll > 0 && <polyline points={trail.map((z) => `${z[0]},${z[1] - 8}`).join(" ")} fill="none" stroke={ORG} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />}
        {t > T.guar && <g opacity={eo(prog(t, T.guar, T.guar + 0.3))}>
          <circle cx={gp[0]} cy={gp[1] - 14} r={34} fill="none" stroke={INK} strokeWidth={7} strokeDasharray="10 8" />
          <text x={gp[0]} y={gp[1] + 2} textAnchor="middle" fontSize={50} fontWeight={700} fill={INK} style={FF}>?</text>
        </g>}
        <BallG x={sp[0]} y={sp[1] - R * 0.9} r={R} spin={roll * 900} />
        <Ring x={ep[0]} y={ep[1] - 30} age={t - (T.well + 0.1)} color={YEL} max={200} />
      </Svg>
      <Pop t={t} a={T.smooth - 0.1} style={{ left: 0, top: 170, width: W }}><div style={{ textAlign: "center", ...FF, fontWeight: 700, fontSize: 84, textShadow: `7px 7px 0 ${YEL}` }}>NOT A SMOOTH BOWL</div></Pop>
      <Pop t={t} a={T.guar} style={{ left: 60, top: 1380 }}><Card style={{ padding: "12px 26px" }}><div style={{ fontSize: 44, fontWeight: 700 }}>best point: <span style={{ color: ORG }}>not guaranteed</span></div></Card></Pop>
      <Pop t={t} a={T.well} style={{ left: 60, top: 1500 }}><Card style={{ padding: "10px 26px" }} bg={YEL}><div style={{ fontSize: 44, fontWeight: 700 }}>in practice: works very well {"✓"}</div></Card></Pop>
    </AbsoluteFill>
  );
};

/* ================= S10: recap ================= */
const S10: React.FC<{ t: number }> = ({ t }) => {
  const items = [{ a: T.meas, n: "1", w: "MEASURE", s: "the error", bg: ORG, fg: "#fff" }, { a: T.calc10, n: "2", w: "CALCULATE", s: "the direction", bg: YEL, fg: INK }, { a: T.upd, n: "3", w: "UPDATE", s: "the weights", bg: "#fff", fg: INK }, { a: T.rep, n: "4", w: "REPEAT", s: "again and again", bg: INK, fg: YEL }];
  const loop = eo(prog(t, T.rep, T.rep + 1.0));
  const done = prog(t, T.learn, T.learn + 0.5);
  const wipe = prog(t, END - 1.0, END - 0.1);
  return (
    <Scene t={t} a={E.s9} b={END + 1} fadeIn={0.25} fadeOut={0.01}>
      {items.map((it, i) => (
        <Pop key={i} t={t} a={it.a} style={{ left: 90 + (i % 2) * 20, top: 190 + i * 250 }} from={0.5}>
          <Card style={{ width: 800, height: 200, display: "flex", alignItems: "center", gap: 30, padding: "0 30px" }} bg={it.bg}>
            <div style={{ width: 100, height: 100, borderRadius: 50, background: INK, color: YEL, fontWeight: 700, fontSize: 64, textAlign: "center", lineHeight: "100px", ...FF }}>{it.n}</div>
            <div><div style={{ fontWeight: 700, fontSize: 78, color: it.fg, lineHeight: 1 }}>{it.w}</div><div style={{ fontWeight: 600, fontSize: 44, color: it.fg, opacity: 0.85 }}>{it.s}</div></div>
          </Card>
        </Pop>
      ))}
      <Svg>
        {loop > 0 && <path d="M 940 300 C 1060 400 1060 1000 940 1100" fill="none" stroke={ORG} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${loop * 1000} 2000`} />}
        {loop > 0.95 && <polygon points="940,1100 996,1040 1016,1112" fill={ORG} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
      </Svg>
      <Pop t={t} a={T.thats} style={{ left: 0, top: 1250, width: W }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Card style={{ padding: "12px 34px" }} bg={YEL}><span style={{ fontSize: 70, fontWeight: 700 }}>w {"←"} w {"−"} {"η"} {"·"} {"∇"}L</span></Card></div>
      </Pop>
      <div style={{ position: "absolute", left: 0, top: 1420, width: W, textAlign: "center", ...FF, fontWeight: 700, fontSize: 46, letterSpacing: 6, opacity: done }}>SAUD AHMAD</div>
      <AbsoluteFill style={{ background: "#fff", clipPath: `circle(${wipe * 1500}px at 50% 50%)`, opacity: wipe > 0 ? 1 : 0 }} />
    </Scene>
  );
};

/* ================= captions, background, sound ================= */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAPS.find((x, i) => t >= (i === 0 ? 0.5 : x.t0) - 0.05 && t < x.t1 + 0.05);
  if (!c) return null;
  const s = Math.max(c.t0, 0.5);
  const a = eo(prog(t, s, s + 0.15));
  return (
    <div style={{ position: "absolute", left: 60, width: W - 120, top: 1690, textAlign: "center", ...FF, fontWeight: 700, fontSize: 58, color: INK, opacity: a, lineHeight: 1.15 }}>
      <span style={{ background: "rgba(255,255,255,0.96)", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", padding: "4px 18px", borderRadius: 18 }}>{c.text}</span>
    </div>
  );
};
const Background: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ backgroundImage: `radial-gradient(${INK} 2.6px, transparent 2.7px)`, backgroundSize: "60px 60px", backgroundPosition: `${t * 6}px ${t * 10}px`, opacity: 0.07 }} />
    {[{ x: 120, y: 420, r: 280, c: "rgba(255,196,0,0.16)", s: 0.25 }, { x: 980, y: 1050, r: 340, c: "rgba(255,90,54,0.08)", s: 0.18 }, { x: 160, y: 1480, r: 250, c: "rgba(255,196,0,0.14)", s: 0.3 }].map((b, i) => (
      <div key={i} style={{ position: "absolute", left: b.x - b.r + Math.sin(t * b.s * 2 + i) * 50, top: b.y - b.r + Math.cos(t * b.s * 2 + i * 2) * 60 - t * 4, width: b.r * 2, height: b.r * 2, borderRadius: "50%", background: b.c }} />
    ))}
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: 10, background: "rgba(0,0,0,0.08)" }}><div style={{ width: `${clamp(t / END) * 100}%`, height: "100%", background: ORG }} /></div>
  </AbsoluteFill>
);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const Sound: React.FC = () => {
  const sorted = [...CUES].sort((a, b) => a.at - b.at);
  const MUSIC_LEN = 80;
  const lvl = (f: number) => {
    const t = f / FPS;
    return 0.09 * interpolate(t, [0, 1.2, END - 1.5, END - 0.05], [0.3, 1, 1, 0], cl) * (t > VOICE_END ? 1.4 : 0.6);
  };
  return (
    <>
      <Audio src={staticFile("dt_gd/voice.mp3")} volume={1} />
      <Sequence from={0} durationInFrames={sf(MUSIC_LEN)} layout="none"><Audio src={staticFile("dt_gd/music.mp3")} volume={(f) => lvl(f) * interpolate(f / FPS, [MUSIC_LEN - 3, MUSIC_LEN], [1, 0], cl)} /></Sequence>
      {sorted.map((c, i) => (
        <Sequence key={i} from={Math.max(0, sf(c.at - 0.04))} durationInFrames={sf(1.1)} layout="none">
          <Audio src={staticFile(`dt_gd/sfx/${c.file}.wav`)} volume={(f) => c.vol * interpolate(f / FPS, [0.7, 1.1], [1, 0], cl)} />
        </Sequence>
      ))}
    </>
  );
};

/* ================= root ================= */
export const DtGdVideo: React.FC = () => {
  loadFonts();
  const t = useT();
  const sh = SHAKES.reduce((a, s) => { const d = t - s; return d >= 0 && d < 0.5 ? a + Math.exp(-d * 9) * Math.sin(d * 70) : a; }, 0);
  return (
    <AbsoluteFill style={{ background: C.white, overflow: "hidden", fontFamily: FONT }}>
      <Background t={t} />
      <AbsoluteFill style={{ transform: `translate(${sh * 7}px, ${sh * -5}px)` }}>
        <S1 t={t} /><S2 t={t} /><Hill t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} /><S10 t={t} />
      </AbsoluteFill>
      <Captions t={t} />
      <AbsoluteFill style={{ background: C.white, opacity: prog(t, END - 0.5, END) }} />
      <Sound />
    </AbsoluteFill>
  );
};
void LE; void eb; void H; void Pop;
