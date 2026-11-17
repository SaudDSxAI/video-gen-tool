import React from "react";
import { CARD, COBALT, CORAL, DIM, GOOD, INK, LC, LT, PS, T, clamp, eio, lerp, prog, w } from "./common";
import { FONT } from "./fonts";
import { Arrow, CX, Card, Check, Chip, Cross, Dial, Doc, Draw, Heads, MiniNet, Pill, Pop, RT, Scene, Svg, Tags, chipW, pulse } from "./Parts";

const SENT = ["the", "sun", "rises", "in", "the"];

/** one Transformer block, drawn small: attention (coral) + feed forward (cobalt) */
const Block: React.FC<{ w?: number; h?: number; label?: boolean }> = ({ w: bw = 560, h: bh = 110, label = true }) => (
  <g>
    <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={28} fill={CARD} stroke={INK} strokeWidth={6} />
    <rect x={-bw / 2 + 18} y={-bh / 2 + 16} width={bw / 2 - 27} height={bh - 32} rx={18} fill={CORAL} stroke={INK} strokeWidth={4} />
    <rect x={9} y={-bh / 2 + 16} width={bw / 2 - 27} height={bh - 32} rx={18} fill={COBALT} stroke={INK} strokeWidth={4} />
    {label ? <>
      <text x={-bw / 4 + 4} y={10} fontFamily={FONT} fontWeight={800} fontSize={28} fill="#fff" textAnchor="middle">attention</text>
      <text x={bw / 4 - 4} y={10} fontFamily={FONT} fontWeight={800} fontSize={28} fill="#fff" textAnchor="middle">feed forward</text>
    </> : null}
  </g>
);

/* =============== S6: stack blocks, residual, normalization (p06) =============== */
const BY = [1300, 1150, 1000, 850];
const BX = 470;
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const P = "p06";
  const stack = w(P, "stack"), each = w(P, "each"), resid = w(P, "Residual"), stop = w(P, "stop"), orig = w(P, "original"), lost = w(P, "lost");
  const norm = w(P, "normalization"), keeps = w(P, "keeps"), stable = w(P, "stable");
  // a dot that tries to go straight up and fades (the problem)
  const u1 = prog(t, resid, resid + 0.8);
  // a dot that rides the residual path and stays bright
  const u2 = prog(t, orig - 0.2, lost + 0.2);
  const wild = [180, 24, 150, 8, 165], calm = [80, 88, 74, 84, 78];
  const settle = eio(prog(t, keeps, stable + 0.2));
  return (
    <Scene t={t} from={T.s6[0]} to={T.s6[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "GO DEEPER", at: PS.p06 }, { text: "KEEP IT STABLE", at: resid }]} />
        <Heads t={t} s={76} items={[{ text: "Stack many *blocks*", at: PS.p06 }, { text: "Don't lose the *input*", at: resid }, { text: "Keep numbers *stable*", at: norm }]} />
        {SENT.map((s, i) => <Chip key={i} t={t} at={PS.p06 + 0.1 + i * 0.05} cx={BX - 240 + i * 120} cy={1440} text={s} s={26} wd={108} fill={COBALT} />)}
        <Arrow t={t} at={stack} x1={BX} y1={1405} x2={BX} y2={1362} c={INK} sw={7} dur={0.2} />
        {BY.map((y, k) => (
          <Pop key={k} t={t} at={stack + k * 0.3} x={BX} y={y} d={0.35} rise={30}><Block /></Pop>
        ))}
        {BY.slice(0, 3).map((y, k) => <Arrow key={`c${k}`} t={t} at={stack + 0.2 + k * 0.3} x1={BX} y1={y - 57} x2={BX} y2={y - 93} c={INK} sw={6} dur={0.15} head={false} />)}
        {/* understanding grows block by block */}
        <RT t={t} at={each} x={905} y={770} s={22} c={DIM} wt={800} ls={2}>{"UNDERSTANDING"}</RT>
        {BY.map((y, k) => {
          const f = eio(prog(t, each + 0.3 + k * 0.35, each + 0.7 + k * 0.35));
          return (
            <Pop key={`u${k}`} t={t} at={each + k * 0.12} x={905} y={y} d={0.25}>
              <rect x={-75} y={-16} width={150} height={32} rx={16} fill={LT} stroke={INK} strokeWidth={4} />
              <rect x={-75} y={-16} width={Math.max(24, 150 * f * (k + 1) / 4)} height={32} rx={16} fill={GOOD} stroke={INK} strokeWidth={4} />
            </Pop>
          );
        })}
        {/* problem: going straight through, the original fades */}
        {u1 > 0 && u1 < 1 ? <circle cx={BX} cy={lerp(1380, 780, u1)} r={18} fill={CORAL} stroke={INK} strokeWidth={4} opacity={1 - u1 * 0.9} /> : null}
        {/* residual paths around each block */}
        {BY.map((y, k) => (
          <Draw key={`r${k}`} t={t} at={stop + k * 0.15} dur={0.4} d={`M${BX - 200} ${y + 70} C ${BX - 330} ${y + 60} ${BX - 330} ${y - 60} ${BX - 200} ${y - 70}`} c={CORAL} sw={8} head={{ x: BX - 200, y: y - 70, a: -10 }} />
        ))}
        {u2 > 0 && u2 < 1 ? (() => {
          const seg = Math.min(3, Math.floor(u2 * 4)), f = u2 * 4 - seg, y = BY[seg];
          const x = BX - 200 - Math.sin(f * Math.PI) * 95;
          return <circle cx={x} cy={lerp(y + 70, y - 70, f)} r={18} fill={CORAL} stroke={INK} strokeWidth={4} />;
        })() : null}
        <RT t={t} at={orig} x={240} y={1505} s={32} c={CORAL} wt={800}>{"original input kept"}</RT>
        {/* normalization: wild numbers -> steady numbers */}
        <Pill t={t} at={norm} cx={BX} cy={455} text="NORMALIZATION" s={26} c={LT} tc={COBALT} />
        {wild.map((h0, i) => {
          const h = lerp(h0 + Math.sin(t * 13 + i * 2) * 20 * (1 - settle), calm[i], settle);
          return (
            <Pop key={`n${i}`} t={t} at={norm + i * 0.05} x={BX - 160 + i * 80} y={760} d={0.25}>
              <rect x={-26} y={-h} width={52} height={h} rx={10} fill={settle > 0.8 ? GOOD : CORAL} stroke={INK} strokeWidth={4} />
            </Pop>
          );
        })}
        {settle > 0.85 ? <Check x={BX + 260} y={690} r={28} p={prog(t, stable, stable + 0.3)} /> : null}
      </Svg>
    </Scene>
  );
};

