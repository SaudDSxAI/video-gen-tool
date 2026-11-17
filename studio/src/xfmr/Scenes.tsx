import React from "react";
import { BG2, COPPER, DIM, FPS, GLOW, INK, NORTH, SOUTH, TOTAL, appear, clamp, eo, lerp, prog, w, ws } from "./common";
import { Big, FILL, Lamp, Mono, Pic, Pt, Scene, route } from "./Parts";
import { Bar, G, TX, Wave } from "./Tx";
import { JM, SG } from "./fonts";

const TAU = Math.PI * 2;
const END = TOTAL / FPS;
const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => <svg width={1080} height={1920} style={{ ...FILL, opacity: o }}>{children}</svg>;

type Seg = { a: number; b: number; to: number };
export const track = (t: number, init: number, segs: Seg[]) => {
  let v = init;
  for (const s of segs) {
    if (t >= s.b) { v = s.to; continue; }
    if (t > s.a) return lerp(v, s.to, eo(prog(t, s.a, s.b)));
    return v;
  }
  return v;
};
const phase = (t: number, t0: number) => TAU * 0.7 * (t - t0);
const pulse = (t: number, a: number, d: number) => Math.sin(clamp((t - a) / d) * Math.PI);


/* ---- scene windows ---- */
export const T = {
  s1: [0, ws("b1", "But") - 0.3],
  s2a: [ws("b1", "But") - 0.3, ws("b2", "When") - 0.3],
  s2b: [ws("b2", "When") - 0.3, ws("b5", "At") - 0.3],
  s2c: [ws("b5", "At") - 0.3, ws("b6", "For") - 0.3],
  s2d: [ws("b6", "For") - 0.3, ws("b7", "When") - 0.3],
  s2e: [ws("b7", "When") - 0.3, ws("c1", "Now") - 0.3],
  s3: [ws("c1", "Now") - 0.3, ws("d1", "Instead") - 0.3],
  s4: [ws("d1", "Instead") - 0.3, ws("e1", "And") - 0.3],
  s5: [ws("e1", "And") - 0.3, ws("f1", "But") - 0.3],
  s6a: [ws("f1", "But") - 0.3, ws("f3", "Real") - 0.3],
  s6b: [ws("f3", "Real") - 0.3, ws("g1", "There's") - 0.3],
  s7: [ws("g1", "There's") - 0.3, ws("h1", "From") - 0.3],
  s8: [ws("h1", "From") - 0.3, ws("i1", "Two") - 0.3],
  s9: [ws("i1", "Two") - 0.3, END],
} as const;

const YB = 1500, BH = 220;                   // bars: bottom y and height
const bars2 = (vin: number, vout: number, o = 1) => (
  <Svg>
    <Bar x={G.cl} yb={YB} h={BH} v={vin} col={COPPER} label="in" o={o} />
    <Bar x={G.cr} yb={YB} h={BH} v={vout} col={GLOW} label="out" o={o} />
  </Svg>
);


const GearNo: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => (
  <g transform={`translate(${cx} ${cy})`}>
    {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={-14} y={-96} width={28} height={36} rx={5} fill={DIM} transform={`rotate(${i * 45})`} />)}
    <circle r={72} fill={BG2} stroke={DIM} strokeWidth={10} />
    <circle r={26} fill="none" stroke={DIM} strokeWidth={10} />
    <line x1={-92} y1={-92} x2={92} y2={92} stroke={NORTH} strokeWidth={16} strokeLinecap="round" />
  </g>
);

