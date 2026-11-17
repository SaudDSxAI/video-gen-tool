import React from "react";
import { CORAL, DIM, END, INDIGO, INK, SOFT, T, W, appear, clamp, eb, eio, eo, lerp, prog, w, LV, CARD } from "./common";
import { L4, LL, L7 } from "./levels";
import { AIBox, Arrow, Bar, Flask, LatentCard, NoisyPic, Pill, PromptBox, RT, Ring, Say, Scene, Svg, Tag, phraseTimes, typedChars } from "./Parts";
import { FONT } from "./fonts";

const CX = W / 2;
const mk2 = (s: string): React.ReactNode => s.split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={CORAL}>{p}</tspan> : <tspan key={i}>{p}</tspan>));

/* =============== S4: the prompt =============== */
const ROWS: { word: string; nums: string; key: string }[] = [
  { word: "cat", nums: "0.82   -0.31   0.57   ...", key: "converts" },
  { word: "space suit", nums: "-0.44   0.90   0.15   ...", key: "converts" },
  { word: "moon", nums: "0.27   0.63   -0.78   ...", key: "converts" },
];
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const [a] = T.s4;
  const thatAt = w("p03", "That's");
  const howAt = w("p03", "How");
  const tw = phraseTimes("p03", "type", 0, 10);
  const chars = typedChars(t, tw);
  const convAt = w("p03", "converts");
  const numAt = w("p03", "numerical");
  const guideAt = w("p03", "guide");
  const lv = L4(t);
  const cardCy = 1220;
  const qOp = clamp(prog(t, howAt, howAt + 0.4)) * (1 - prog(t, thatAt - 0.1, thatAt + 0.1));
  const catAt = w("p03", "cat", 1), suitAt = w("p03", "space", 1), lunAt = w("p03", "lunar");
  return (
    <Scene t={t} from={T.s4[0]} to={T.s4[1]}>
      <NoisyPic t={t} at={a} cx={CX} cy={cardCy} cw={420} level={lv} seed={80} />
      <PromptBox t={t} at={thatAt} y={240} chars={chars} typing={t < tw[9].e + 0.6} />
      <Svg>
        <Tag t={t} at={w("p03", "prompt")} text="YOUR PROMPT" />
        <Say t={t} y={335} lines={[{ text: "One important *question*", at: a }]} out={howAt - 0.1} />
        <Say t={t} y={335} lines={[{ text: "How does it know", at: howAt }, { text: "*what to draw?*", at: w("p03", "what") }]} out={thatAt - 0.1} />
        {qOp > 0.01 ? <text x={CX} y={cardCy + 140} fontFamily={FONT} fontWeight={800} fontSize={400} fill={CORAL} textAnchor="middle" opacity={qOp * (0.85 + 0.15 * Math.sin(t * 6))}>?</text> : null}
        {ROWS.map((r, i) => {
          const yc = 535 + i * 95;
          const cAt = convAt + i * 0.2;
          const nAt = numAt + i * 0.18;
          return (
            <g key={i}>
              <Pill t={t} at={cAt} cx={220} cy={yc} text={r.word.toUpperCase()} s={34} c={INDIGO} wd={300} />
              <Arrow t={t} at={nAt - 0.15} x1={385} y1={yc} x2={470} y2={yc} sw={8} />
              {t >= nAt ? (
                <g opacity={appear(t, nAt)}>
                  <rect x={485} y={yc - 38} width={520} height={76} rx={20} fill={CARD} stroke="rgba(29,35,64,0.85)" strokeWidth={3} />
                  <text x={745} y={yc + 12} fontFamily={FONT} fontWeight={600} fontSize={34} fill={INK} textAnchor="middle" letterSpacing={1} style={{ whiteSpace: "pre" }}>{r.nums}</text>
                </g>
              ) : null}
            </g>
          );
        })}
        {[330, 540, 750].map((x, i) => <Arrow key={i} t={t} at={guideAt + i * 0.12} x1={x} y1={790} x2={x} y2={872} dash />)}
        <Pill t={t} at={w("p03", "just")} cx={CX} cy={1595} text="NOT JUST ANY IMAGE" s={32} c={INK} out={catAt - 0.15} />
        {/* callouts */}
        <Ring t={t} at={catAt} cx={CX} cy={1157} rx={100} ry={92} />
        <Ring t={t} at={suitAt} cx={CX} cy={1296} rx={118} ry={80} />
        <Ring t={t} at={lunAt} cx={CX} cy={1459} rx={170} ry={62} />
        <Arrow t={t} at={catAt} x1={284} y1={1157} x2={436} y2={1157} sw={7} />
        <Pill t={t} at={catAt} cx={210} cy={1157} text="CAT" s={38} />
        <Arrow t={t} at={suitAt} x1={752} y1={1296} x2={660} y2={1296} sw={7} />
        <Pill t={t} at={suitAt} cx={905} cy={1296} text="SPACE SUIT" s={32} />
        <Arrow t={t} at={lunAt} x1={CX} y1={1568} x2={CX} y2={1530} sw={7} />
        <Pill t={t} at={lunAt} cx={CX} cy={1600} text="LUNAR LANDSCAPE" s={30} />
      </Svg>
    </Scene>
  );
};

