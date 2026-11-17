import React from "react";
import { BLUE, CHALK, FPS, LEAD, LS, MINT, PINK, TOTAL, YEL, clamp, eo, lerp, prog, w } from "./common";
import { Chalk, Ink, Ring, Scene, Stroke, Tile, Write } from "./Parts";

/** scene starts (picture lead included) */
export const B = {
  s1: 0,
  s2: LS("a2") - LEAD,
  s3: LS("a3") - LEAD,
  s4: LS("b1") - LEAD,
  s5: LS("b2") - LEAD,
  s6: LS("b3") - LEAD,
  s7: LS("c1") - LEAD,
  s8: LS("c2") - LEAD,
  s9: LS("d1") - LEAD,
  s10: LS("e1") - LEAD,
  s11: LS("e2") - LEAD,
  s12: LS("e3") - LEAD,
  s13: LS("f1") - LEAD,
  end: TOTAL / FPS,
};

/* ------------------------------------------------------------------ helpers */
const rr = (x: number, y: number, ww: number, hh: number, r = 22) =>
  `M ${x + r} ${y} H ${x + ww - r} Q ${x + ww} ${y} ${x + ww} ${y + r} V ${y + hh - r} Q ${x + ww} ${y + hh} ${x + ww - r} ${y + hh} H ${x + r} Q ${x} ${y + hh} ${x} ${y + hh - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;

/** a chalk arrow that draws itself from (x1,y1) to (x2,y2) */
const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number; color?: string; w?: number }> = ({ x1, y1, x2, y2, p, color = CHALK, w: sw = 8 }) => {
  if (p <= 0.001) return null;
  const a = Math.atan2(y2 - y1, x2 - x1), hl = 38;
  const h1 = `M ${x2 - Math.cos(a - 0.5) * hl} ${y2 - Math.sin(a - 0.5) * hl} L ${x2} ${y2} L ${x2 - Math.cos(a + 0.5) * hl} ${y2 - Math.sin(a + 0.5) * hl}`;
  return (
    <>
      <Stroke d={`M ${x1} ${y1} L ${x2} ${y2}`} color={color} w={sw} p={clamp(p * 1.25)} />
      <Stroke d={h1} color={color} w={sw} p={clamp((p - 0.75) * 4)} />
    </>
  );
};

/** a sheet of text (rectangle + lines) */
const Sheet: React.FC<{ x: number; y: number; ww: number; hh: number; p: number; color?: string; lines?: number }> = ({ x, y, ww, hh, p, color = CHALK, lines = 4 }) => (
  <>
    <Stroke d={rr(x, y, ww, hh, 16)} color={color} w={7} p={p} />
    {Array.from({ length: lines }).map((_, i) => {
      const ly = y + 34 + i * ((hh - 68) / Math.max(1, lines - 1));
      const len = i === lines - 1 ? 0.55 : 1;
      return <Stroke key={i} d={`M ${x + 30} ${ly} H ${x + 30 + (ww - 60) * len}`} color={color} w={6} p={clamp((p - 0.4) * 1.8)} o={0.8} />;
    })}
  </>
);

/** the running example: four tokens */
const CH = [
  { t: "AI", w: 150 },
  { t: "helps", w: 230 },
  { t: "people", w: 260 },
  { t: "learn", w: 230 },
];
const GAPX = 22;
const TOTW = CH.reduce((s, c) => s + c.w, 0) + GAPX * 3;
const X0 = (1080 - TOTW) / 2;
const chipX = (i: number) => X0 + CH.slice(0, i).reduce((s, c) => s + c.w + GAPX, 0);
const chipCx = (i: number) => chipX(i) + CH[i].w / 2;
const NUMS = ["0.2\n-0.8\n0.5", "0.7\n0.1\n-0.4", "-0.3\n0.9\n0.6", "0.8\n-0.5\n0.2"];
const TOKCOL = [BLUE, BLUE, BLUE, BLUE];

const Chips: React.FC<{ t: number; at: number[]; y: number; hi?: number; hiAt?: number; fills?: (string | undefined)[]; h?: number; size?: number }> = ({ t, at, y, hi = -1, hiAt = 1e9, fills = [], h = 96, size = 70 }) => (
  <>
    {CH.map((c, i) => (
      <Tile key={i} t={t} at={at[i]} x={chipX(i)} y={y} w={c.w} h={h} text={c.t} size={size}
        color={i === hi && t >= hiAt ? YEL : TOKCOL[i]} fill={fills[i] ?? (i === hi && t >= hiAt ? YEL : "transparent")} />
    ))}
  </>
);

const arcPath = (i: number, j: number, y: number) => {
  const xa = chipCx(i), xb = chipCx(j), hgt = 120 + Math.abs(i - j) * 70;
  return `M ${xa} ${y} C ${xa} ${y - hgt}, ${xb} ${y - hgt}, ${xb} ${y}`;
};

/* ====================================================================================
   1  This is a Transformer. It is a type of AI model architecture.
   ==================================================================================== */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const tr = w("a1", "Transformer."), ty = w("a1", "type"), ai = w("a1", "AI"), ar = w("a1", "architecture.");
  return (
    <Scene t={t} from={B.s1} to={B.s2}>
      <Write t={t} at={Math.max(0.2, w("a1", "This"))} dur={0.35} x={0} y={310} w={1080} align="center" text="This is a" size={110} color={BLUE} />
      <Write t={t} at={tr} dur={0.8} x={0} y={440} w={1080} align="center" text="Transformer" size={215} color={YEL} />
      <Ink><Stroke d="M 150 705 C 380 725, 700 690, 930 712" color={YEL} w={9} p={eo(prog(t, tr + 0.7, tr + 1.1))} /></Ink>
      <Chalk t={t} at={ty} x={0} y={790} w={1080} align="center" text="a type of" size={84} />
      <Tile t={t} at={ai} x={290} y={920} w={500} h={130} text="AI model" size={92} color={MINT} />
      <Chalk t={t} at={ar} x={0} y={1110} w={1080} align="center" text="architecture" size={110} color={PINK} />
      <Ink>
        {/* tiny blueprint of stacked blocks */}
        {[0, 1, 2].map((i) => (
          <Stroke key={i} d={rr(380, 1260 + i * 62, 320, 46, 12)} color={PINK} w={6} p={eo(prog(t, ar + 0.1 + i * 0.14, ar + 0.5 + i * 0.14))} o={0.85} />
        ))}
      </Ink>
    </Scene>
  );
};

/* ====================================================================================
   2  A model is a system that learns patterns from data.
   ==================================================================================== */
const DOTS = Array.from({ length: 16 }).map((_, i) => ({ x: 190 + (i % 8) * 100 + ((i * 37) % 30), y: 300 + Math.floor(i / 8) * 80 + ((i * 53) % 24), c: [BLUE, PINK, MINT, YEL][i % 4] }));
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const m = w("a2", "model"), sy = w("a2", "system"), ln = w("a2", "learns"), pt = w("a2", "patterns"), dt = w("a2", "data.");
  const wave = (k: number) => `M 160 ${1000} ` + Array.from({ length: 25 }).map((_, i) => `L ${160 + i * 31.7} ${1000 + Math.sin(i * 0.8 + k) * 70}`).join(" ");
  return (
    <Scene t={t} from={B.s2} to={B.s3}>
      <Tile t={t} at={m} x={240} y={560} w={600} h={190} text="model" size={130} color={YEL} from="up" />
      <Chalk t={t} at={sy} x={90} y={790} w={400} align="right" text="a system" size={70} color={CHALK} />
      <Ink>
        {DOTS.map((d, i) => {
          const p = eo(prog(t, dt + i * 0.025, dt + 0.35 + i * 0.025));
          return p > 0 ? <circle key={i} cx={d.x} cy={d.y} r={14 * p} fill={d.c} opacity={0.9} /> : null;
        })}
        <Arrow x1={540} y1={470} x2={540} y2={545} p={eo(prog(t, dt + 0.5, dt + 0.9))} />
        <Stroke d={wave(0)} color={MINT} w={9} p={eo(prog(t, ln, ln + 0.9))} />
        <Arrow x1={540} y1={765} x2={540} y2={880} p={eo(prog(t, ln, ln + 0.5))} color={MINT} />
      </Ink>
      <Chalk t={t} at={dt} x={0} y={190} w={1080} align="center" text="data" size={84} color={BLUE} />
      <Chalk t={t} at={ln} x={590} y={790} w={400} text="learns" size={70} color={MINT} />
      <Chalk t={t} at={pt} x={0} y={1130} w={1080} align="center" text="patterns" size={120} color={MINT} />
    </Scene>
  );
};

/* ====================================================================================
   3  A Transformer can learn patterns in language and use them to process and generate text.
   ==================================================================================== */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const tr = w("a3", "Transformer"), lg = w("a3", "language"), pr = w("a3", "process"), gn = w("a3", "generate"), tx = w("a3", "text.");
  return (
    <Scene t={t} from={B.s3} to={B.s4}>
      <Tile t={t} at={tr} x={190} y={690} w={700} h={170} text="Transformer" size={118} color={YEL} from="up" />
      <Ink>
        <Sheet x={340} y={290} ww={400} hh={250} p={eo(prog(t, lg, lg + 0.5))} color={BLUE} />
        <Arrow x1={540} y1={560} x2={540} y2={670} p={eo(prog(t, pr, pr + 0.45))} />
        <Arrow x1={540} y1={880} x2={540} y2={990} p={eo(prog(t, gn, gn + 0.45))} color={MINT} />
        <Sheet x={340} y={1010} ww={400} hh={250} p={eo(prog(t, gn + 0.1, gn + 0.6))} color={MINT} />
      </Ink>
      <Chalk t={t} at={lg} x={0} y={205} w={1080} align="center" text="language" size={76} color={BLUE} />
      <Chalk t={t} at={pr} x={640} y={590} w={400} text="process" size={64} />
      <Chalk t={t} at={gn} x={640} y={905} w={420} text="generate" size={64} color={MINT} />
      <Chalk t={t} at={tx} x={0} y={1290} w={1080} align="center" text="new text" size={84} color={MINT} />
    </Scene>
  );
};

/* ====================================================================================
   4  Step one. It breaks text into small pieces called tokens and converts them into numerical representations.
   ==================================================================================== */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const so = w("b1", "Step"), br = w("b1", "breaks"), tk = w("b1", "tokens"), cv = w("b1", "converts"), nu = w("b1", "numerical");
  const at = CH.map((_, i) => br + i * 0.1);
  return (
    <Scene t={t} from={B.s4} to={B.s5}>
      <Chalk t={t} at={so} x={0} y={210} w={1080} align="center" text="Step 1" size={110} color={YEL} />
      {/* the sentence, then it breaks apart */}
      <Chalk t={t} at={Math.max(0.1, w("b1", "text"))} x={0} y={400} w={1080} align="center" text="AI helps people learn" size={104} out={br + 0.1} />
      <Chips t={t} at={at} y={520} />
      <Ink>
        <Stroke d={`M ${X0} 650 Q ${540} 700 ${X0 + TOTW} 650`} color={BLUE} w={7} p={eo(prog(t, tk, tk + 0.5))} />
      </Ink>
      <Chalk t={t} at={tk} x={0} y={705} w={1080} align="center" text="tokens" size={96} color={BLUE} />
      {/* numbers */}
      {CH.map((c, i) => (
        <React.Fragment key={i}>
          <Ink><Arrow x1={chipCx(i)} y1={850} x2={chipCx(i)} y2={925} p={eo(prog(t, cv + i * 0.12, cv + 0.4 + i * 0.12))} color={MINT} w={7} /></Ink>
          <Chalk t={t} at={cv + 0.2 + i * 0.12} x={chipX(i)} y={950} w={c.w} align="center" text={NUMS[i]} size={62} color={MINT} />
        </React.Fragment>
      ))}
      <Chalk t={t} at={nu} x={0} y={1190} w={1080} align="center" text={"numerical\nrepresentations"} size={92} color={MINT} />
    </Scene>
  );
};

/* ====================================================================================
   5  Step two is attention. Each token can use information from other tokens to understand the context.
   ==================================================================================== */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const st = w("b2", "Step"), at = w("b2", "attention."), ea = w("b2", "Each"), inf = w("b2", "information"), ot = w("b2", "other"), cx = w("b2", "context.");
  const Y = 980;
  const arcs = [
    { i: 3, j: 0, c: BLUE, at: ot },
    { i: 3, j: 1, c: BLUE, at: ot + 0.18 },
    { i: 3, j: 2, c: BLUE, at: ot + 0.36 },
  ];
  return (
    <Scene t={t} from={B.s5} to={B.s6}>
      <Chalk t={t} at={st} x={0} y={210} w={1080} align="center" text="Step 2" size={110} color={YEL} />
      <Write t={t} at={at} dur={0.7} x={0} y={380} w={1080} align="center" text="attention" size={190} color={PINK} />
      <Chips t={t} at={[0, 1, 2, 3].map(() => 0.05)} y={Y} hi={3} hiAt={ea} />
      <Ink>
        {arcs.map((a, k) => {
          if (t < a.at) return null;
          const p = eo(prog(t, a.at, a.at + 0.55));
          return (
            <g key={k}>
              <Stroke d={arcPath(a.i, a.j, Y)} color={a.c} w={9} p={p} />
              <circle cx={chipCx(a.j)} cy={Y} r={11} fill={a.c} opacity={clamp((p - 0.9) * 10)} />
            </g>
          );
        })}
        <Ring cx={540} cy={Y + 48} rx={500} ry={92} p={eo(prog(t, cx, cx + 0.8))} color={MINT} w={7} />
      </Ink>
      <Chalk t={t} at={ea} x={chipX(3) - 40} y={Y + 120} w={310} align="center" text="each token" size={58} color={YEL} />
      <Chalk t={t} at={inf} x={60} y={640} w={960} align="center" text="uses information from the others" size={64} color={BLUE} />
      <Chalk t={t} at={cx} x={0} y={1230} w={1080} align="center" text="context" size={120} color={MINT} />
    </Scene>
  );
};

/* ====================================================================================
   6  Attention assigns different weights ... focus on what matters for its prediction.
   ==================================================================================== */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const as = w("b3", "Attention"), wt = w("b3", "weights"), fo = w("b3", "focus"), pd = w("b3", "prediction.");
  const Y = 900;
  const weights = [
    { j: 0, v: "0.1", wd: 5, c: BLUE, at: wt - 0.1 },
    { j: 1, v: "0.2", wd: 9, c: BLUE, at: wt + 0.12 },
    { j: 2, v: "0.7", wd: 19, c: YEL, at: wt + 0.34 },
  ];
  return (
    <Scene t={t} from={B.s6} to={B.s7}>
      <Chalk t={t} at={as} x={0} y={210} w={1080} align="center" text="attention" size={100} color={PINK} />
      <Write t={t} at={wt} dur={0.7} x={0} y={340} w={1080} align="center" text="weights" size={190} color={YEL} />
      <Chips t={t} at={[0, 1, 2, 3].map(() => 0.05)} y={Y} hi={3} hiAt={0.1} />
      <Ink>
        {weights.map((a, k) => {
          const p = eo(prog(t, a.at, a.at + 0.5));
          if (p <= 0) return null;
          return (
            <g key={k}>
              <Stroke d={arcPath(3, a.j, Y)} color={a.c} w={a.wd} p={p} />
            </g>
          );
        })}
        <Ring cx={chipCx(2)} cy={Y + 48} rx={160} ry={86} p={eo(prog(t, fo, fo + 0.6))} color={YEL} w={8} />
      </Ink>
      {weights.map((a, k) => {
        const xm = (chipCx(3) + chipCx(a.j)) / 2;
        const hgt = 120 + Math.abs(3 - a.j) * 70;
        return <Chalk key={k} t={t} at={a.at + 0.3} x={xm - 60} y={Y - hgt * 0.75 - (a.j === 2 ? 150 : 100)} w={120} align="center" text={a.v} size={64} color={a.c} />;
      })}
      <Chalk t={t} at={wt + 0.4} x={0} y={1110} w={1080} align="center" text="(example numbers)" size={46} color={CHALK} />
      <Chalk t={t} at={fo} x={0} y={1200} w={1080} align="center" text="focus on what matters" size={84} color={YEL} />
      <Chalk t={t} at={pd} x={0} y={1320} w={1080} align="center" text="for its prediction" size={80} color={PINK} />
    </Scene>
  );
};

/* ====================================================================================
   7  Step three. The information passes through multiple layers, each transforming the representations.
   ==================================================================================== */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const st = w("c1", "Step"), mu = w("c1", "multiple"), ly = w("c1", "layers,"), tf = w("c1", "transforming"), rp = w("c1", "representations.");
  const slabs = [0, 1, 2].map((i) => ({ y: 900 - i * 180, at: mu + i * 0.2, c: [BLUE, PINK, MINT][i] }));
  const change = eo(prog(t, tf, tf + 0.7));
  const inCol = [BLUE, BLUE, BLUE, BLUE];
  return (
    <Scene t={t} from={B.s7} to={B.s8}>
      <Chalk t={t} at={st} x={0} y={210} w={1080} align="center" text="Step 3" size={110} color={YEL} />
      <Ink>
        {slabs.map((s, i) => (
          <Stroke key={i} d={rr(190, s.y, 700, 120, 26)} color={s.c} w={8} p={eo(prog(t, s.at, s.at + 0.45))} fill={t >= s.at + 0.4 ? "rgba(255,255,255,0.05)" : "none"} />
        ))}
        <Arrow x1={540} y1={895} x2={540} y2={845} p={eo(prog(t, tf - 0.4, tf))} color={CHALK} w={6} />
        <Arrow x1={540} y1={715} x2={540} y2={665} p={eo(prog(t, tf - 0.2, tf + 0.2))} color={CHALK} w={6} />
        {/* bottom row: numbers go in */}
        {[0, 1, 2, 3].map((i) => {
          const x = 250 + i * 190;
          return <Arrow key={i} x1={x} y1={1210} x2={x} y2={1045} p={eo(prog(t, ly + i * 0.1, ly + 0.5 + i * 0.1))} color={inCol[i]} w={7} />;
        })}
        {[0, 1, 2, 3].map((i) => {
          const x = 250 + i * 190;
          return <Arrow key={i} x1={x} y1={525} x2={x} y2={425} p={eo(prog(t, tf + 0.3 + i * 0.08, tf + 0.7 + i * 0.08))} color={lerp(0, 1, change) > 0.5 ? MINT : BLUE} w={7} />;
        })}
      </Ink>
      {slabs.map((s, i) => (
        <Chalk key={i} t={t} at={s.at + 0.2} x={190} y={s.y + 22} w={700} align="center" text={`layer ${i + 1}`} size={72} color={s.c} />
      ))}
      <Chalk t={t} at={ly} x={0} y={1225} w={1080} align="center" text="numbers go in" size={64} color={BLUE} />
      <Chalk t={t} at={tf} x={0} y={335} w={1080} align="center" text="changed numbers come out" size={58} color={MINT} />
      <Chalk t={t} at={rp} x={0} y={1315} w={1080} align="center" text="each layer transforms them" size={64} color={PINK} />
    </Scene>
  );
};

/* ====================================================================================
   8  Step four. ... predicts the next token ... one piece at a time, then repeats the process to generate text.
   ==================================================================================== */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const st = w("c2", "Step"), lm = w("c2", "language"), nt = w("c2", "next"), pc = w("c2", "piece"), th = w("c2", "then"), rp = w("c2", "repeats"), pr = w("c2", "process"), gn = w("c2", "generate"), tx = w("c2", "text.");
  const q1 = nt, learnAt = pc;
  const faster = pr;
  return (
    <Scene t={t} from={B.s8} to={B.s9}>
      <Chalk t={t} at={st} x={0} y={210} w={1080} align="center" text="Step 4" size={110} color={YEL} />
      <Chalk t={t} at={lm} x={0} y={370} w={1080} align="center" text="predict the next token" size={78} color={PINK} />
      {/* row 1 */}
      <Chalk t={t} at={lm + 0.2} x={0} y={560} w={1080} align="center" size={100}
        text={<>AI helps people <span style={{ color: t >= learnAt ? YEL : PINK, opacity: t >= q1 ? 1 : 0 }}>{t >= learnAt ? "learn" : "?"}</span></>} />
      {/* row 2 */}
      <Ink><Arrow x1={540} y1={700} x2={540} y2={790} p={eo(prog(t, th, th + 0.4))} color={MINT} /></Ink>
      <Chalk t={t} at={th + 0.2} x={0} y={820} w={1080} align="center" size={78}
        text={<>AI helps people learn <span style={{ color: t >= faster ? YEL : PINK }}>{t >= faster ? "faster" : "?"}</span></>} />
      {/* loop arrow */}
      <Ink>
        <Stroke d="M 950 700 C 1030 700, 1030 880, 950 880" color={MINT} w={8} p={eo(prog(t, rp, rp + 0.6))} />
        <Stroke d="M 985 838 L 950 882 L 1000 892" color={MINT} w={8} p={eo(prog(t, rp + 0.5, rp + 0.8))} />
        <Ring cx={540} cy={868} rx={400} ry={72} p={eo(prog(t, gn, gn + 0.7))} color={MINT} w={7} />
      </Ink>
      <Chalk t={t} at={rp} x={0} y={1000} w={1080} align="center" text="then repeat" size={92} color={MINT} />
      <Chalk t={t} at={tx - 0.1} x={0} y={1180} w={1080} align="center" text="generated text" size={110} color={YEL} />
    </Scene>
  );
};

/* ====================================================================================
   9  During training, Transformers can process many tokens in parallel. This makes training on large datasets much more efficient.
   ==================================================================================== */
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const tr = w("d1", "training,"), mt = w("d1", "many"), pa = w("d1", "parallel."), lg = w("d1", "large"), ef = w("d1", "efficient.");
  const N = 8;
  const cxs = Array.from({ length: N }).map((_, i) => 130 + i * 117);
  return (
    <Scene t={t} from={B.s9} to={B.s10}>
      <Write t={t} at={tr} dur={0.6} x={0} y={210} w={1080} align="center" text="training" size={130} color={YEL} />
      {/* documents (large datasets) */}
      <Ink>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${150 + i * 150} 380)`}>
            <Stroke d={rr(0, 0, 110, 140, 12)} color={BLUE} w={6} p={eo(prog(t, lg + i * 0.1, lg + 0.4 + i * 0.1))} />
            {[0, 1, 2].map((k) => <Stroke key={k} d={`M 20 ${34 + k * 30} H 90`} color={BLUE} w={5} p={clamp((t - lg - 0.3 - i * 0.1) * 3)} o={0.7} />)}
          </g>
        ))}
      </Ink>
      <Chalk t={t} at={lg} x={0} y={540} w={1080} align="center" text="large datasets" size={66} color={BLUE} />
      {/* tokens */}
      <Ink>
        {cxs.map((x, i) => (
          <g key={i}>
            <rect x={x - 45} y={690} width={90} height={80} rx={18} fill="none" stroke={BLUE} strokeWidth={6} opacity={clamp(prog(t, mt + i * 0.04, mt + 0.3 + i * 0.04))} />
            <Arrow x1={x} y1={800} x2={x} y2={935} p={eo(prog(t, pa, pa + 0.5))} color={YEL} w={7} />
          </g>
        ))}
        <Stroke d={rr(70, 950, 940, 150, 28)} color={PINK} w={9} p={eo(prog(t, pa - 0.1, pa + 0.5))} />
      </Ink>
      <Chalk t={t} at={mt} x={0} y={1135} w={1080} align="center" text="many tokens at once" size={70} color={BLUE} />
      <Chalk t={t} at={pa} x={70} y={985} w={940} align="center" text="Transformer" size={96} color={PINK} />
      <Chalk t={t} at={ef} x={0} y={1260} w={1080} align="center" text="much more efficient" size={100} color={YEL} />
    </Scene>
  );
};