const Pylon: React.FC<{ x: number }> = ({ x }) => (
  <g fill="none" stroke={DIM} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round">
    <path d={`M ${x - 36} 1180 L ${x} 860 L ${x + 36} 1180`} />
    <path d={`M ${x - 24} 1030 H ${x + 24} M ${x - 30} 1100 H ${x + 30}`} strokeWidth={5} />
    <path d={`M ${x - 70} 880 H ${x + 70}`} />
  </g>
);
const Station: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={50} y={980} width={160} height={200} fill={BG2} stroke={INK} strokeWidth={6} />
    <rect x={80} y={870} width={36} height={110} fill={BG2} stroke={INK} strokeWidth={6} />
    <rect x={142} y={910} width={36} height={70} fill={BG2} stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((i) => { const p = ((t * 0.5 + i / 3) % 1); return <circle key={i} cx={98 + p * 40} cy={850 - p * 110} r={14 + p * 22} fill={INK} opacity={0.4 * (1 - p)} />; })}
    <rect x={76} y={1030} width={34} height={44} fill={GLOW} opacity={0.8} /><rect x={140} y={1030} width={34} height={44} fill={GLOW} opacity={0.8} />
  </g>
);
const House: React.FC<{ lit: number }> = ({ lit }) => (
  <g>
    <rect x={910} y={1060} width={130} height={120} fill={BG2} stroke={INK} strokeWidth={6} />
    <path d="M 890 1062 L 975 980 L 1060 1062 Z" fill={BG2} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <rect x={945} y={1100} width={60} height={60} fill={GLOW} opacity={0.15 + 0.85 * lit} />
    {lit > 0.05 && <circle cx={975} cy={1130} r={80} fill={GLOW} opacity={0.2 * lit} />}
  </g>
);
const TXicon: React.FC<{ cx: number; cy: number }> = ({ cx, cy }) => (
  <g>
    <rect x={cx - 48} y={cy - 44} width={96} height={88} rx={10} fill="#3A434F" stroke={DIM} strokeWidth={6} />
    {[-26, -14, -2].map((d) => <line key={d} x1={cx + d - 6} y1={cy - 24} x2={cx + d - 6} y2={cy + 24} stroke={COPPER} strokeWidth={6} strokeLinecap="round" />)}
    {[10, 22, 34].map((d) => <line key={d} x1={cx + d - 4} y1={cy - 24} x2={cx + d - 4} y2={cy + 24} stroke={GLOW} strokeWidth={6} strokeLinecap="round" />)}
  </g>
);
const flowDots = (pts: Pt[], sp: number, off: number, o: number, col = INK) => {
  const rt = route(pts);
  return <g opacity={o}>{Array.from({ length: Math.floor(rt.total / sp) }).map((_, i) => { const p = rt.at(i * sp + off); return <g key={i}><circle cx={p[0]} cy={p[1]} r={18} fill={col} opacity={0.2} /><circle cx={p[0]} cy={p[1]} r={9} fill={col} /></g>; })}</g>;
};

const Lane: React.FC<{ t: number; y: number; at: number; sp: number; speed: number; heat: number; col: string }> = ({ t, y, at, sp, speed, heat, col }) => {
  if (t < at) return null;
  const o = appear(t, at);
  const L = 960, x0 = 60;
  return (
    <g opacity={o}>
      {heat > 0.02 && <rect x={x0 - 10} y={y - 36} width={L + 20} height={72} rx={36} fill={NORTH} opacity={0.35 * heat} />}
      <rect x={x0} y={y - 18} width={L} height={36} rx={18} fill={BG2} stroke={heat > 0.3 ? NORTH : col} strokeWidth={6} />
      {Array.from({ length: Math.floor(L / sp) }).map((_, i) => <circle key={i} cx={x0 + ((i * sp + t * speed) % L)} cy={y} r={10} fill={INK} />)}
      {/* heat waves */}
      {heat > 0.05 && Array.from({ length: 7 }).map((_, i) => {
        const x = x0 + 70 + i * 140, ph = (t * 0.8 + i * 0.37) % 1;
        return <path key={i} d={`M ${x} ${y - 40 - ph * 70} q 14 -22 0 -44 t 0 -44`} fill="none" stroke={NORTH} strokeWidth={8} strokeLinecap="round" opacity={heat * (1 - ph) * 0.9} />;
      })}
    </g>
  );
};

const Approx: React.FC<{ cx: number; cy: number; o: number }> = ({ cx, cy, o }) => (
  <g opacity={o} fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round">
    <path d={`M ${cx - 36} ${cy - 14} q 18 -22 36 0 t 36 0`} /><path d={`M ${cx - 36} ${cy + 18} q 18 -22 36 0 t 36 0`} />
  </g>
);

const Tag: React.FC<{ t: number; at: number; x: number; y: number; text: string }> = ({ t, at, x, y, text }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.3));
  return <div style={{ position: "absolute", left: x, top: y, padding: "6px 22px", background: "rgba(30,34,39,0.88)", borderRadius: 12, fontFamily: SG, fontWeight: 700, fontSize: 64, color: INK, opacity: p, whiteSpace: "pre" }}>{text}</div>;
};