/* =============== S5: latent space =============== */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const [a] = T.s5;
  const workAt = w("p04", "Working");
  const soAt = w("p04", "So");
  const cmpAt = w("p04", "compress");
  const mv = eio(prog(t, cmpAt - 0.3, cmpAt + 0.7));
  const cw = lerp(420, 220, mv), cy = lerp(760, 500, mv);
  const gridOp = (1 - prog(t, cmpAt - 0.6, cmpAt - 0.3)) * eo(prog(t, w("p04", "every"), w("p04", "every") + 0.5));
  const gx0 = 330, gy0 = 445;
  const grid: React.ReactNode[] = [];
  for (let i = 0; i <= 14; i++) grid.push(<line key={"v" + i} x1={gx0 + i * 30} y1={gy0} x2={gx0 + i * 30} y2={gy0 + 630} stroke={INK} strokeOpacity={0.75} strokeWidth={2.6} />);
  for (let j = 0; j <= 21; j++) grid.push(<line key={"h" + j} x1={gx0} y1={gy0 + j * 30} x2={gx0 + 420} y2={gy0 + j * 30} stroke={INK} strokeOpacity={0.75} strokeWidth={2.6} />);
  const effort = LV(t, [[w("p04", "computationally") - 0.4, 0.05], [w("p04", "expensive.") + 0.4, 1]]);
  const decAt = w("p04", "decoder");
  const finAt = w("p04", "back");
  return (
    <Scene t={t} from={T.s5[0]} to={T.s5[1]}>
      <NoisyPic t={t} at={a + 0.6} cx={CX} cy={cy} cw={cw} level={0} seed={90} />
      <LatentCard t={t} at={w("p04", "smaller")} cx={CX} cy={924} cw={170} level={LL(t)} />
      <NoisyPic t={t} at={finAt} cx={CX} cy={1399} cw={220} level={0} seed={91} />
      <Svg>
        <Tag t={t} at={a} text="A SMARTER TRICK" out={w("p04", "Stable") - 0.1} />
        <Say t={t} y={335} lines={[{ text: "Another *clever trick*", at: a }]} out={workAt - 0.1} />
        <Say t={t} y={335} lines={[{ text: "Every pixel costs *effort*", at: workAt }]} out={soAt - 0.1} />
        <g opacity={gridOp}>{grid}</g>
        <RT t={t} at={w("p04", "pixel")} x={CX} y={1170} s={56} c={CORAL} ls={3} out={soAt - 0.1}>{"EVERY PIXEL"}</RT>
        <Bar t={t} at={w("p04", "computationally") - 0.4} x={190} y={1310} w={700} h={46} v={effort} label="EFFORT" out={soAt - 0.1} />
        <Pill t={t} at={w("p04", "Stable")} cx={CX} cy={262} text="STABLE DIFFUSION" s={38} c={INDIGO} />
        <Arrow t={t} at={cmpAt} x1={CX} y1={690} x2={CX} y2={772} />
        <RT t={t} at={cmpAt} x={CX + 56} y={744} s={42} c={CORAL} anchor="start" ls={2}>{"COMPRESS"}</RT>
        <RT t={t} at={w("p04", "latent")} x={CX} y={1105} s={44} c={INDIGO} ls={4}>{"LATENT SPACE"}</RT>
        <Arrow t={t} at={decAt} x1={CX} y1={1135} x2={CX} y2={1212} />
        <RT t={t} at={decAt} x={CX + 56} y={1186} s={42} c={CORAL} anchor="start" ls={2}>{"DECODER"}</RT>
      </Svg>
    </Scene>
  );
};

