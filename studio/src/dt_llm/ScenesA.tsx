import React from "react";
import { CARD, COBALT, CORAL, DIM, GOOD, INK, LC, LT, PS, T, clamp, eio, lerp, prog, rnd, w } from "./common";
import { FONT } from "./fonts";
import { Arrow, CX, Card, Check, Cross, Dial, Draw, Heads, Icon, IconKind, MiniNet, Pill, Pop, RT, Scene, Svg, Tags, Typed, Wire, mk, netPts, pulse } from "./Parts";

/* =============== S0: intro (p00) =============== */
const TILES: [IconKind, string][] = [["neuron", "NEURON"], ["net", "NETWORK"], ["tokens", "TOKENS"], ["map", "EMBEDDING"], ["block", "TRANSFORMER"], ["train", "TRAINING"]];
export const S0: React.FC<{ t: number }> = ({ t }) => {
  const P = "p00";
  const step = w(P, "step"), prob = w(P, "problem"), solves = w(P, "solves");
  return (
    <Scene t={t} from={T.s0[0]} to={T.s0[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "FROM SCRATCH", at: 0.2 }]} />
        <RT t={t} at={w(P, "build")} x={CX} y={440} s={124}>{mk("Build an *LLM*")}</RT>
        <RT t={t} at={step} x={CX} y={545} s={60} c={DIM} wt={600}>{"step by step"}</RT>
        {TILES.map(([k, lb], i) => {
          const x = [250, 540, 830][i % 3], y = [850, 1170][Math.floor(i / 3)];
          const pb = prog(t, prob + i * 0.08, prob + i * 0.08 + 0.3), ok = prog(t, solves + i * 0.06, solves + i * 0.06 + 0.3);
          return (
            <Pop key={lb} t={t} at={step + i * 0.14} x={x} y={y} d={0.35}>
              <Card w={240} h={260} sw={6} />
              <g transform="translate(0 -28)"><Icon k={k} s={1.1} /></g>
              <text x={0} y={92} fontFamily={FONT} fontWeight={800} fontSize={27} fill={INK} textAnchor="middle" letterSpacing={1}>{lb}</text>
              {pb > 0 && ok <= 0 ? <g transform="translate(100 -112)"><circle r={26 * eio(pb)} fill={CORAL} stroke={INK} strokeWidth={4} /><text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill="#fff" textAnchor="middle">?</text></g> : null}
              {ok > 0 ? <Check x={100} y={-112} r={26} p={ok} /> : null}
            </Pop>
          );
        })}
        <RT t={t} at={prob} x={CX} y={1440} s={48}>{mk("each part solves a *problem*")}</RT>
      </Svg>
    </Scene>
  );
};

