import React from "react";
import { CARD, COBALT, CORAL, DIM, GOOD, INK, LC, LT, PS, T, clamp, eio, lerp, prog, w } from "./common";
import { FONT } from "./fonts";
import { Arrow, CX, Card, Check, Chip, Cross, Draw, Heads, MiniNet, Pill, Pop, RT, Scene, Svg, Tags, Vec, chipW, mk, pulse } from "./Parts";

const SENT = ["the", "sun", "rises", "in", "the"];
const IDS = ["262", "5310", "12401", "287", "262"];
const XS5 = [150, 345, 540, 735, 930];

/* =============== S3: networks need numbers -> tokens + IDs (p03) =============== */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const P = "p03";
  const net = w(P, "network"), und = w(P, "understands"), nums = w(P, "numbers"), not = w(P, "not"), text0 = w(P, "text", 0);
  const so = w(P, "So"), tokz = w(P, "tokenizer"), cuts = w(P, "cuts"), small = w(P, "small"), tokens = w(P, "tokens"), each = w(P, "each"), id = w(P, "ID");
  const aOut = so - 0.1;
  const ws_ = SENT.map((s) => chipW(s, 46));
  const gap = 18, total = ws_.reduce((a, b) => a + b, 0) + gap * 4;
  let c0 = CX - total / 2;
  const xs = ws_.map((wd) => { const x = c0 + wd / 2; c0 += wd + gap; return x; });
  const cut = eio(prog(t, cuts, cuts + 0.7));
  return (
    <Scene t={t} from={T.s3[0]} to={T.s3[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "PROBLEM", at: PS.p03, k: "p" }, { text: "SOLUTION", at: so, k: "s" }]} />
        <Heads t={t} s={72} items={[{ text: "Networks need *numbers*", at: net - 0.2 }, { text: "Text becomes *tokens*", at: so }]} />
        {/* A: numbers go in, text does not */}
        <Pop t={t} at={net} x={790} y={830} out={aOut} d={0.4}>
          <Card w={340} h={330} stroke={COBALT} sw={7} />
          <MiniNet cx={0} cy={0} sc={0.85} nodeR={15} />
        </Pop>
        <Pop t={t} at={nums - 0.2} x={220} y={680} out={aOut}>
          <Card w={270} h={110} stroke={COBALT} />
          <text x={0} y={16} fontFamily={FONT} fontWeight={800} fontSize={46} fill={COBALT} textAnchor="middle">0.2 0.9</text>
        </Pop>
        <Arrow t={t} at={nums} x1={365} y1={700} x2={612} y2={770} c={COBALT} out={aOut} />
        <Pop t={t} at={nums + 0.4} x={480} y={660} out={aOut} d={0.3}><Check x={0} y={0} r={30} /></Pop>
        <Pop t={t} at={not - 0.1} x={220} y={990} out={aOut}>
          <Card w={270} h={110} stroke={CORAL} />
          <text x={0} y={18} fontFamily={FONT} fontWeight={800} fontSize={52} fill={INK} textAnchor="middle">Hello</text>
        </Pop>
        <Arrow t={t} at={text0 - 0.1} x1={365} y1={975} x2={600} y2={905} c={CORAL} dash="18 14" out={aOut} />
        <Pop t={t} at={text0 + 0.2} x={480} y={1010} out={aOut} d={0.3}><Cross x={0} y={0} r={30} /></Pop>
        <RT t={t} at={und} x={CX} y={1260} s={48} out={aOut}>{mk("it only reads *numbers*, not text")}</RT>
        {/* B: the tokenizer cuts the sentence into tokens, each gets an ID */}
        <Pop t={t} at={so} x={CX} y={560}>
          <Card w={940} h={120} sw={6} />
          {SENT.map((wd, i) => <text key={i} x={(xs[i] - CX) * 0.78} y={22} fontFamily={FONT} fontWeight={800} fontSize={58} fill={INK} textAnchor="middle" opacity={1 - 0.6 * prog(t, cuts, cuts + 0.2)}>{wd}</text>)}
        </Pop>
        <Pop t={t} at={tokz} x={CX} y={745}>
          <rect x={-220} y={-46} width={440} height={92} rx={46} fill={CORAL} stroke={INK} strokeWidth={6} />
          <text x={0} y={16} fontFamily={FONT} fontWeight={800} fontSize={44} fill="#fff" textAnchor="middle" letterSpacing={2}>TOKENIZER</text>
        </Pop>
        {t >= cuts ? SENT.map((s, i) => {
          const sx = CX + (xs[i] - CX) * 0.78;
          return (
            <g key={i} transform={`translate(${lerp(sx, xs[i], cut)} ${lerp(560, 935, cut)})`}>
              <rect x={-ws_[i] / 2} y={-44} width={ws_[i]} height={88} rx={28} fill={COBALT} stroke={INK} strokeWidth={5} opacity={clamp(cut * 3)} />
              <text x={0} y={16} fontFamily={FONT} fontWeight={800} fontSize={46} fill={cut > 0.3 ? "#fff" : INK} textAnchor="middle">{s}</text>
            </g>
          );
        }) : null}
        {[0, 1, 2, 3].map((i) => <Draw key={i} t={t} at={cuts - 0.05} dur={0.25} d={`M${CX + (xs[i] + ws_[i] / 2 + gap / 2 - CX) * 0.78} 505 V615`} c={CORAL} sw={6} />)}
        <Pill t={t} at={tokens} cx={CX} cy={1040} text="TOKENS" s={34} c={CORAL} out={each - 0.1} />
        {SENT.map((s, i) => <Arrow key={`a${i}`} t={t} at={each + i * 0.08} x1={xs[i]} y1={985} x2={xs[i]} y2={1030} c={INK} sw={7} dur={0.2} />)}
        {IDS.map((v, i) => (
          <Pop key={`i${i}`} t={t} at={each + 0.1 + i * 0.08} x={xs[i]} y={1078} d={0.3}>
            <rect x={-ws_[i] / 2} y={-38} width={ws_[i]} height={76} rx={20} fill={LC} stroke={CORAL} strokeWidth={5} />
            <text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill={INK} textAnchor="middle">{v}</text>
          </Pop>
        ))}
        <RT t={t} at={id} x={CX} y={1175} s={36} c={DIM} wt={600}>{"each token gets an ID number"}</RT>
        {/* a word can also be cut into parts */}
        <RT t={t} at={small} x={CX} y={1300} s={32} c={DIM} wt={600} ls={2}>{"LONG WORDS SPLIT TOO"}</RT>
        <Chip t={t} at={small} cx={250} cy={1390} text="playing" s={42} fill={LT} tc={INK} />
        <Arrow t={t} at={small + 0.3} x1={400} y1={1390} x2={530} y2={1390} c={INK} sw={8} dur={0.25} />
        <Chip t={t} at={small + 0.5} cx={650} cy={1390} text="play" s={42} fill={COBALT} />
        <Chip t={t} at={small + 0.65} cx={830} cy={1390} text="ing" s={42} fill={COBALT} />
      </Svg>
    </Scene>
  );
};