/* =============== S6: faster =============== */
const COLS = 18, ROWS_N = 14;
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const [a] = T.s6;
  const olderAt = w("p05", "Older");
  const newerAt = w("p05", "Newer");
  const gA = w("p05", "hundreds") - 0.55, gB = gA + 2.7;
  const gp = eio(prog(t, gA, gB));
  const n = Math.floor(COLS * ROWS_N * gp);
  const cells: React.ReactNode[] = [];
  const keep = 12;
  for (let i = 0; i < COLS * ROWS_N; i++) {
    if (i >= n) break;
    const c = i % COLS, r = Math.floor(i / COLS);
    let x = CX + (c - 8.5) * 44, y = 1050 + (r - 6.5) * 44, s = 38, o = 1;
    if (i < keep) {
      const k = eio(prog(t, newerAt + 0.8, newerAt + 2.0));
      const tx = CX + ((i % 4) - 1.5) * 92, ty = 1050 + (Math.floor(i / 4) - 1) * 92;
      x = lerp(x, tx, k); y = lerp(y, ty, k); s = lerp(38, 74, k);
    } else {
      o = 1 - prog(t, newerAt + 0.1 + (i % 20) * 0.03, newerAt + 0.6 + (i % 20) * 0.03);
    }
    if (o <= 0.01) continue;
    cells.push(<rect key={i} x={x - s / 2} y={y - s / 2} width={s} height={s} rx={s * 0.22} fill={INDIGO} opacity={0.85 * o} />);
  }
  const cellOut = w("p05", "For") - 0.2;
  const nameAt = w("p05", "Stable");
  const stepCw = 172;
  const stepAt = [0, 1, 2, 3].map((i) => w("p05", "in", 1) - 0.1 + i * 0.19);
  const stepLv = [1, 0.7, 0.35, 0];
  const fourAt = w("p05", "four");
  const endOut = 1e6;
  const counter = Math.round(1000 * gp);
  return (
    <Scene t={t} from={T.s6[0]} to={T.s6[1]}>
      <NoisyPic t={t} at={w("p05", "generate", 1) - 0.15} cx={CX} cy={1000} cw={360} level={0} out={stepAt[0] - 0.05} seed={100} />
      {stepLv.map((l, i) => <NoisyPic key={i} t={t} at={stepAt[i]} cx={CX + (i - 1.5) * 196} cy={800} cw={stepCw} level={l} out={endOut} seed={101 + i} />)}
      <Svg>
        <Tag t={t} at={a} text="GETTING FASTER" />
        <Say t={t} y={335} lines={[{ text: "It is getting *faster*", at: a }]} out={olderAt - 0.1} />
        {/* chevrons */}
        {t > a + 0.2 && t < olderAt + 0.2 ? [0, 1, 2, 3, 4].map((k) => {
          const x = 220 + ((t * 260 + k * 150) % 750);
          const o = Math.min(prog(x, 220, 330), 1 - prog(x, 800, 970)) * (1 - prog(t, olderAt - 0.1, olderAt + 0.15));
          return <polyline key={k} points={`${x - 30},${1000 - 60} ${x + 30},1000 ${x - 30},${1000 + 60}`} fill="none" stroke={CORAL} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
        }) : null}
        <Say t={t} y={320} lh={80} s={60} lines={[{ text: "Older models needed", at: olderAt }, { text: "*hundreds* of steps,", at: w("p05", "hundreds") }, { text: "even *a thousand*", at: w("p05", "thousand") }]} out={newerAt - 0.1} />
        {t < cellOut + 0.3 ? <g opacity={1 - prog(t, cellOut, cellOut + 0.25)}>{cells}</g> : null}
        {t >= gA && t < newerAt + 0.1 ? (
          <g opacity={1 - prog(t, newerAt - 0.1, newerAt + 0.1)}>
            <text x={CX} y={1500} fontFamily={FONT} fontWeight={800} fontSize={110} fill={CORAL} textAnchor="middle">{counter >= 1000 ? "1,000" : String(counter)}</text>
            <text x={CX} y={1575} fontFamily={FONT} fontWeight={600} fontSize={36} fill={DIM} textAnchor="middle" letterSpacing={8}>{"STEPS"}</text>
          </g>
        ) : null}
        <Say t={t} y={320} lh={80} s={60} lines={[{ text: "Newer approaches use", at: newerAt }, { text: "*far fewer* steps", at: w("p05", "far") }, { text: "in *some setups*", at: w("p05", "some") }]} out={cellOut} />
        <RT t={t} at={nameAt} x={CX} y={335} s={62} out={endOut}>{"Stable Diffusion 3.5"}</RT>
        <RT t={t} at={w("p05", "Large")} x={CX} y={440} s={96} out={endOut}>{mk2("*Large Turbo*")}</RT>
        {/* step badges */}
        {stepAt.map((at, i) => t >= at && t < endOut + 0.3 ? (
          <g key={i} opacity={appear(t, at) * (1 - prog(t, endOut, endOut + 0.2))}>
            <circle cx={CX + (i - 1.5) * 196} cy={990} r={27} fill={INK} />
            <text x={CX + (i - 1.5) * 196} y={1001} fontFamily={FONT} fontWeight={800} fontSize={32} fill="#fff" textAnchor="middle">{i + 1}</text>
          </g>
        ) : null)}
        <Pill t={t} at={fourAt} cx={CX} cy={1100} text="JUST 4 STEPS" s={60} out={endOut} />
        <Flask t={t} at={w("p05", "technique") - 0.15} cx={CX} cy={1350} s={210} out={endOut} />
        <RT t={t} at={w("p05", "distillation")} x={CX} y={1570} s={58} c={CORAL} ls={4} out={endOut}>{"DISTILLATION"}</RT>
      </Svg>
    </Scene>
  );
};