/* =========================================================================================
   S1  a1: a transformer is an electrical device that increases or decreases voltage, no moving parts
   ========================================================================================= */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const at = w("a1", "transformer");
  const upAt = ws("a1", "increases"), dnAt = ws("a1", "decreases") - 0.05;
  const stage = t < upAt ? 0 : t < dnAt ? 1 : 2;
  const n1 = stage === 0 ? 6 : stage === 1 ? 4 : 10, n2 = stage === 0 ? 6 : stage === 1 ? 10 : 4;
  const vin = track(t, 0.5, [{ a: upAt, b: upAt + 0.4, to: 0.18 }, { a: dnAt, b: dnAt + 0.5, to: 0.9 }]);
  const vout = track(t, 0.5, [{ a: upAt, b: upAt + 0.5, to: 0.9 }, { a: dnAt, b: dnAt + 0.5, to: 0.18 }]);
  const amp1 = 0.6, amp2 = Math.min(1.5, amp1 * n1 / n2);
  const mv = w("a1", "moving");
  return (
    <Scene t={t} from={T.s1[0]} to={T.s1[1]}>
      <TX t={t} phi={phase(t, 0)} n1={n1} n2={n2} amp1={amp1} amp2={amp2} coreO={appear(t, at)} c1O={appear(t, at + 0.15)} c2O={appear(t, at + 0.3)} srcO={appear(t, at + 0.4)} lampO={appear(t, at + 0.4)} flow={appear(t, at + 0.8)} lamp={0.75 * appear(t, at + 0.6)} field={appear(t, at + 0.8) * 0.7} glowL={pulse(t, upAt, 1.2) + pulse(t, dnAt, 1.2)} glowR={pulse(t, upAt, 1.2) + pulse(t, dnAt, 1.2)} />
      {t >= upAt - 0.2 && bars2(vin, vout, appear(t, upAt - 0.2))}
      <Big t={t} at={at} y={170} text="TRANSFORMER" size={118} out={ws("a1", "increases") - 0.1} />
      <Big t={t} at={w("a1", "increases")} y={200} text="VOLTAGE UP" size={124} color={GLOW} out={ws("a1", "decreases") - 0.1} />
      <Big t={t} at={w("a1", "decreases")} y={200} text="VOLTAGE DOWN" size={124} color={COPPER} out={ws("a1", "without") - 0.05} />
      <Big t={t} at={mv} y={150} text={"NO MOVING\nPARTS"} size={118} />
      {t >= mv && <Svg o={appear(t, mv)}><GearNo cx={540} cy={545} /></Svg>}
    </Scene>
  );
};

/* =========================================================================================
   S2  why change voltage: long wires lose energy as heat; step-up, same power, step-down
   ========================================================================================= */
type JProps = { t: number; from: number; to: number; st: number; up?: number; dn?: number; lit?: number; children?: React.ReactNode };
const Journey: React.FC<JProps> = ({ t, from, to, st, up = 1e9, dn = 1e9, lit = 0, children }) => {
  const stepped = up < 1e8;
  const hv = appear(t, up);
  const plain: Pt[] = [[210, 1010], [430, 880], [730, 880], [910, 1010], [975, 1010], [975, 1060]];
  const wireA: Pt[] = [[210, 1010], [300, 1010], [300, 1040]];
  const wireBd: Pt[] = [[320, 1040], [320, 1010], [430, 880], [730, 880], [910, 1010], [975, 1010], [975, 1060]];
  const wireB: Pt[] = [[320, 1040], [320, 1010], [430, 880], [730, 880], [840, 1010], [840, 1040]];
  const wireC: Pt[] = [[880, 1040], [880, 1010], [975, 1010], [975, 1060]];
  const down = t >= dn;
  return (
    <Scene t={t} from={from} to={to}>
      <Svg>
        <g opacity={appear(t, st)}><Station t={t} /></g>
        <g opacity={appear(t, st + 0.2)}><Pylon x={430} /><Pylon x={580} /><Pylon x={730} /></g>
        <g opacity={appear(t, st + 0.4)}><House lit={lit} /></g>
        {!stepped && <g opacity={appear(t, st + 0.2)}><path d={route(plain).d} fill="none" stroke={COPPER} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />{flowDots(plain, 70, t * 120, 1)}</g>}
        {stepped && (
          <g>
            <g fill="none" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
              <path d={route(wireA).d} stroke={COPPER} />
              <path d={route(down ? wireB : wireBd).d} stroke={hv > 0.5 ? GLOW : COPPER} />
              {down && <path d={route(wireC).d} stroke={COPPER} />}
              {hv > 0.01 && <path d={route(down ? wireB : wireBd).d} stroke={GLOW} strokeWidth={22} opacity={0.18 * hv} />}
            </g>
            {flowDots(wireA, 40, t * 130, 1)}
            {flowDots(down ? wireB : wireBd, 130, t * 90, 1, GLOW)}
            {down ? flowDots(wireC, 40, t * 130, appear(t, dn)) : null}
            <g opacity={appear(t, up)}><TXicon cx={310} cy={1100} /></g>
            {down && <g opacity={appear(t, dn)}><TXicon cx={860} cy={1100} /></g>}
          </g>
        )}
      </Svg>
      {children}
    </Scene>
  );
};

