import React from "react";
import { CARD, CORAL, DIM, H, INDIGO, INK, SOFT, T, W, appear, clamp, eb, eio, eo, lerp, prog, w } from "./common";
import { L1, L2, L2b, L3 } from "./levels";
import { AIBox, Arrow, Bar, NoisyPic, Pill, PromptBox, RT, Say, Scene, Svg, Tag, cardH, phraseTimes, typedChars } from "./Parts";
import { FONT } from "./fonts";

const CX = W / 2;

/* =============== S1: hook =============== */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const tw = phraseTimes("p00", "type", 0, 10);
  const chars = typedChars(t, tw);
  const cardAt = w("p00", "A", 2), cardOut = 6.55;
  const qAt = w("p00", "But"), oneAt = w("p00", "One");
  const clearAt = oneAt - 0.12;
  const dAt = w("p00", "diffusion");
  const mv = eio(prog(t, 16.35, 17.1));
  const tY = lerp(990, 292, mv), tS = lerp(160, 108, mv);
  const dp = eb(prog(t, dAt, dAt + 0.45));
  const aiAt = w("p00", "AI", 1), byAt = w("p00", "by");
  const q = clamp(prog(t, qAt, qAt + 0.4));
  return (
    <Scene t={t} from={T.s1[0]} to={T.s1[1]}>
      <PromptBox t={t} at={w("p00", "You")} y={240} chars={chars} out={clearAt} typing={t < 6.5} />
      <NoisyPic t={t} at={cardAt} cx={CX} cy={1060} cw={540} level={0} out={cardOut} seed={1} />
      <NoisyPic t={t} at={aiAt} cx={CX} cy={1000} cw={500} level={L1(t)} seed={2} out={undefined} />
      <Svg>
        <Pill t={t} at={w("p00", "few")} cx={CX} cy={535} text="A FEW SECONDS LATER" s={34} c={INDIGO} out={cardOut - 0.1} />
        {/* the question: sentence -> ? -> picture */}
        {t >= qAt && t < clearAt + 0.3 ? (
          <g opacity={q * (1 - prog(t, clearAt, clearAt + 0.2))}>
            <rect x={CX - 190} y={790} width={380} height={560} rx={40} fill="none" stroke={CORAL} strokeWidth={9} strokeDasharray="30 18" strokeDashoffset={-t * 30} />
            <text x={CX} y={1160} fontFamily={FONT} fontWeight={800} fontSize={330} fill={CORAL} textAnchor="middle" opacity={0.95}>?</text>
          </g>
        ) : null}
        <Arrow t={t} at={w("p00", "turn")} x1={CX} y1={450} x2={CX} y2={775} out={clearAt} />
        <RT t={t} at={w("p00", "How")} x={CX} y={1500} s={54} out={clearAt}>{"How does AI turn"}</RT>
        <RT t={t} at={w("p00", "sentence")} x={CX} y={1575} s={54} out={clearAt}>{<>a sentence into a <tspan fill={CORAL}>picture?</tspan></>}</RT>
        {/* diffusion */}
        <RT t={t} at={oneAt} x={CX} y={700} s={36} c={DIM} wt={600} ls={6} out={16.3} rise={14}>{"ONE OF THE MAIN TECHNIQUES"}</RT>
        <RT t={t} at={w("p00", "is")} x={CX} y={830} s={64} c={DIM} wt={600} out={16.3}>{"is called"}</RT>
        {t >= dAt ? (
          <g opacity={clamp(dp)} transform={`translate(${CX} ${tY}) scale(${0.8 + 0.2 * dp})`}>
            <text x={0} y={0} fontFamily={FONT} fontWeight={800} fontSize={tS} fill={CORAL} textAnchor="middle" letterSpacing={-2}>diffusion</text>
          </g>
        ) : null}
        <RT t={t} at={w("p00", "And")} x={CX} y={1120} s={54} wt={600} out={16.3}>{"the idea behind it is"}</RT>
        <RT t={t} at={w("p00", "surprisingly")} x={CX} y={1205} s={70} out={16.3}>{mk2("*surprisingly simple*")}</RT>
        {/* learning to remove noise */}
        <RT t={t} at={w("p00", "learns")} x={CX} y={1500} s={54}>{mk2("learns to *create images*")}</RT>
        <RT t={t} at={byAt} x={CX} y={1580} s={50}>{mk2("by learning to *remove noise*")}</RT>
      </Svg>
    </Scene>
  );
};
const mk2 = (s: string): React.ReactNode => s.split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={CORAL}>{p}</tspan> : <tspan key={i}>{p}</tspan>));