/* =============== S7: output layer, the job, random guesses (p07) =============== */
const BAR_LABELS = ["east", "morning", "west", "banana"];
const GOOD_V = [0.9, 0.55, 0.35, 0.06];
const FLAT_V = [0.5, 0.62, 0.45, 0.58];
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const P = "p07";
  const outl = w(P, "output"), scores = w(P, "scores"), thats = w(P, "That's"), pred = w(P, "predicting"), but = w(P, "But"), dials = w(P, "dials"), random = w(P, "random"), needs = w(P, "needs"), train = w(P, "training");
  const m = eio(prog(t, random - 0.05, random + 0.3));
  const amp = m * (1 - prog(t, random + 0.3, random + 1.6));
  const by = [1220, 1080, 940];
  const toks = [...SENT, "?"];
  const tw_ = toks.map((s) => (s === "?" ? 90 : chipW(s, 32, 22)));
  const gap = 12, tot = tw_.reduce((a, b) => a + b, 0) + gap * 5;
  let c0 = CX - tot / 2;
  const txs = tw_.map((wd) => { const x = c0 + wd / 2; c0 += wd + gap; return x; });
  const q = pulse(t, pred, 0.8);
  return (
    <Scene t={t} from={T.s7[0]} to={T.s7[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "THE OUTPUT", at: PS.p07 }, { text: "PROBLEM", at: but, k: "p" }]} />
        <Heads t={t} s={74} items={[{ text: "Score every next *word*", at: PS.p07 }, { text: "Predict what's *next*", at: thats }, { text: "Random *guesses*", at: but }, { text: "It needs *training*", at: needs }]} />
        {toks.map((s, i) => s === "?" ? (
          <Pop key={i} t={t} at={PS.p07 + 0.4} x={txs[i]} y={1400} d={0.3}>
            <rect x={-45 - q * 8} y={-34 - q * 6} width={90 + q * 16} height={68 + q * 12} rx={20} fill={LC} stroke={CORAL} strokeWidth={6} strokeDasharray="12 8" />
            <text x={0} y={14} fontFamily={FONT} fontWeight={800} fontSize={42} fill={CORAL} textAnchor="middle">?</text>
          </Pop>
        ) : <Chip key={i} t={t} at={PS.p07 + 0.1 + i * 0.05} cx={txs[i]} cy={1400} text={s} s={32} wd={tw_[i]} fill={COBALT} />)}
        <Arrow t={t} at={PS.p07 + 0.3} x1={CX} y1={1362} x2={CX} y2={1282} c={INK} sw={7} dur={0.2} />
        {by.map((y, k) => (
          <Pop key={k} t={t} at={PS.p07 + 0.2 + k * 0.15} x={CX} y={y} d={0.3}>
            <Block w={560} h={100} />
            {t > dials ? <Dial x={340} y={0} r={26} ang={(t - dials) * (200 + k * 90) + k * 70} o={clamp(prog(t, dials + k * 0.1, dials + k * 0.1 + 0.3))} /> : null}
          </Pop>
        ))}
        {[1135, 995].map((y, k) => <Arrow key={k} t={t} at={PS.p07 + 0.4 + k * 0.15} x1={CX} y1={y + 32} x2={CX} y2={y - 22} c={INK} sw={6} dur={0.15} head={false} />)}
        <Arrow t={t} at={outl} x1={CX} y1={888} x2={CX} y2={852} c={INK} sw={8} dur={0.2} head={false} />
        <Pop t={t} at={outl - 0.1} x={CX} y={805} d={0.4}>
          <rect x={-350} y={-44} width={700} height={88} rx={44} fill={LT} stroke={INK} strokeWidth={6} />
          <text x={0} y={14} fontFamily={FONT} fontWeight={800} fontSize={40} fill={COBALT} textAnchor="middle" letterSpacing={2}>OUTPUT LAYER</text>
        </Pop>
        {BAR_LABELS.map((lb, i) => {
          const y = 480 + i * 66;
          const at = scores + i * 0.15;
          const grow = eio(prog(t, at + 0.1, at + 0.7));
          const jit = Math.sin(t * 11 + i * 2.3) * 0.22 * amp;
          const v = clamp(lerp(GOOD_V[i], FLAT_V[i], m) + jit);
          return (
            <Pop key={lb} t={t} at={at} x={0} y={y} d={0.3}>
              <text x={150} y={13} fontFamily={FONT} fontWeight={800} fontSize={38} fill={INK}>{lb}</text>
              <rect x={380} y={-20} width={560} height={40} rx={20} fill={LT} stroke={INK} strokeWidth={4} />
              <rect x={380} y={-20} width={Math.max(24, 560 * v * grow)} height={40} rx={20} fill={m > 0.5 && i === 3 ? CORAL : COBALT} stroke={INK} strokeWidth={4} />
            </Pop>
          );
        })}
        <Pill t={t} at={random} cx={850} cy={418} text="RANDOM DIALS" s={24} c={CORAL} out={needs - 0.1} />
        <RT t={t} at={dials} x={940} y={1310} s={24} c={CORAL} wt={800} anchor="end" out={needs - 0.1}>{"random dials"}</RT>
        <Pill t={t} at={train - 0.1} cx={CX} cy={1505} text="TRAIN IT" s={44} c={CORAL} />
      </Svg>
    </Scene>
  );
};