/* ====================================================================================
   10  Now scale up the model and train it on huge amounts of data.
   ==================================================================================== */
export const S10: React.FC<{ t: number }> = ({ t }) => {
  const sc = w("e1", "scale"), md = w("e1", "model"), hg = w("e1", "huge");
  const grow = eo(prog(t, sc, sc + 1.4));
  const COLS = [BLUE, PINK, MINT, YEL];
  const nb = Math.round(lerp(1, 8, grow));
  return (
    <Scene t={t} from={B.s10} to={B.s11}>
      <Write t={t} at={sc} dur={0.6} x={0} y={210} w={1080} align="center" text="scale up" size={150} color={YEL} />
      <Ink>
        {Array.from({ length: nb }).map((_, i) => (
          <Stroke key={i} d={rr(300, 1290 - (i + 1) * 100, 480, 84, 20)} color={COLS[i % 4]} w={8} p={1} fill="rgba(255,255,255,0.05)" />
        ))}
        {/* data raining in */}
        {Array.from({ length: 14 }).map((_, i) => {
          const p = prog(t, hg + i * 0.05, hg + 1.4 + i * 0.05);
          if (p <= 0 || p >= 1) return null;
          const x = 150 + (i % 7) * 130 + (i > 6 ? 65 : 0);
          return <circle key={i} cx={x} cy={lerp(520, 1150, p)} r={12} fill={COLS[i % 4]} opacity={0.9} />;
        })}
      </Ink>
      <Chalk t={t} at={md} x={0} y={1325} w={1080} align="center" text="a much bigger model" size={90} color={CHALK} />
      <Chalk t={t} at={hg} x={60} y={400} w={960} align="center" text="huge amounts of data" size={72} color={BLUE} />
    </Scene>
  );
};