/* =============== S7: recap =============== */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const [a] = T.s7;
  const theAt = w("p06", "The", 1);
  const rowOut = w("p06", "That's") - 0.15;
  const stAt = w("p06", "starts"), usesAt = w("p06", "uses");
  const tw = 0;
  void tw;
  const rowY = [640, 960, 1280];
  const thatAt = w("p06", "That's");
  const finOut = w("p06", "Follow") - 0.2;
  const folAt = w("p06", "Follow") - 0.15;
  const r3 = LV(t, [[w("p06", "guide") + 0.1, 1], [w("p06", "picture.") - 0.2, 0]]);
  const sentAt = w("p06", "sentence");
  return (
    <Scene t={t} from={T.s7[0]} to={END}>
      <NoisyPic t={t} at={a} cx={CX} cy={1000} cw={380} level={0} out={theAt - 0.15} seed={140} />
      <NoisyPic t={t} at={theAt} cx={140} cy={rowY[0]} cw={120} level={0} out={rowOut} seed={141} />
      <NoisyPic t={t} at={w("p06", "noise", 0)} cx={350} cy={rowY[0]} cw={120} level={1} out={rowOut} seed={142} />
      <NoisyPic t={t} at={stAt} cx={245} cy={rowY[1]} cw={120} level={1} out={rowOut} seed={143} />
      <NoisyPic t={t} at={w("p06", "guide")} cx={350} cy={rowY[2]} cw={120} level={r3} out={rowOut} seed={144} />
      <NoisyPic t={t} at={sentAt + 0.3} cx={CX} cy={1050} cw={460} level={L7(t)} out={finOut} seed={145} />
      <Svg>
        <Tag t={t} at={a} text="THE WHOLE IDEA" out={finOut} />
        <Say t={t} y={335} lines={[{ text: "Put it *all together*", at: a }]} out={theAt - 0.15} />
        {/* row 1 */}
        <Arrow t={t} at={w("p06", "relate")} x1={212} y1={rowY[0]} x2={278} y2={rowY[0]} sw={9} out={rowOut} />
        <RT t={t} at={theAt} x={450} y={rowY[0] - 8} s={46} anchor="start" out={rowOut}>{"Learns how images"}</RT>
        <RT t={t} at={w("p06", "relate")} x={450} y={rowY[0] + 56} s={46} anchor="start" out={rowOut}>{mk2("relate to *noise*")}</RT>
        {/* row 2 */}
        <RT t={t} at={stAt} x={450} y={rowY[1] - 8} s={46} anchor="start" out={rowOut}>{"Starts from"}</RT>
        <RT t={t} at={w("p06", "random")} x={450} y={rowY[1] + 56} s={46} anchor="start" out={rowOut}>{mk2("*random noise*")}</RT>
        {/* row 3 */}
        {t >= usesAt && t < rowOut + 0.3 ? (
          <g opacity={appear(t, usesAt) * (1 - prog(t, rowOut, rowOut + 0.2))}>
            <rect x={75} y={rowY[2] - 48} width={130} height={96} rx={20} fill={CARD} stroke="rgba(29,35,64,0.85)" strokeWidth={3} />
            <rect x={90} y={rowY[2] - 32} width={9} height={64} rx={4} fill={CORAL} />
            <rect x={112} y={rowY[2] - 22} width={76} height={11} rx={5} fill={SOFT} />
            <rect x={112} y={rowY[2] + 4} width={50} height={11} rx={5} fill={SOFT} />
          </g>
        ) : null}
        <Arrow t={t} at={w("p06", "your")} x1={212} y1={rowY[2]} x2={278} y2={rowY[2]} sw={9} out={rowOut} />
        <RT t={t} at={usesAt} x={450} y={rowY[2] - 8} s={44} anchor="start" out={rowOut}>{mk2("Your *prompt* guides")}</RT>
        <RT t={t} at={w("p06", "guide")} x={450} y={rowY[2] + 56} s={44} anchor="start" out={rowOut}>{mk2("it into a *picture*")}</RT>
        {/* ending */}
        <Arrow t={t} at={thatAt + 0.3} x1={CX} y1={462} x2={CX} y2={632} out={finOut} />
        <Pill t={t} at={w("p06", "seconds")} cx={CX} cy={1500} text="IN SECONDS" s={56} out={finOut} />
        <AIBox t={t} at={folAt} cx={CX} cy={640} s={170} />
        <RT t={t} at={folAt} x={CX} y={930} s={120}>{"Saud Ahmad"}</RT>
        <RT t={t} at={w("p06", "Follow") + 0.1} x={CX} y={1050} s={68} c={CORAL}>{"Follow for more."}</RT>
      </Svg>
      <PromptBox t={t} at={thatAt} y={250} chars={999} typing={false} out={finOut} />
    </Scene>
  );
};

export { eb, clamp, INDIGO };