/* =============== S8: the data (p08) =============== */
const BAD = [1, 4, 9], DUP = [7, 11], KEEP = [0, 2, 3, 5, 6, 8, 10];
const gpos = (i: number): [number, number] => [165 + (i % 4) * 250, 650 + Math.floor(i / 4) * 235];
const IDV = ["262", "5310", "12401", "287", "9033", "41", "7788", "1203", "305", "66", "18211", "452"];
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const P = "p08";
  const collect = w(P, "collect"), clean = w(P, "clean"), turn = w(P, "turn"), tokens = w(P, "tokens");
  const mv = eio(prog(t, turn, turn + 0.6));
  return (
    <Scene t={t} from={T.s8[0]} to={T.s8[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "TRAINING DATA", at: PS.p08 }]} />
        <Heads t={t} s={78} items={[{ text: "Collect huge *text*", at: PS.p08 }, { text: "*Clean* it", at: clean }, { text: "Turn it into *tokens*", at: turn }]} />
        {Array.from({ length: 12 }).map((_, i) => {
          const [gx, gy] = gpos(i);
          const at = collect + i * 0.08;
          if (t < at) return null;
          const isBad = BAD.includes(i), isDup = DUP.includes(i), keepIdx = KEEP.indexOf(i);
          const mark = isBad || isDup ? clamp(prog(t, clean, clean + 0.2)) : 0;
          const fall = isBad || isDup ? eio(prog(t, clean + 0.35, clean + 0.8)) : 0;
          let x = gx, y = gy, sc = 1.35;
          if (keepIdx >= 0) { x = lerp(gx, 540 + (keepIdx - 3) * 135, mv); y = lerp(gy, 760, mv); sc = lerp(1.35, 0.95, mv); }
          const p = eio(prog(t, at, at + 0.3));
          return (
            <g key={i} opacity={(1 - fall) * p} transform={`translate(${x} ${y + fall * 200 - (1 - p) * 120}) rotate(${fall * (i % 2 ? 24 : -24)}) scale(${sc})`}>
              <Doc x={0} y={0} tint={isBad && mark > 0 ? LC : CARD} bar={isDup && mark > 0 ? COBALT : "#C9D2EE"} />
              {isBad && mark > 0 ? <Cross x={34} y={-52} r={22} p={mark} /> : null}
              {isDup && mark > 0 ? <g opacity={mark}><rect x={-40} y={-18} width={80} height={36} rx={18} fill={COBALT} stroke={INK} strokeWidth={4} /><text x={0} y={8} fontFamily={FONT} fontWeight={800} fontSize={22} fill="#fff" textAnchor="middle">COPY</text></g> : null}
              {keepIdx >= 0 && t > clean + 0.5 ? <Check x={36} y={-54} r={20} p={prog(t, clean + 0.5 + keepIdx * 0.04, clean + 0.8 + keepIdx * 0.04)} /> : null}
            </g>
          );
        })}
        <Pill t={t} at={clean} cx={320} cy={1360} text="LOW QUALITY" s={30} c={CORAL} out={turn - 0.1} />
        <Pill t={t} at={clean + 0.15} cx={760} cy={1360} text="DUPLICATES" s={30} c={COBALT} out={turn - 0.1} />
        <Arrow t={t} at={turn + 0.3} x1={CX} y1={865} x2={CX} y2={1020} c={INK} />
        {IDV.map((id, i) => (
          <Chip key={i} t={t} at={tokens - 0.3 + i * 0.04} cx={135 + (i % 6) * 162} cy={1110 + Math.floor(i / 6) * 92} text={id} s={30} wd={142} fill={LT} tc={INK} />
        ))}
      </Svg>
    </Scene>
  );
};