/* ====================================================================================
   11  You can get an LLM, a Large Language Model.
   ==================================================================================== */
export const S11: React.FC<{ t: number }> = ({ t }) => {
  const ll = w("e2", "LLM,"), lg = w("e2", "Large"), lan = w("e2", "Language"), mo = w("e2", "Model.");
  const row = (at: number, y: number, first: string, rest: string, c: string) => (
    <Write t={t} at={at} dur={0.5} x={200} y={y} w={800} text={first + rest} size={150} color={CHALK} out={undefined} />
  );
  return (
    <Scene t={t} from={B.s11} to={B.s12}>
      <Write t={t} at={ll} dur={0.7} x={0} y={260} w={1080} align="center" text="LLM" size={330} color={YEL} />
      {row(lg, 760, "L", "arge", YEL)}
      {row(lan, 960, "L", "anguage", YEL)}
      {row(mo, 1160, "M", "odel", YEL)}
      <Ink>
        {[[lg, 760], [lan, 960], [mo, 1160]].map(([a, y], i) => (
          <Ring key={i} cx={248} cy={(y as number) + 85} rx={60} ry={86} p={eo(prog(t, (a as number) + 0.35, (a as number) + 0.8))} color={YEL} w={7} />
        ))}
      </Ink>
    </Scene>
  );
};