/* =============== S4: ID is a label -> embedding map; order -> position (p04) =============== */
const WORDS3: [string, string, number[], number, number][] = [
  ["cat", "3797", [0.8, 0.1, 0.9], 0.2, 0.75], ["car", "3798", [-0.6, 0.7, 0.2], 0.82, 0.2], ["kitten", "9012", [0.7, 0.2, 0.8], 0.3, 0.62],
];
const mapPt = (x: number, y: number): [number, number] => [280 + x * 520, 1440 - y * 330];
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const P = "p04";
  const id = w(P, "ID"), label = w(P, "label"), so = w(P, "So"), emb = w(P, "embedding"), list = w(P, "list"), map = w(P, "map"), similar = w(P, "similar"), close = w(P, "close");
  const and = w(P, "And"), not = w(P, "not"), we = w(P, "we"), pos = w(P, "position");
  const aOut = and - 0.1;
  const morph = eio(prog(t, emb - 0.1, emb + 0.5));
  const rows = [640, 770, 900];
  return (
    <Scene t={t} from={T.s4[0]} to={T.s4[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "PROBLEM", at: PS.p04, k: "p" }, { text: "SOLUTION", at: so, k: "s" }, { text: "PROBLEM", at: and, k: "p" }, { text: "SOLUTION", at: we, k: "s" }]} />
        <Heads t={t} s={74} items={[{ text: "An ID is just a *label*", at: PS.p04 }, { text: "Make an *embedding*", at: so }, { text: "Word order *matters*", at: and }, { text: "Add *position*", at: we }]} />
        {/* A: words with IDs */}
        {WORDS3.map(([wd, idv, vec], i) => (
          <React.Fragment key={wd}>
            <Chip t={t} at={PS.p04 + 0.1 + i * 0.12} cx={230} cy={rows[i]} text={wd} s={44} wd={220} fill={i === 1 ? LT : COBALT} tc={i === 1 ? INK : "#fff"} out={aOut} />
            <Arrow t={t} at={id + i * 0.1} x1={355} y1={rows[i]} x2={440} y2={rows[i]} c={INK} sw={7} dur={0.2} out={aOut} />
            {morph < 1 ? (
              <Pop t={t} at={id + 0.1 + i * 0.1} x={600} y={rows[i]} out={aOut} d={0.3}>
                <g opacity={1 - morph}>
                  <rect x={-130} y={-40} width={260} height={80} rx={22} fill={LC} stroke={label < t && i < 2 ? CORAL : INK} strokeWidth={label < t && i < 2 ? 7 : 5} />
                  <text x={0} y={14} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK} textAnchor="middle">ID {idv}</text>
                </g>
              </Pop>
            ) : null}
            {morph > 0 ? vec.map((v, k) => (
              <Pop key={k} t={t} at={emb + k * 0.06 + i * 0.1} x={500 + k * 104} y={rows[i]} out={aOut} d={0.25}>
                <rect x={-48} y={-38} width={96} height={76} rx={16} fill={v >= 0 ? LT : LC} stroke={INK} strokeWidth={4} />
                <text x={0} y={12} fontFamily={FONT} fontWeight={800} fontSize={32} fill={INK} textAnchor="middle">{v.toFixed(1)}</text>
              </Pop>
            )) : null}
          </React.Fragment>
        ))}
        <RT t={t} at={label} x={CX} y={1040} s={42} out={so - 0.1}>{mk("cat and car: close numbers, *unrelated words*")}</RT>
        <RT t={t} at={label + 0.2} x={CX} y={1100} s={34} c={DIM} wt={600} out={so - 0.1}>{"the number holds no meaning"}</RT>
        <RT t={t} at={list} x={604} y={560} s={30} c={DIM} wt={600} ls={2} out={aOut}>{"A LIST OF NUMBERS"}</RT>
        {/* the meaning map */}
        <Pop t={t} at={map - 0.1} x={CX} y={1275} out={aOut} d={0.4}>
          <Card w={760} h={420} sw={6} />
          {[0, 1, 2, 3].map((k) => <line key={k} x1={-340 + k * 226} y1={-190} x2={-340 + k * 226} y2={190} stroke={LT} strokeWidth={3} />)}
          {[0, 1, 2].map((k) => <line key={`h${k}`} x1={-360} y1={-140 + k * 140} x2={360} y2={-140 + k * 140} stroke={LT} strokeWidth={3} />)}
          <text x={-355} y={-160} fontFamily={FONT} fontWeight={800} fontSize={24} fill={DIM} letterSpacing={3}>MEANING MAP</text>
        </Pop>
        {WORDS3.map(([wd, , , mx, my], i) => {
          const [px, py] = mapPt(mx, my);
          return (
            <Pop key={`m${wd}`} t={t} at={map + i * 0.2} x={px} y={py} out={aOut} d={0.35}>
              <circle r={20} fill={i === 1 ? CORAL : COBALT} stroke={INK} strokeWidth={5} />
              <text x={i === 2 ? 34 : 0} y={i === 2 ? 12 : -32} fontFamily={FONT} fontWeight={800} fontSize={32} fill={INK} textAnchor={i === 2 ? "start" : "middle"}>{wd}</text>
            </Pop>
          );
        })}
        <Pop t={t} at={similar} x={mapPt(0.25, 0.68)[0]} y={mapPt(0.25, 0.68)[1]} out={aOut} d={0.45}>
          <ellipse rx={150} ry={95} fill="none" stroke={GOOD} strokeWidth={6} strokeDasharray="16 12" />
        </Pop>
        <Pill t={t} at={close} cx={mapPt(0.25, 0.68)[0] + 40} cy={mapPt(0.25, 0.68)[1] + 135} text="similar = close" s={26} c={GOOD} out={aOut} />
        {/* B: word order */}
        {[["dog", "bites", "man"], ["man", "bites", "dog"]].map((row, r) => row.map((wd, i) => (
          <React.Fragment key={`${r}${i}`}>
            <Chip t={t} at={w(P, wd, r === 0 ? 0 : 1) - 0.1} cx={[300, 540, 780][i]} cy={r ? 1010 : 720} text={wd} s={48} wd={210} fill={wd === "dog" ? COBALT : wd === "man" ? CORAL : LT} tc={wd === "bites" ? INK : "#fff"} />
            <Pop t={t} at={pos + (r * 3 + i) * 0.08} x={[300, 540, 780][i]} y={(r ? 1010 : 720) - 82} d={0.3}>
              <circle r={28} fill={INK} /><text x={0} y={11} fontFamily={FONT} fontWeight={800} fontSize={30} fill="#fff" textAnchor="middle">{i + 1}</text>
            </Pop>
          </React.Fragment>
        )))}
        <Pop t={t} at={not} x={CX} y={865} d={0.35}>
          <circle r={44} fill={CORAL} stroke={INK} strokeWidth={5} />
          <path d="M-22 -10 H22 M-22 12 H22 M-10 26 L10 -26" stroke="#fff" strokeWidth={8} strokeLinecap="round" fill="none" />
        </Pop>
        <RT t={t} at={w(P, "man", 1)} x={950} y={735} s={30} c={DIM} wt={600} anchor="middle">{""}</RT>
        <Heads t={t} y={1240} s={44} items={[{ text: "same words, *different meaning*", at: not }, { text: "now each word knows its *place*", at: pos + 0.2 }]} />
      </Svg>
    </Scene>
  );
};