/* =============== S1: a huge network of tiny units -> the neuron (p01) =============== */
const BIG = netPts([9, 9, 9, 9, 9, 9, 9], 120, 960, 960, 92);
const IN_Y = [720, 960, 1200], IN_V = [2, 1, 3], WT = ["×0.5", "×2", "×1"], PROD = ["1", "2", "3"], WW = [8, 16, 11];
const SIG = { x: 530, y: 960, r: 108 };
const wireEnd = (y: number): [number, number] => [SIG.x - SIG.r + 6, SIG.y + (y - SIG.y) * 0.34];
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const P = "p01";
  const huge = w(P, "huge"), tiny = w(P, "tiny"), smallest = w(P, "smallest"), neuron = w(P, "neuron");
  const mult = w(P, "multiplies"), input = w(P, "input"), weight = w(P, "weight"), imp = w(P, "importance");
  const adds = w(P, "adds"), bias = w(P, "bias"), app = w(P, "applies"), fn = w(P, "function"), give = w(P, "give"), outw = w(P, "output");
  const bigOut = smallest + 0.3;
  const prodAt = imp + 0.55, sumAt = prodAt + 0.6, biasSum = bias + 0.35;
  const zoom = eio(prog(t, tiny, tiny + 0.6));
  const sigVal = t < sumAt ? "" : t < biasSum ? "6" : "7";
  const ft = [prodAt, prodAt + 0.15, prodAt + 0.3, prodAt + 0.45, prodAt + 0.6, bias, bias + 0.15, outw - 0.15, outw];
  return (
    <Scene t={t} from={T.s1[0]} to={T.s1[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "THE BUILDING BLOCK", at: PS.p01 }]} />
        <Heads t={t} s={86} items={[{ text: "A huge *network*", at: huge - 0.3 }, { text: "The artificial *neuron*", at: smallest }]} />
        {/* phase A: the huge network, then one tiny unit */}
        {t < bigOut + 0.4 ? (
          <g opacity={1 - prog(t, bigOut, bigOut + 0.35)}>
            {BIG.slice(0, -1).map((col, c) => col.map((a, i) => BIG[c + 1].map((b, j) => (
              <line key={`${c}${i}${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={2} opacity={0.14 * clamp(prog(t, huge + c * 0.08, huge + c * 0.08 + 0.4)) * (1 - zoom * 0.6)} />
            ))))}
            {BIG.flatMap((col, c) => col.map((a, i) => {
              const at = w(P, "language") + (c * 9 + i) * 0.018;
              const isOne = c === 3 && i === 4;
              const p = clamp(prog(t, at, at + 0.25));
              return <circle key={`n${c}${i}`} cx={a[0]} cy={a[1]} r={isOne ? 15 + zoom * 30 : 15} fill={isOne && zoom > 0 ? COBALT : CARD} stroke={INK} strokeWidth={4} opacity={p * (isOne ? 1 : 1 - zoom * 0.55)} />;
            }))}
            {zoom > 0 ? <g opacity={zoom}>
              <circle cx={BIG[3][4][0]} cy={BIG[3][4][1]} r={78} fill="none" stroke={CORAL} strokeWidth={8} />
              <line x1={BIG[3][4][0] + 56} y1={BIG[3][4][1] + 56} x2={BIG[3][4][0] + 120} y2={BIG[3][4][1] + 120} stroke={CORAL} strokeWidth={16} strokeLinecap="round" />
            </g> : null}
          </g>
        ) : null}
        <RT t={t} at={tiny} x={CX} y={1450} s={50} out={bigOut}>{mk("made of tiny *math units*")}</RT>
        {/* phase B: the neuron, step by step */}
        {IN_Y.map((y, i) => {
          const [ex, ey] = wireEnd(y);
          const d = `M164 ${y} L${ex} ${ey}`;
          const mx = (164 + ex) / 2, my = (y + ey) / 2;
          const k = i === 1 ? pulse(t, imp, 0.9) : 0;
          const pp = prog(t, prodAt + i * 0.15, prodAt + i * 0.15 + 0.6);
          return (
            <g key={i}>
              <Wire t={t} at={mult + i * 0.12} d={d} c={CORAL} w={WW[i]} />
              <Pop t={t} at={weight + i * 0.1} x={mx} y={my} d={0.3}>
                <g transform={`scale(${1 + k * 0.25})`}>
                  <rect x={-66} y={-30} width={132} height={60} rx={30} fill={CARD} stroke={k > 0.05 ? CORAL : INK} strokeWidth={5} />
                  <text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill={INK} textAnchor="middle">{WT[i]}</text>
                </g>
              </Pop>
              {pp > 0 && pp < 1 ? (
                <g transform={`translate(${lerp(mx, SIG.x, eio(pp))} ${lerp(my - 58, SIG.y, eio(pp))})`} opacity={1 - prog(pp, 0.8, 1)}>
                  <circle r={30} fill={COBALT} stroke={INK} strokeWidth={4} />
                  <text x={0} y={12} fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fff" textAnchor="middle">{PROD[i]}</text>
                </g>
              ) : null}
            </g>
          );
        })}
        {IN_Y.map((y, i) => (
          <Pop key={i} t={t} at={mult - 0.15 + i * 0.12} x={110} y={y} d={0.35}>
            <circle r={54} fill={CARD} stroke={INK} strokeWidth={6} />
            <text x={0} y={17} fontFamily={FONT} fontWeight={800} fontSize={50} fill={INK} textAnchor="middle">{IN_V[i]}</text>
          </Pop>
        ))}
        <RT t={t} at={input} x={110} y={620} s={30} c={DIM} wt={600} ls={4}>{"INPUTS"}</RT>
        <Pop t={t} at={bigOut + 0.05} x={SIG.x} y={SIG.y} d={0.45}>
          <circle r={SIG.r} fill={CARD} stroke={INK} strokeWidth={6} />
          <text x={0} y={sigVal ? -14 : 36} fontFamily={FONT} fontWeight={800} fontSize={sigVal ? 64 : 120} fill={COBALT} textAnchor="middle">Σ</text>
          {sigVal ? <text x={0} y={60} fontFamily={FONT} fontWeight={800} fontSize={62} fill={INK} textAnchor="middle">{sigVal}</text> : null}
        </Pop>
        <RT t={t} at={sumAt} x={SIG.x} y={820} s={28} c={DIM} wt={600} ls={3}>{"ADD UP"}</RT>
        <Arrow t={t} at={adds} x1={SIG.x} y1={1185} x2={SIG.x} y2={1082} c={INK} sw={8} dur={0.3} />
        <Pop t={t} at={bias - 0.1} x={SIG.x} y={1225} d={0.35}>
          <rect x={-90} y={-35} width={180} height={70} rx={35} fill={COBALT} stroke={INK} strokeWidth={5} />
          <text x={0} y={14} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#fff" textAnchor="middle">+1 bias</text>
        </Pop>
        <Arrow t={t} at={app} x1={SIG.x + SIG.r} y1={960} x2={688} y2={960} c={INK} sw={8} dur={0.25} head={false} />
        <Pop t={t} at={app + 0.1} x={750} y={960} d={0.4}>
          <rect x={-62} y={-62} width={124} height={124} rx={28} fill={CORAL} stroke={INK} strokeWidth={6} />
          <path d="M-38 22 L0 22 L38 -26" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        </Pop>
        <RT t={t} at={fn} x={750} y={1066} s={28} c={DIM} wt={600} ls={2}>{"FUNCTION"}</RT>
        <Arrow t={t} at={give} x1={815} y1={960} x2={896} y2={960} c={INK} sw={8} dur={0.3} />
        <Pop t={t} at={outw - 0.1} x={970} y={960} d={0.4}>
          <circle r={62 + pulse(t, outw + 0.2, 0.6) * 8} fill={COBALT} stroke={INK} strokeWidth={6} />
          <text x={0} y={19} fontFamily={FONT} fontWeight={800} fontSize={58} fill="#fff" textAnchor="middle">7</text>
        </Pop>
        <RT t={t} at={outw} x={970} y={1074} s={30} c={DIM} wt={600} ls={3}>{"OUTPUT"}</RT>
        {/* the maths, built as it is spoken */}
        <Heads t={t} y={1360} s={40} items={[
          { text: "each input × its *weight*", at: mult },
          { text: "bigger weight = *more important*", at: imp },
          { text: "add them up, then add a *bias*", at: adds },
          { text: "a *function* gives one output", at: app },
        ]} />
        {t > prodAt ? <Typed t={t} words={["1", "+", "2", "+", "3", "+", "1", "=", "7"]} times={ft} x={CX} y={1460} s={64} c={INK} /> : null}
      </Svg>
    </Scene>
  );
};

/* =============== S2: one neuron is too simple -> layers -> parameters (p02) =============== */
const BLUE: [number, number][] = Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.7 + 0.3) * (20 + rnd(i) * 50), Math.sin(i * 0.7 + 0.3) * (20 + rnd(i + 9) * 50)]);
const RED: [number, number][] = Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * Math.PI * 2) * (140 + rnd(i + 30) * 30), Math.sin((i / 14) * Math.PI * 2) * (140 + rnd(i + 50) * 30)]);
const Plot: React.FC<{ sc?: number; line?: number; ring?: number }> = ({ sc = 1, line = 0, ring = 0 }) => (
  <g transform={`scale(${sc})`}>
    <Card w={440} h={440} sw={6} />
    {BLUE.map(([x, y], i) => <circle key={`b${i}`} cx={x} cy={y} r={13} fill={COBALT} stroke={INK} strokeWidth={3} />)}
    {RED.map(([x, y], i) => <circle key={`r${i}`} cx={x} cy={y} r={13} fill={CORAL} stroke={INK} strokeWidth={3} />)}
    {line > 0 ? <line x1={-190} y1={170} x2={lerp(-190, 190, line)} y2={lerp(170, -170, line)} stroke={INK} strokeWidth={8} strokeLinecap="round" strokeDasharray="20 12" /> : null}
    {ring > 0 ? <circle r={100} fill="none" stroke={GOOD} strokeWidth={12} strokeDasharray="629" strokeDashoffset={629 * (1 - ring)} /> : null}
  </g>
);
const COLS2 = [3, 5, 5, 2];
const NP2 = netPts(COLS2, 170, 910, 800, 104);
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const P = "p02";
  const simple = w(P, "simple"), so = w(P, "So"), many = w(P, "many"), layers = w(P, "layers"), neural = w(P, "neural");
  const its = w(P, "Its"), weights = w(P, "weights"), biases = w(P, "biases"), params = w(P, "parameters"), dials = w(P, "dials"), turns = w(P, "turns");
  const aOut = so - 0.1, plotOut = its - 0.2;
  const waveP = prog(t, neural, neural + 1.1);
  const wFlash = pulse(t, weights, 0.9), bFlash = pulse(t, biases, 0.9);
  const dialEdges: [number, number, number, number][] = [[0, 0, 1, 1], [0, 2, 1, 3], [1, 0, 2, 1], [1, 2, 2, 2], [1, 4, 2, 3], [2, 1, 3, 0], [2, 3, 3, 1], [0, 1, 1, 4]];
  return (
    <Scene t={t} from={T.s2[0]} to={T.s2[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "PROBLEM", at: PS.p02, k: "p" }, { text: "SOLUTION", at: so, k: "s" }, { text: "PARAMETERS", at: its }]} />
        <Heads t={t} s={82} items={[{ text: "Too *simple*", at: PS.p02 }, { text: "Layers of *neurons*", at: so }, { text: "*Parameters* = dials", at: its }]} />
        {/* A: one neuron can only draw one straight line */}
        <Pop t={t} at={PS.p02 + 0.1} x={200} y={800} out={aOut}><Icon k="neuron" s={1.6} /></Pop>
        <RT t={t} at={PS.p02 + 0.2} x={200} y={930} s={34} c={DIM} wt={600} out={aOut}>{"1 neuron"}</RT>
        <Pop t={t} at={w(P, "learns")} x={680} y={800} out={aOut}>
          <Plot sc={0.95} line={eio(prog(t, simple - 0.2, simple + 0.5))} />
        </Pop>
        <Pop t={t} at={simple + 0.5} x={880} y={600} out={aOut} d={0.3}><Cross x={0} y={0} r={34} /></Pop>
        <RT t={t} at={simple} x={CX} y={1170} s={44} out={aOut}>{mk("it can only draw *one straight line*")}</RT>
        <RT t={t} at={simple + 0.3} x={CX} y={1240} s={36} c={DIM} wt={600} out={aOut}>{"it can't separate these dots"}</RT>
        {/* B: many neurons in layers */}
        {NP2.slice(0, -1).map((col, c) => col.map((a, i) => NP2[c + 1].map((b, j) => (
          <g key={`${c}-${i}-${j}`}>
            <Draw t={t} at={layers + c * 0.3 + (i + j) * 0.01} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} c={INK} sw={3} dur={0.35} op={0.4} />
            {wFlash > 0 ? <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={CORAL} strokeWidth={6} opacity={wFlash} /> : null}
          </g>
        ))))}
        {NP2.flatMap((col, c) => col.map((p, i) => {
          const k = c * 5 + i;
          const lit = waveP > 0 && waveP < 1 ? clamp(1 - Math.abs(waveP * (COLS2.length + 1.2) - (c + 0.6)) * 1.3) : 0;
          return (
            <Pop key={k} t={t} at={many + k * 0.05} x={p[0]} y={p[1]} d={0.3}>
              <circle r={36} fill={CARD} stroke={INK} strokeWidth={6} />
              <circle r={36} fill={COBALT} opacity={lit} />
              <circle r={12 + bFlash * 8} fill={bFlash > 0.05 ? CORAL : c % 2 ? CORAL : COBALT} opacity={0.9 - lit} />
            </Pop>
          );
        }))}
        {[0, 1, 2, 3].map((c) => <RT key={c} t={t} at={layers + c * 0.15} x={NP2[c][0][0]} y={NP2[c][0][1] - 70} s={24} c={DIM} wt={600} ls={2} out={its - 0.1}>{`LAYER ${c + 1}`}</RT>)}
        <Pop t={t} at={neural + 0.4} x={CX} y={1290} out={plotOut}>
          <Plot sc={0.6} ring={eio(prog(t, neural + 0.6, neural + 1.4))} />
        </Pop>
        <Pop t={t} at={neural + 1.4} x={CX + 150} y={1170} out={plotOut} d={0.3}><Check x={0} y={0} r={28} /></Pop>
        <RT t={t} at={neural + 0.6} x={CX} y={1490} s={36} c={INK} out={plotOut}>{mk("now it can learn *complex patterns*")}</RT>
        {/* C: weights + biases = parameters = dials */}
        <Pill t={t} at={weights} cx={300} cy={1150} text="WEIGHTS" s={30} c={CORAL} />
        <Pill t={t} at={biases} cx={780} cy={1150} text="BIASES" s={30} c={CORAL} />
        <Pill t={t} at={params} cx={CX} cy={1270} text="= PARAMETERS" s={42} c={COBALT} />
        {dialEdges.map(([c0, i0, c1, i1], k) => {
          const a = NP2[c0][i0], b = NP2[c1][i1];
          const ang = -90 + k * 47 + (t > turns ? Math.sin((t - turns) * 2.4 + k) * 110 : 0);
          return <Dial key={k} x={lerp(a[0], b[0], 0.5)} y={lerp(a[1], b[1], 0.5)} r={26} ang={ang} o={clamp(prog(t, dials + k * 0.07, dials + k * 0.07 + 0.3))} />;
        })}
        <RT t={t} at={dials} x={CX} y={1400} s={50}>{mk("like *dials* that turn")}</RT>
        <RT t={t} at={turns + 0.2} x={CX} y={1475} s={40} c={DIM} wt={600}>{"as the network learns"}</RT>
      </Svg>
    </Scene>
  );
};
void LC; void LT; void Arrow;