/* =============== S2: how it learns =============== */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const dur = w("p01", "During") - 0.1;
  const lv2 = L2(t);
  const itAt = w("p01", "It", 2);
  const overAt = w("p01", "Over");
  const trioOut = overAt - 0.2;
  const strip = [0, 0.25, 0.5, 0.75, 1];
  const s0 = w("p01", "During") + 0.5;
  const stripAt = [0, 0.8, 1.6, 2.3, 3.0].map((d) => s0 + d);
  return (
    <Scene t={t} from={T.s2[0]} to={T.s2[1]}>
      {/* photo with growing noise */}
      <NoisyPic t={t} at={w("p01", "taking")} cx={CX} cy={1010} cw={500} level={lv2} out={dur - 0.1} seed={31} />
      {/* strip */}
      {strip.map((l, i) => <NoisyPic key={i} t={t} at={stripAt[i]} cx={CX + (i - 2) * 196} cy={1010} cw={172} level={l} out={itAt - 0.2} seed={40 + i} />)}
      {/* trio */}
      <NoisyPic t={t} at={itAt - 0.15} cx={190} cy={1000} cw={230} level={0.55} out={trioOut} seed={50} />
      <NoisyPic t={t} at={w("p01", "added")} cx={890} cy={1000} cw={230} level={1} out={trioOut} seed={51} />
      <NoisyPic t={t} at={overAt + 1.0} cx={CX} cy={1010} cw={480} level={L2b(t)} seed={60} />
      <Svg>
        <Tag t={t} at={w("p01", "Let's")} text="HOW IT LEARNS" out={undefined} />
        <Say t={t} y={335} lines={[{ text: "Imagine a *photograph*", at: w("p01", "Imagine") }]} out={w("p01", "covering") - 0.1} />
        <Say t={t} y={335} lines={[{ text: "Cover it with", at: w("p01", "covering") }, { text: "*random noise*", at: w("p01", "random") }]} out={w("p01", "Keep") - 0.1} />
        <Say t={t} y={335} lines={[{ text: "Keep adding *noise*", at: w("p01", "Keep") }, { text: "until the image is *gone*", at: w("p01", "original") }]} out={dur} />
        <Bar t={t} at={w("p01", "covering")} x={190} y={1500} w={700} h={44} v={lv2} label="NOISE" out={dur - 0.1} />
        <Say t={t} y={335} lines={[{ text: "During *training*", at: w("p01", "During") }, { text: "it sees *every stage*", at: w("p01", "sees") }]} out={itAt - 0.2} />
        <Arrow t={t} at={stripAt[4] + 0.1} x1={200} y1={1250} x2={880} y2={1250} out={itAt - 0.2} />
        <RT t={t} at={stripAt[4] + 0.2} x={CX} y={1330} s={36} c={DIM} wt={600} ls={6} out={itAt - 0.2} rise={12}>{"MORE AND MORE NOISE"}</RT>
        {/* trio */}
        <Say t={t} y={335} lines={[{ text: "It learns to *predict*", at: itAt - 0.15 }, { text: "the *noise* in each image", at: w("p01", "noise", 2) }]} out={trioOut} />
        <AIBox t={t} at={w("p01", "learns", 1)} cx={CX} cy={1000} s={190} out={trioOut} />
        <Arrow t={t} at={w("p01", "predict")} x1={332} y1={1000} x2={432} y2={1000} out={trioOut} />
        <Arrow t={t} at={w("p01", "noise", 2)} x1={650} y1={1000} x2={750} y2={1000} out={trioOut} />
        <RT t={t} at={itAt} x={190} y={1250} s={32} c={DIM} wt={600} ls={4} out={trioOut} rise={10}>{"NOISY IMAGE"}</RT>
        <RT t={t} at={w("p01", "added")} x={890} y={1250} s={32} c={DIM} wt={600} ls={4} out={trioOut} rise={10}>{"THE NOISE"}</RT>
        {/* over time */}
        <Say t={t} y={335} lines={[{ text: "*Over time,*", at: overAt }, { text: "it learns *patterns*", at: w("p01", "learns", 2) }]} />
        <Pill t={t} at={w("p01", "make")} cx={CX} cy={1500} text="MAKES SENSE" s={44} c={INDIGO} />
      </Svg>
    </Scene>
  );
};