/* =============== S5: context -> self-attention -> feed forward -> one block (p05) =============== */
const ROW1 = ["walk", "by", "the", "river", "bank"], ROW2 = ["money", "in", "the", "bank", "account"];
const Y1 = 720, Y2 = 1080;
const arc = (x1: number, x2: number, y: number, h: number) => `M${x1} ${y - 40} C ${x1} ${y - 40 - h} ${x2} ${y - 40 - h} ${x2} ${y - 40}`;
const MiniVec: React.FC<{ vals: string[]; fills: string[] }> = ({ vals, fills }) => (
  <g>{vals.map((v, k) => <g key={k} transform={`translate(${(k - 1) * 58} 0)`}><rect x={-27} y={-24} width={54} height={48} rx={10} fill={fills[k]} stroke={INK} strokeWidth={4} /><text x={0} y={9} fontFamily={FONT} fontWeight={800} fontSize={22} fill={INK} textAnchor="middle">{v}</text></g>)}</g>
);
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const P = "p05";
  const knows = w(P, "knows"), context = w(P, "context"), bank0 = w(P, "Bank"), river = w(P, "river"), account = w(P, "account");
  const so = w(P, "So"), look = w(P, "look"), earlier = w(P, "earlier"), pick = w(P, "pick");
  const then = w(P, "Then"), ff = w(P, "feed"), neurons = w(P, "neurons"), refines = w(P, "refines"), together = w(P, "Together"), these = w(P, "these"), make = w(P, "make"), tr = w(P, "Transformer");
  const abOut = then - 0.1, cOut = together - 0.1;
  const upd = prog(t, pick, pick + 0.6);
  const b1 = XS5[4], b2 = XS5[3];
  return (
    <Scene t={t} from={T.s5[0]} to={T.s5[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "PROBLEM", at: PS.p05, k: "p" }, { text: "SOLUTION", at: so, k: "s" }, { text: "TRANSFORMER BLOCK", at: together }]} />
        <Heads t={t} s={76} items={[{ text: "No *context* yet", at: PS.p05 }, { text: "Self *attention*", at: so }, { text: "Feed *forward*", at: then }, { text: "One Transformer *block*", at: together }]} />
        {/* A + B: two sentences with the same word */}
        {ROW1.map((s, i) => <Chip key={`r1${i}`} t={t} at={PS.p05 + 0.15 + i * 0.06} cx={XS5[i]} cy={Y1} text={s} s={36} wd={172} fill={i === 4 && t > bank0 ? CORAL : COBALT} out={abOut} />)}
        {ROW2.map((s, i) => <Chip key={`r2${i}`} t={t} at={PS.p05 + 0.4 + i * 0.06} cx={XS5[i]} cy={Y2} text={s} s={36} wd={172} fill={i === 3 && t > bank0 ? CORAL : COBALT} out={abOut} />)}
        {/* same numbers for "bank" in both */}
        {[[b1, Y1], [b2, Y2]].map(([x, y], r) => (
          <Pop key={`v${r}`} t={t} at={knows + r * 0.15} x={x} y={y + 92} out={abOut} d={0.3}>
            <g transform="scale(1.2)"><MiniVec vals={upd > 0.5 ? (r ? ["0.1", "0.3", "0.9"] : ["0.9", "0.2", "0.1"]) : ["0.4", "0.7", "0.1"]} fills={upd > 0.5 ? (r ? [LT, LT, LC] : [LC, LT, LT]) : [LT, LT, LT]} /></g>
          </Pop>
        ))}
        {[[b1, Y1], [b2, Y2]].map(([x, y], r) => (
          <Pop key={`q${r}`} t={t} at={context + r * 0.1} x={x + 70} y={y - 62} out={pick} d={0.3}>
            <circle r={24} fill={CORAL} stroke={INK} strokeWidth={4} /><text x={0} y={10} fontFamily={FONT} fontWeight={800} fontSize={30} fill="#fff" textAnchor="middle">?</text>
          </Pop>
        ))}
        <Pill t={t} at={river} cx={b1 - 30} cy={Y1 + 170} text="river side" s={28} c={LT} tc={INK} out={abOut} />
        <Pill t={t} at={account} cx={b2} cy={Y2 + 170} text="money place" s={28} c={LT} tc={INK} out={abOut} />
        {upd > 0 && t < abOut + 0.3 ? <g opacity={upd * (1 - prog(t, abOut, abOut + 0.25))}><Check x={b1 - 30 - 150} y={Y1 + 170} r={22} p={upd} /><Check x={b2 - 160} y={Y2 + 170} r={22} p={upd} /></g> : null}
        {/* attention arcs: bank looks back at earlier words */}
        {([[3, 300, 16], [2, 420, 5], [0, 560, 7]] as [number, number, number][]).map(([j, h, sw], n) => (
          <Draw key={`a${j}`} t={t} at={look + n * 0.14} dur={0.45} d={arc(b1, XS5[j], Y1, h * 0.55)} c={CORAL} sw={sw} out={abOut} head={{ x: XS5[j], y: Y1 - 42, a: 90 }} />
        ))}
        {([[0, 300, 16], [1, 200, 5], [2, 120, 5]] as [number, number, number][]).map(([j, h, sw], n) => (
          <Draw key={`b${j}`} t={t} at={look + 0.35 + n * 0.14} dur={0.45} d={arc(b2, XS5[j], Y2, h * 0.55)} c={CORAL} sw={sw} out={abOut} head={{ x: XS5[j], y: Y2 - 42, a: 90 }} />
        ))}
        <Heads t={t} y={1420} s={42} end={abOut} items={[
          { text: "same word, *same numbers*", at: knows },
          { text: "but *different meanings*", at: context },
          { text: "it looks at *earlier words*", at: look },
          { text: "and picks up the *meaning it needs*", at: pick },
        ]} />
        {/* C: feed forward = a small network of neurons */}
        <Vec t={t} at={then} x={140} y={850} vals={[0.9, 0.2, 0.1]} cw={130} ch={60} s={30} out={cOut} stag={0.05} />
        <RT t={t} at={then} x={140} y={790} s={26} c={DIM} wt={600} ls={2} out={cOut}>{"BANK"}</RT>
        <Arrow t={t} at={then + 0.3} x1={215} y1={912} x2={300} y2={912} c={INK} sw={8} dur={0.3} out={cOut} />
        <Pop t={t} at={w(P, "small") - 0.1} x={515} y={912} out={cOut} d={0.4}>
          <Card w={370} h={330} stroke={COBALT} sw={7} />
          <MiniNet cx={0} cy={0} sc={0.95} wave={t > ff ? ((t - ff) * 0.5) % 1 : undefined} nodeR={15} />
        </Pop>
        <Pill t={t} at={ff} cx={515} cy={1150} text="FEED FORWARD" s={32} c={COBALT} out={cOut} />
        <RT t={t} at={neurons - 0.2} x={515} y={1250} s={36} c={DIM} wt={600} out={cOut}>{"the same neurons from step 1"}</RT>
        <Arrow t={t} at={refines - 0.2} x1={712} y1={912} x2={792} y2={912} c={INK} sw={8} dur={0.3} out={cOut} />
        <Vec t={t} at={refines} x={925} y={850} vals={[0.8, 0.4, 0.0]} cw={130} ch={60} s={30} out={cOut} stag={0.05} ring={COBALT} />
        <RT t={t} at={refines + 0.1} x={925} y={790} s={26} c={COBALT} wt={800} ls={2} out={cOut}>{"REFINED"}</RT>
        {/* D: these two steps = one Transformer block */}
        <Pop t={t} at={together} x={CX} y={900} d={0.45}>
          <rect x={-320} y={-330} width={640} height={660} rx={50} fill={CARD} fillOpacity={0.6} stroke={COBALT} strokeWidth={7} strokeDasharray="22 14" />
        </Pop>
        <Pop t={t} at={these} x={CX} y={1050}>
          <rect x={-230} y={-70} width={460} height={140} rx={40} fill={CORAL} stroke={INK} strokeWidth={6} />
          <text x={0} y={16} fontFamily={FONT} fontWeight={800} fontSize={46} fill="#fff" textAnchor="middle">Self attention</text>
        </Pop>
        <Arrow t={t} at={these + 0.3} x1={CX} y1={975} x2={CX} y2={905} c={INK} sw={8} dur={0.25} />
        <Pop t={t} at={make} x={CX} y={830}>
          <rect x={-230} y={-70} width={460} height={140} rx={40} fill={COBALT} stroke={INK} strokeWidth={6} />
          <text x={0} y={16} fontFamily={FONT} fontWeight={800} fontSize={46} fill="#fff" textAnchor="middle">Feed forward</text>
        </Pop>
        <Arrow t={t} at={these} x1={CX} y1={1300} x2={CX} y2={1128} c={INK} sw={8} dur={0.3} />
        <RT t={t} at={these} x={CX} y={1350} s={30} c={DIM} wt={600} ls={2}>{"TOKENS IN"}</RT>
        <Arrow t={t} at={make + 0.3} x1={CX} y1={755} x2={CX} y2={600} c={INK} sw={8} dur={0.3} />
        <Pill t={t} at={tr} cx={CX} cy={1460} text="= ONE TRANSFORMER BLOCK" s={36} c={COBALT} />
      </Svg>
    </Scene>
  );
};
void clamp; void pulse; void GOOD; void Cross;