export const S2a: React.FC<{ t: number }> = ({ t }) => (
  <Journey t={t} from={T.s2a[0]} to={T.s2a[1]} st={T.s2a[0] + 0.05}>
    <Big t={t} at={w("b1", "why")} y={170} text={"WHY CHANGE\nVOLTAGE?"} size={124} />
    <Mono t={t} at={T.s2a[0] + 0.5} x={140} y={1345} w={800} size={36} text="power station  to  your home" />
  </Journey>
);

export const S2b: React.FC<{ t: number }> = ({ t }) => {
  const heatA = w("b2", "heat"), hi = ws("b3", "higher") - 0.1;
  const heat = track(t, 0.25, [{ a: heatA, b: heatA + 0.6, to: 0.5 }, { a: hi + 0.5, b: hi + 1.1, to: 1 }]);
  const sp = track(t, 70, [{ a: hi + 0.5, b: hi + 1.1, to: 34 }]);
  const speed = track(t, 110, [{ a: hi + 0.5, b: hi + 1.1, to: 260 }]);
  return (
    <Scene t={t} from={T.s2b[0]} to={T.s2b[1]}>
      <Svg>
        <Lane t={t} y={800} at={w("b2", "long")} sp={sp} speed={speed} heat={heat} col={DIM} />
        <g opacity={appear(t, w("b4", "Transformers"))} transform="translate(540 1150) scale(2) translate(-540 -1150)"><TXicon cx={540} cy={1150} /></g>
      </Svg>
      <Mono t={t} at={w("b2", "long")} x={60} y={862} w={960} size={38} text="long wire" color={DIM} align="left" />
      <Big t={t} at={w("b2", "lost")} y={170} text={"ENERGY LOST\nAS HEAT"} size={116} color={NORTH} out={ws("b3", "The") - 0.2} />
      <Big t={t} at={w("b3", "higher")} y={170} text={"HIGHER CURRENT\nMORE LOSS"} size={90} color={NORTH} out={ws("b4", "Transformers") - 0.2} />
      <Big t={t} at={w("b4", "Transformers")} y={170} text={"TRANSFORMERS\nHELP"} size={110} color={GLOW} />
    </Scene>
  );
};

export const S2c: React.FC<{ t: number }> = ({ t }) => {
  const upA = w("b5", "stepup");
  return (
    <Journey t={t} from={T.s2c[0]} to={T.s2c[1]} st={T.s2c[0] + 0.02} up={upA}>
      <Big t={t} at={upA} y={150} text={"STEP-UP\nTRANSFORMER"} size={108} color={GLOW} out={ws("b5", "before") - 0.1} />
      <Big t={t} at={w("b5", "before")} y={150} text={"HIGH VOLTAGE\nFOR THE TRIP"} size={92} color={GLOW} />
      <Mono t={t} at={upA} x={190} y={1215} w={240} size={32} text="STEP UP" color={GLOW} />
    </Journey>
  );
};

export const S2d: React.FC<{ t: number }> = ({ t }) => (
  <Scene t={t} from={T.s2d[0]} to={T.s2d[1]}>
    <Svg>
      <Lane t={t} y={800} at={T.s2d[0] - 1} sp={34} speed={260} heat={1} col={DIM} />
      <Lane t={t} y={1250} at={w("b6", "higher")} sp={170} speed={90} heat={0} col={SOUTH} />
    </Svg>
    <Mono t={t} at={T.s2d[0]} x={60} y={862} w={960} size={38} text="big current" color={COPPER} align="left" />
    <Mono t={t} at={w("b6", "lower")} x={60} y={1110} w={960} size={38} text="high voltage  small current" color={GLOW} align="left" />
    <Big t={t} at={w("b6", "same")} y={170} text="SAME POWER" size={124} color={GLOW} out={ws("b6", "higher") - 0.2} />
    <Big t={t} at={w("b6", "higher")} y={170} text={"HIGHER VOLTAGE\nLOWER CURRENT"} size={92} color={GLOW} out={ws("b6", "which") - 0.15} />
    <Big t={t} at={w("b6", "which")} y={170} text={"LESS ENERGY\nLOST"} size={116} color={SOUTH} />
  </Scene>
);