/* ====================================================================================
   12  ChatGPT uses large language models, along with other systems and tools, to answer your questions.
   ==================================================================================== */
export const S12: React.FC<{ t: number }> = ({ t }) => {
  const cg = w("e3", "ChatGPT"), us = w("e3", "uses"), lg = w("e3", "large"), ot = w("e3", "other"), tl = w("e3", "tools,"), an = w("e3", "answer"), qs = w("e3", "questions.");
  return (
    <Scene t={t} from={B.s12} to={B.s13}>
      <Write t={t} at={cg} dur={0.7} x={0} y={230} w={1080} align="center" text="ChatGPT" size={190} color={YEL} />
      <Chalk t={t} at={us} x={0} y={440} w={1080} align="center" text="uses" size={84} color={CHALK} />
      <Tile t={t} at={lg} x={190} y={580} w={700} h={110} text="large language models" size={72} color={YEL} fill={YEL} />
      <Tile t={t} at={ot} x={190} y={720} w={700} h={110} text="other systems" size={74} color={BLUE} />
      <Tile t={t} at={tl} x={190} y={860} w={700} h={110} text="tools" size={78} color={MINT} />
      <Ink>
        <Arrow x1={540} y1={1000} x2={540} y2={1100} p={eo(prog(t, an - 0.15, an + 0.25))} color={PINK} />
      </Ink>
      <Chalk t={t} at={an} x={0} y={1120} w={1080} align="center" text={<>to answer <span style={{ color: PINK }}>your questions</span></>} size={92} color={MINT} />
    </Scene>
  );
};