/* =============== S9: one training step (p09) =============== */
const Badge: React.FC<{ t: number; at: number; y: number; n: number }> = ({ t, at, y, n }) => (
  <Pop t={t} at={at} x={72} y={y} d={0.3}>
    <circle r={30} fill={COBALT} stroke={INK} strokeWidth={5} />
    <text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill="#fff" textAnchor="middle">{n}</text>
  </Pop>
);
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const P = "p09";
  const game = w(P, "guessing"), model = w(P, "model"), guesses = w(P, "guesses"), answer = w(P, "answer"), error = w(P, "error"), loss = w(P, "loss");
  const bp = w(P, "Backpropagation"), dials = w(P, "dials"), opt = w(P, "optimizer"), turns = w(P, "turns"), little = w(P, "little");
  const times = [w(P, "The", 0), w(P, "sun"), w(P, "rises"), w(P, "in"), w(P, "the", 1)];
  const ws_ = SENT.map((s) => chipW(s, 40, 26));
  const gap = 14, qW = 100, total = ws_.reduce((a, b) => a + b, 0) + qW + gap * 5;
  let c0 = CX - total / 2;
  const xs = ws_.map((wd) => { const x = c0 + wd / 2; c0 += wd + gap; return x; });
  const qx = c0 + qW / 2;
  const lossV = t < turns ? eio(prog(t, loss, loss + 0.7)) * 0.85 : lerp(0.85, 0.62, eio(prog(t, turns, little + 0.4)));
  const turn = eio(prog(t, turns, little + 0.3)) * 40;
  const blame = clamp(prog(t, dials, dials + 0.3));
  const DIALS: [number, number, number, boolean][] = [[-285, -55, -60, true], [-285, 55, 30, false], [285, -55, -120, false], [285, 55, 80, true]];
  return (
    <Scene t={t} from={T.s9[0]} to={T.s9[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "TRAINING", at: PS.p09 }]} />
        <RT t={t} at={game - 0.3} x={CX} y={340} s={86}>{"The guessing game"}</RT>
        {SENT.map((s, i) => <Chip key={i} t={t} at={times[i]} cx={xs[i]} cy={535} text={s} s={40} wd={ws_[i]} fill={COBALT} />)}
        <Pop t={t} at={times[4] + 0.3} x={qx} y={535} d={0.35}>
          <rect x={-qW / 2} y={-38} width={qW} height={76} rx={24} fill="none" stroke={CORAL} strokeWidth={6} strokeDasharray="14 10" />
          <text x={0} y={18} fontFamily={FONT} fontWeight={800} fontSize={56} fill={CORAL} textAnchor="middle">?</text>
        </Pop>
        <Arrow t={t} at={model} x1={CX} y1={592} x2={CX} y2={660} c={INK} sw={8} dur={0.3} />
        <Badge t={t} at={model} y={785} n={1} />
        <Pop t={t} at={game} x={CX} y={790} d={0.45}>
          <Card w={700} h={240} sw={7} />
          <MiniNet cx={0} cy={0} sc={0.75} wave={t > model ? ((t - model) * 0.45) % 1 : undefined} nodeR={14} />
          {DIALS.map(([x, y, a, bad], k) => (
            <g key={k}>
              {bad && blame > 0 ? <circle cx={x} cy={y} r={34 + pulse(t, dials, 0.7) * 6} fill="none" stroke={CORAL} strokeWidth={6} opacity={blame} /> : null}
              <Dial x={x} y={y} r={24} ang={a + (bad ? turn : 0)} />
            </g>
          ))}
          <text x={0} y={-90} fontFamily={FONT} fontWeight={800} fontSize={26} fill={DIM} textAnchor="middle" letterSpacing={4}>MODEL</text>
        </Pop>
        <Badge t={t} at={guesses} y={1040} n={2} />
        <Arrow t={t} at={guesses} x1={380} y1={915} x2={310} y2={985} c={INK} sw={8} dur={0.3} />
        <RT t={t} at={guesses} x={300} y={965} s={26} c={DIM} wt={600} ls={3} anchor="end" rise={6}>{"GUESS"}</RT>
        <Chip t={t} at={guesses + 0.3} cx={300} cy={1050} text="banana" s={42} fill={CORAL} wd={250} />
        <RT t={t} at={answer} x={780} y={965} s={26} c={DIM} wt={600} ls={3} rise={6}>{"ANSWER"}</RT>
        <Chip t={t} at={answer + 0.1} cx={780} cy={1050} text="east" s={42} fill={GOOD} wd={250} />
        <Pop t={t} at={answer + 0.45} x={CX} y={1050} d={0.3}>
          <path d="M-34 -12 H34 M-34 16 H34" stroke={INK} strokeWidth={9} strokeLinecap="round" fill="none" />
          <path d="M-14 36 L14 -32" stroke={CORAL} strokeWidth={9} strokeLinecap="round" />
        </Pop>
        <Badge t={t} at={error} y={1205} n={3} />
        <RT t={t} at={error} x={170} y={1160} s={30} c={DIM} wt={600} ls={4} anchor="start">{"ERROR = LOSS"}</RT>
        <Pop t={t} at={error} x={0} y={0} d={0.3}>
          <rect x={170} y={1180} width={740} height={50} rx={25} fill={LT} stroke={INK} strokeWidth={5} />
          <rect x={170} y={1180} width={Math.max(40, 740 * lossV)} height={50} rx={25} fill={CORAL} stroke={INK} strokeWidth={5} />
        </Pop>
        <Draw t={t} at={bp} dur={0.9} d="M914 1205 H990 V790 H896" c={CORAL} sw={12} head={{ x: 896, y: 790, a: 180 }} />
        <RT t={t} at={bp + 0.4} x={1042} y={1000} s={26} c={CORAL} wt={800} ls={3} rot={-90}>{"BACKPROP"}</RT>
        <RT t={t} at={dials} x={CX} y={952} s={28} c={CORAL} wt={800}>{"these dials caused it"}</RT>
        <Badge t={t} at={opt} y={1340} n={4} />
        <Pill t={t} at={opt} cx={CX} cy={1340} text="OPTIMIZER" s={36} c={COBALT} />
        <RT t={t} at={turns} x={CX} y={1450} s={44}>{"turns them a little"}</RT>
        <RT t={t} at={little + 0.2} x={CX} y={1510} s={32} c={GOOD} wt={800}>{"loss goes down"}</RT>
      </Svg>
    </Scene>
  );
};
void Draw; void GOOD;