export const S2e: React.FC<{ t: number }> = ({ t }) => {
  const dnA = w("b7", "stepdown");
  return (
    <Journey t={t} from={T.s2e[0]} to={T.s2e[1]} st={T.s2e[0] - 1} up={T.s2e[0] - 1} dn={dnA} lit={appear(t, ws("b7", "levels"))}>
      <Big t={t} at={w("b7", "areas")} y={150} text={"WHERE\nPEOPLE LIVE"} size={104} out={ws("b7", "stepdown") - 0.2} />
      <Big t={t} at={dnA} y={150} text={"STEP-DOWN\nTRANSFORMERS"} size={100} color={COPPER} out={ws("b7", "levels") - 0.2} />
      <Big t={t} at={w("b7", "levels")} y={150} text={"LOWER VOLTAGE\nFOR LOCAL USE"} size={92} color={COPPER} />
      <Mono t={t} at={T.s2e[0]} x={190} y={1215} w={240} size={32} text="STEP UP" color={GLOW} />
      <Mono t={t} at={dnA} x={740} y={1215} w={240} size={32} text="STEP DOWN" color={COPPER} />
    </Journey>
  );
};

/* =========================================================================================
   S3  structure: two coils, one iron core, primary and secondary, not connected
   ========================================================================================= */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const coreA = w("c1", "transformer"), coilA = w("c2", "coils"), ironA = w("c2", "iron"), priA = w("c3", "primary"), secA = w("c3", "secondary");
  const nwA = w("c4", "separate");
  return (
    <Scene t={t} from={T.s3[0]} to={T.s3[1]}>
      <TX t={t} n1={6} n2={6} coreO={appear(t, coreA)} c1O={appear(t, coilA)} c2O={appear(t, coilA + 0.3)} srcO={appear(t, priA)} lampO={appear(t, secA)} glowCore={pulse(t, ironA, 1.4)} glowL={pulse(t, priA + 0.5, 1.2)} glowR={pulse(t, secA + 0.5, 1.2)} noWire={appear(t, nwA)} />
      <Big t={t} at={w("c1", "Now")} y={170} text={"HOW DOES IT\nCHANGE VOLTAGE?"} size={100} out={ws("c2", "Inside") - 0.2} />
      <Big t={t} at={w("c2", "two")} y={150} text={"TWO COILS\nONE IRON CORE"} size={100} out={ws("c3", "The") - 0.2} />
      <Big t={t} at={nwA} y={170} text={"NOT\nCONNECTED"} size={124} color={NORTH} out={ws("c5", "So") - 0.1} />
      <Big t={t} at={w("c5", "doesn't")} y={170} text={"NO DIRECT\nELECTRIC FLOW"} size={104} color={NORTH} />
      <Mono t={t} at={ironA} x={290} y={1290} w={500} size={40} text="IRON CORE" color={DIM} out={ws("c3", "The") - 0.1} />
      <Mono t={t} at={priA} x={160} y={570} w={300} size={44} text="PRIMARY" color={COPPER} />
      <Mono t={t} at={priA} x={30} y={1135} w={240} size={32} text="power in" color={COPPER} />
      <Mono t={t} at={secA} x={620} y={570} w={300} size={44} text="SECONDARY" color={GLOW} />
      <Mono t={t} at={secA} x={830} y={1135} w={240} size={32} text="power out" color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S4  how it works: AC in the primary, changing field in the core, voltage in the secondary
   ========================================================================================= */
const FIELD_C = SOUTH;
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const t0 = ws("d1", "alternating");
  const ph = phase(t, t0);
  const amp2 = 0.6 * appear(t, w("d3", "induces"));
  return (
    <Scene t={t} from={T.s4[0]} to={T.s4[1]}>
      <TX t={t} n1={6} n2={6} phi={ph} amp1={0.6} amp2={amp2} flow={appear(t, w("d1", "flowing"))} field={appear(t, w("d1", "magnetic"))} lamp={0.8 * appear(t, w("d3", "induces") + 0.3)} glowR={pulse(t, w("d2", "secondary"), 1.4)} glowCore={pulse(t, w("d2", "core"), 1.4) * 0.8} />
      <Svg><Wave y={290} phi={ph} amp={1} o={appear(t, w("d1", "alternating"))} label="alternating current (AC)" /></Svg>
      <Mono t={t} at={w("d1", "magnetic")} x={90} y={1310} w={900} size={40} text="changing magnetic field in the core" color={FIELD_C} out={w("d2", "carries") - 0.05} />
      <Mono t={t} at={w("d2", "carries")} x={90} y={1310} w={900} size={40} text="the core carries it to the secondary" color={FIELD_C} out={w("d3", "induces") - 0.05} />
      <Big t={t} at={w("d3", "induces")} y={1330} text={"CHANGING FIELD\nMAKES VOLTAGE"} size={90} color={GLOW} out={ws("d4", "This") - 0.1} />
      <Big t={t} at={w("d4", "electromagnetic")} y={1300} text={"ELECTROMAGNETIC\nINDUCTION"} size={88} />
      <Mono t={t} at={w("d4", "induction")} x={0} y={1500} w={1080} size={54} text="ε = -N·ΔΦ/Δt" color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S5  turns decide the voltage ratio
   ========================================================================================= */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const up = ws("e2", "ten"), dn = ws("e3", "onetenth");
  const swapUp = ws("e2", "10") - 0.05, swapDn = ws("e3", "Reverse") - 0.05;
  const e4u = ws("e4", "stepup") - 0.05, e4d = ws("e4", "stepdown") - 0.05;
  const stage = t < swapUp ? 0 : t < swapDn ? 1 : t < e4u ? 2 : t < e4d ? 1 : 2;
  const n1 = stage === 0 ? 6 : stage === 1 ? 4 : 10, n2 = stage === 0 ? 6 : stage === 1 ? 10 : 4;
  const vin = track(t, 0.35, [{ a: up - 0.5, b: up + 0.3, to: 0.1 }, { a: dn - 0.5, b: dn + 0.3, to: 1 }, { a: e4u, b: e4u + 0.5, to: 0.1 }, { a: e4d, b: e4d + 0.5, to: 1 }]);
  const vout = track(t, 0.35, [{ a: up - 0.5, b: up + 0.3, to: 1 }, { a: dn - 0.5, b: dn + 0.3, to: 0.1 }, { a: e4u, b: e4u + 0.5, to: 1 }, { a: e4d, b: e4d + 0.5, to: 0.1 }]);
  const amp1 = 0.6, amp2 = Math.min(1.5, amp1 * n1 / n2);
  const g = pulse(t, w("e1", "turns"), 1.2) + pulse(t, swapUp, 0.8) + pulse(t, swapDn, 0.8) + pulse(t, e4u, 0.8) + pulse(t, e4d, 0.8);
  return (
    <Scene t={t} from={T.s5[0]} to={T.s5[1]}>
      <TX t={t} n1={n1} n2={n2} phi={phase(t, 0)} amp1={amp1} amp2={amp2} flow={1} field={0.6} lamp={0.8} glowL={g} glowR={g} />
      {bars2(vin, vout)}
      <Big t={t} at={w("e1", "number")} y={150} text={"TURNS DECIDE\nTHE VOLTAGE RATIO"} size={94} out={ws("e2", "For") - 0.2} />
      <Big t={t} at={w("e2", "100")} y={160} text={"10 TURNS IN\n100 TURNS OUT"} size={84} out={w("e2", "ten") - 0.05} />
      <Big t={t} at={w("e2", "ten")} y={160} text="UP ×10" size={190} color={GLOW} out={ws("e3", "Reverse") - 0.2} />
      <Big t={t} at={w("e3", "Reverse")} y={160} text={"100 TURNS IN\n10 TURNS OUT"} size={84} out={w("e3", "onetenth") - 0.05} />
      <Big t={t} at={w("e3", "onetenth")} y={160} text="DOWN ÷10" size={170} color={COPPER} out={ws("e4", "These") - 0.2} />
      <Big t={t} at={w("e4", "stepup")} y={160} text="STEP-UP" size={170} color={GLOW} out={ws("e4", "stepdown") - 0.1} />
      <Big t={t} at={w("e4", "stepdown")} y={160} text="STEP-DOWN" size={150} color={COPPER} />
      <Mono t={t} at={w("e2", "10")} x={110} y={590} w={400} size={44} text={stage === 2 ? "100 TURNS" : "10 TURNS"} color={COPPER} />
      <Mono t={t} at={w("e2", "100")} x={570} y={590} w={400} size={44} text={stage === 2 ? "10 TURNS" : "100 TURNS"} color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S6  no extra energy: voltage up, current down, same power; real transformers lose a little
   ========================================================================================= */
export const S6a: React.FC<{ t: number }> = ({ t }) => {
  const vA = ws("f2", "voltage"), cA = ws("f2", "current");
  const vin = track(t, 0.4, [{ a: vA, b: vA + 0.9, to: 0.1 }]);
  const vout = track(t, 0.4, [{ a: vA, b: vA + 0.9, to: 1 }]);
  const iin = track(t, 0.4, [{ a: cA, b: cA + 0.2, to: 0.9 }]);
  const iout = track(t, 0.4, [{ a: cA, b: cA + 1.1, to: 0.09 }]);
  const n1 = t < vA ? 6 : 4, n2 = t < vA ? 6 : 10;
  const amp1 = track(t, 0.6, [{ a: cA, b: cA + 0.5, to: 0.8 }]), amp2 = track(t, 0.6, [{ a: cA, b: cA + 1.1, to: 0.14 }]);
  return (
    <Scene t={t} from={T.s6a[0]} to={T.s6a[1]}>
      <TX t={t} n1={n1} n2={n2} phi={phase(t, 0)} amp1={amp1} amp2={amp2} flow={1} field={0.5} lamp={0.8} />
      <Svg>
        <Bar x={250} yb={YB} h={BH} v={vin} col={GLOW} label="V in" o={appear(t, vA - 0.3)} />
        <Bar x={370} yb={YB} h={BH} v={iin} col={SOUTH} label="I in" o={appear(t, cA - 0.3)} />
        <Bar x={710} yb={YB} h={BH} v={vout} col={GLOW} label="V out" o={appear(t, vA - 0.3)} />
        <Bar x={830} yb={YB} h={BH} v={iout} col={SOUTH} label="I out" o={appear(t, cA - 0.3)} />
      </Svg>
      <Big t={t} at={w("f1", "increasing")} y={170} text="MORE VOLTAGE" size={110} color={GLOW} out={w("f1", "creating") - 0.05} />
      <Big t={t} at={w("f1", "creating")} y={170} text={"NOT MORE\nENERGY"} size={130} color={NORTH} out={ws("f2", "Ideally") - 0.2} />
      <Big t={t} at={w("f2", "voltage")} y={120} text="VOLTAGE UP ×10" size={80} color={GLOW} />
      <Big t={t} at={w("f2", "current")} y={225} text="CURRENT DOWN ÷10" size={80} color={SOUTH} />
      <Big t={t} at={w("f2", "same")} y={330} text="SAME POWER" size={100} color={INK} />
    </Scene>
  );
};

export const S6b: React.FC<{ t: number }> = ({ t }) => {
  const inA = w("f3", "Real"), lossA = w("f3", "lose");
  const inO = appear(t, inA), outO = appear(t, inA + 0.3);
  const grow = (o: number) => eo(o);
  return (
    <Scene t={t} from={T.s6b[0]} to={T.s6b[1]}>
      <Svg>
        <g opacity={inO}>
          <rect x={120} y={1300 - 300 * grow(inO)} width={260} height={300 * grow(inO)} fill={COPPER} opacity={0.9} />
          <text x={250} y={1350} textAnchor="middle" fontFamily={JM} fontWeight={700} fontSize={36} fill={COPPER}>POWER IN</text>
        </g>
        <g opacity={outO}>
          <rect x={640} y={1300 - 262 * grow(outO)} width={260} height={262 * grow(outO)} fill={GLOW} opacity={0.95} />
          <text x={770} y={1350} textAnchor="middle" fontFamily={JM} fontWeight={700} fontSize={36} fill={GLOW}>POWER OUT</text>
        </g>
        <Approx cx={510} cy={1200} o={appear(t, inA + 0.3)} />
        {t >= lossA && <rect x={640} y={1000} width={260} height={38} fill={NORTH} opacity={appear(t, lossA)} />}
      </Svg>
      <Big t={t} at={inA} y={170} text={"REAL\nTRANSFORMERS"} size={116} out={lossA - 0.1} />
      <Big t={t} at={lossA} y={150} text={"SOME ENERGY\nIS LOST AS HEAT"} size={100} color={NORTH} />
      <Mono t={t} at={lossA} x={600} y={945} w={340} size={30} text="lost as heat" color={NORTH} />
      <Mono t={t} at={inA + 0.3} x={0} y={1470} w={1080} size={30} text="(not to scale)" color={DIM} />
    </Scene>
  );
};

/* =========================================================================================
   S7  a transformer needs a changing field: steady DC gives no continuous output
   ========================================================================================= */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const toDC = ws("g2", "steady") - 0.05;
  const conn = ws("g3", "connecting"), disc = ws("g3", "disconnecting");
  const dcF = prog(t, toDC, toDC + 0.3);
  const flash = pulse(t, conn, 0.5) + pulse(t, disc, 0.5);
  const lampB = dcF > 0.5 ? 0.8 * clamp(flash) : 0.8 * (1 - prog(t, toDC, toDC + 0.3));
  const ph = phase(t, ws("g1", "There's"));
  return (
    <Scene t={t} from={T.s7[0]} to={T.s7[1]}>
      <TX t={t} n1={6} n2={6} phi={ph} dc={dcF > 0.5 ? 1 : 0} amp1={0.6} amp2={0.6 * lampB / 0.8} flow={1} field={dcF > 0.5 ? 0.9 : 0.8} fieldStatic={dcF > 0.5} lamp={lampB} glowCore={flash * 0.8} />
      <Svg><Wave y={290} phi={ph} amp={1 - dcF} o={appear(t, T.s7[0] + 0.1)} label={dcF > 0.5 ? "battery: steady (DC)" : "alternating current (AC)"} /></Svg>
      <Mono t={t} at={conn} x={0} y={500} w={1080} size={40} text="brief change!" color={GLOW} out={conn + 0.9} />
      <Mono t={t} at={disc} x={0} y={500} w={1080} size={40} text="brief change!" color={GLOW} out={disc + 0.9} />
      <Mono t={t} at={w("g2", "cannot")} x={838} y={1135} w={240} size={30} text="output: zero" align="left" color={NORTH} out={conn - 0.05} />
      <Big t={t} at={w("g1", "changing")} y={1320} text={"NEEDS A CHANGING\nMAGNETIC FIELD"} size={84} color={SOUTH} out={ws("g2", "That's") - 0.1} />
      <Big t={t} at={w("g2", "steady")} y={1330} text="STEADY DC" size={120} color={COPPER} out={ws("g2", "cannot") - 0.15} />
      <Big t={t} at={w("g2", "cannot")} y={1320} text={"NO CONTINUOUS\nOUTPUT"} size={96} color={NORTH} out={conn - 0.15} />
      <Big t={t} at={w("g3", "connecting")} y={1330} text="BRIEF CHANGE" size={110} color={GLOW} out={ws("g3", "but") - 0.15} />
      <Big t={t} at={w("g3", "but")} y={1320} text={"STEADY CURRENT\nNO CONTINUOUS OUTPUT"} size={72} color={NORTH} />
    </Scene>
  );
};

/* =========================================================================================
   S8  where we see transformers
   ========================================================================================= */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const cards: [number, string, string, number, number, number][] = [
    [w("h1", "power"), "station", "POWER STATION", 80, 310, -1.2],
    [w("h1", "poles"), "pole", "STREET POLE", 360, 720, 1],
    [w("h1", "chargers"), "charger", "CHARGER", 80, 1130, -0.8],
  ];
  return (
    <Scene t={t} from={T.s8[0]} to={T.s8[1]}>
      <Big t={t} at={w("h1", "From")} y={105} text={"TRANSFORMERS\nEVERYWHERE"} size={86} color={GLOW} out={ws("h1", "transformers") - 0.1} />
      <Big t={t} at={w("h1", "transformers")} y={105} text={"CHANGE VOLTAGE\nWHEREVER NEEDED"} size={80} color={GLOW} />
      {cards.map(([at, img, label, x, y, rot]) => (
        <React.Fragment key={img}>
          <Pic t={t} at={at} img={img} x={x} y={y} w={640} h={427} rot={rot} />
          <Tag t={t} at={at + 0.1} x={x + 22} y={y + 20} text={label} />
        </React.Fragment>
      ))}
    </Scene>
  );
};

/* =========================================================================================
   S9  recap (the video loops: the last word "and" runs straight into the first line)
   ========================================================================================= */
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const fade = 1 - prog(t, END - 0.35, END);
  return (
    <Scene t={t} from={T.s9[0]} to={T.s9[1]}>
      <div style={{ ...FILL, opacity: fade }}>
        <TX t={t} n1={6} n2={6} phi={phase(t, 0)} amp1={0.6} amp2={0.6} flow={1} field={0.7} lamp={0.8} />
        <Big t={t} at={w("i1", "Two")} y={130} text="TWO COILS" size={110} color={COPPER} />
        <Big t={t} at={w("i1", "iron")} y={250} text="IRON CORE" size={110} color={DIM} />
        <Big t={t} at={w("i1", "electromagnetic")} y={370} text={"ELECTROMAGNETIC\nINDUCTION"} size={86} color={SOUTH} />
      </div>
    </Scene>
  );
};
void Lamp; void lerp; void SOUTH; void eo; void INK;