/* =============== S3: start from noise =============== */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const insAt = w("p02", "Instead"), nowAt = w("p02", "Now,");
  const staticAt = w("p02", "AI");
  const lv = L3(t);
  const steps = 12;
  const filled = Math.round((1 - lv) * steps);
  const phA = w("p02", "At"), phB = w("p02", "As");
  const xAt = w("p02", "photograph");
  const x = eo(prog(t, xAt, xAt + 0.35));
  return (
    <Scene t={t} from={T.s3[0]} to={T.s3[1]}>
      <NoisyPic t={t} at={insAt} cx={CX} cy={980} cw={480} level={0} out={staticAt + 0.2} seed={70} />
      <NoisyPic t={t} at={staticAt + 0.3} cx={CX} cy={980} cw={480} level={lv} seed={71} />
      <Svg>
        <Tag t={t} at={nowAt} text="HOW IT DRAWS" />
        <Say t={t} y={335} lines={[{ text: "Now it puts that", at: nowAt }, { text: "knowledge to *work*", at: w("p02", "knowledge") }]} out={insAt - 0.1} />
        <AIBox t={t} at={nowAt + 0.1} cx={CX} cy={1000} s={260} out={insAt - 0.1} />
        <Say t={t} y={335} lines={[{ text: "Instead of a *photograph*", at: insAt }]} out={staticAt + 0.1} />
        {t > xAt && t < staticAt + 0.5 ? (
          <g opacity={x * (1 - prog(t, staticAt + 0.1, staticAt + 0.3))}>
            <line x1={CX - 170} y1={1000 - 250} x2={CX - 170 + 340 * x} y2={1000 - 250 + 500 * x} stroke={CORAL} strokeWidth={26} strokeLinecap="round" />
            <line x1={CX + 170} y1={1000 - 250} x2={CX + 170 - 340 * x} y2={1000 - 250 + 500 * x} stroke={CORAL} strokeWidth={26} strokeLinecap="round" />
          </g>
        ) : null}
        <Say t={t} y={335} s={62} lines={[{ text: "It starts with *random noise*", at: staticAt + 0.05 }]} out={w("p02", "It", 0) - 0.1} />
        <Say t={t} y={335} lines={[{ text: "It uses what it *learned*", at: w("p02", "It", 0) }, { text: "to *gradually* change it", at: w("p02", "gradually") }]} out={phA - 0.1} />
        <Say t={t} y={335} lines={[{ text: "At first, it looks like", at: phA }, { text: "*meaningless shapes*", at: w("p02", "meaningless") }]} out={phB - 0.1} />
        <Say t={t} y={335} lines={[{ text: "As it goes on,", at: phB }, { text: "*more recognizable*", at: w("p02", "recognizable,") }]} out={w("p02", "details") - 0.1} />
        <Say t={t} y={335} lines={[{ text: "and *details* emerge", at: w("p02", "details") }]} />
        {/* step dots */}
        {t > w("p02", "It", 0) ? (
          <g opacity={appear(t, w("p02", "It", 0))}>
            <text x={CX} y={1440} fontFamily={FONT} fontWeight={600} fontSize={30} letterSpacing={7} fill={DIM} textAnchor="middle">{"STEPS"}</text>
            {Array.from({ length: steps }).map((_, i) => (
              <circle key={i} cx={CX + (i - (steps - 1) / 2) * 66} cy={1500} r={i < filled ? 20 : 16} fill={i < filled ? CORAL : SOFT} stroke={i < filled ? CORAL : "rgba(29,35,64,0.2)"} strokeWidth={3} />
            ))}
          </g>
        ) : null}
      </Svg>
    </Scene>
  );
};

export { CARD, H, INK, eb, cardH };