/* ====================================================================================
   13  Subscribe for more.
   ==================================================================================== */
export const S13: React.FC<{ t: number }> = ({ t }) => {
  const sb = w("f1", "Subscribe"), mo = w("f1", "more.");
  const swing = Math.sin(clamp((t - sb) / 1.2) * Math.PI * 4) * 14 * (1 - clamp((t - sb) / 1.2));
  return (
    <Scene t={t} from={B.s13} to={B.end}>
      <Tile t={t} at={sb} x={190} y={720} w={700} h={170} text="Subscribe" size={120} color={PINK} fill={PINK} />
      <Ink>
        <g transform={`translate(540 480) rotate(${swing})`}>
          <Stroke d="M -80 90 C -80 20, -70 -30, -40 -50 C -40 -90, 40 -90, 40 -50 C 70 -30, 80 20, 80 90 Z" color={YEL} w={9} p={eo(prog(t, sb, sb + 0.6))} fill="rgba(255,226,122,0.15)" />
          <Stroke d="M -100 90 H 100" color={YEL} w={9} p={eo(prog(t, sb + 0.2, sb + 0.6))} />
          <Stroke d="M -22 118 Q 0 140 22 118" color={YEL} w={9} p={eo(prog(t, sb + 0.3, sb + 0.7))} />
        </g>
      </Ink>
      <Chalk t={t} at={mo} x={0} y={960} w={1080} align="center" text="for more" size={120} color={CHALK} />
    </Scene>
  );
};
