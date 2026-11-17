import React from "react";
import { CARD, COBALT, CORAL, DIM, GOOD, INK, LC, LT, PS, T, clamp, eio, lerp, prog, w } from "./common";
import { FONT } from "./fonts";
import { Arrow, CX, Card, Check, Cross, Dial, Doc, Draw, Heads, Icon, IconKind, MiniNet, Pill, Pop, RT, Scene, Svg, Tags, mk, pulse } from "./Parts";

/* =============== S10: repeat -> pretrained (p10) =============== */
const CURVE = (() => {
  let d = "";
  for (let i = 0; i <= 70; i++) {
    const u = i / 70;
    const L = 0.1 + 0.9 * Math.exp(-3.8 * u) + 0.06 * Math.sin(u * 55) * Math.exp(-2.2 * u);
    d += `${i ? "L" : "M"}${(170 + u * 740).toFixed(1)} ${(1330 - L * 250).toFixed(1)} `;
  }
  return d;
})();
export const S10: React.FC<{ t: number }> = ({ t }) => {
  const P = "p10";
  const rep = w(P, "Repeat"), learns = w(P, "learns"), grammar = w(P, "grammar"), facts = w(P, "facts"), pats = w(P, "patterns"), that = w(P, "That's"), pre = w(P, "pretrained");
  const out = that - 0.05;
  const cy = 730, R = 170;
  const spin = (t - rep) * (160 + Math.min(1, (t - rep) / 4) * 400);
  const orbit = ((-90 + spin) * Math.PI) / 180;
  const nodes: [number, string, string, number, number][] = [[-90, "GUESS", COBALT, 0, -62], [30, "COMPARE", CORAL, 22, 86], [150, "ADJUST", INK, -22, 86]];
  return (
    <Scene t={t} from={T.s10[0]} to={T.s10[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "TRAINING", at: PS.p10 }, { text: "RESULT", at: that, k: "s" }]} />
        <Heads t={t} s={70} items={[{ text: "Repeat *countless* times", at: PS.p10 }, { text: "A *pretrained* model", at: that }]} />
        <Pop t={t} at={rep} x={CX} y={cy} out={out} d={0.5}>
          <circle r={R} fill="none" stroke={COBALT} strokeWidth={12} strokeDasharray="34 22" strokeDashoffset={-spin * 0.6} opacity={0.85} />
          {nodes.map(([a, lb, c, ox, oy], k) => {
            const x = Math.cos((a * Math.PI) / 180) * R, y = Math.sin((a * Math.PI) / 180) * R;
            return <g key={k}><circle cx={x} cy={y} r={38} fill={c} stroke={INK} strokeWidth={6} /><text x={x + ox} y={y + oy} fontFamily={FONT} fontWeight={800} fontSize={28} fill={INK} textAnchor="middle" letterSpacing={2}>{lb}</text></g>;
          })}
          <circle cx={Math.cos(orbit) * R} cy={Math.sin(orbit) * R} r={18} fill="#fff" stroke={CORAL} strokeWidth={8} />
          <text x={0} y={11} fontFamily={FONT} fontWeight={800} fontSize={30} fill={DIM} textAnchor="middle" letterSpacing={3}>REPEAT</text>
        </Pop>
        {Array.from({ length: 14 }).map((_, i) => {
          const at = rep + 0.3 + i * 0.3;
          const p = prog(t, at, at + 0.9);
          if (p <= 0 || p >= 1 || t > out) return null;
          const y = cy + (i % 3 - 1) * 70;
          return <g key={i} opacity={Math.min(prog(p, 0, 0.15), 1 - prog(p, 0.7, 1))} transform={`translate(${lerp(-40, 350, eio(p))} ${y}) scale(${lerp(0.9, 0.45, p)})`}><Doc x={0} y={0} /></g>;
        })}
        <Pop t={t} at={rep + 0.4} x={CX} y={1215} out={out} d={0.4}>
          <Card w={840} h={330} sw={7} />
          <text x={-400} y={-130} fontFamily={FONT} fontWeight={800} fontSize={26} fill={DIM} letterSpacing={3}>LOSS</text>
          <text x={400} y={140} fontFamily={FONT} fontWeight={800} fontSize={26} fill={DIM} letterSpacing={3} textAnchor="end">TRAINING TIME</text>
        </Pop>
        <Draw t={t} at={rep + 0.5} dur={that - rep - 0.6} d={CURVE} c={CORAL} sw={10} out={out} />
        <Pill t={t} at={grammar} cx={230} cy={1470} text="grammar" s={32} c={COBALT} out={out} />
        <Pill t={t} at={facts} cx={CX} cy={1470} text="facts" s={32} c={CORAL} out={out} />
        <Pill t={t} at={pats} cx={850} cy={1470} text="patterns" s={32} c={COBALT} out={out} />
        <RT t={t} at={learns} x={CX} y={1590} s={1}>{""}</RT>
        <Pop t={t} at={that} x={CX} y={890} d={0.5}>
          <Card w={760} h={520} fill={LT} stroke={COBALT} sw={9} />
          <MiniNet cx={0} cy={-20} sc={1.45} wave={((t - that) * 0.4) % 1} nodeR={16} />
        </Pop>
        <Pill t={t} at={pre} cx={CX} cy={1290} text="PRETRAINED MODEL" s={50} c={CORAL} />
        <Pop t={t} at={pre + 0.3} x={CX + 360} y={640} d={0.35}><Check x={0} y={0} r={46} /></Pop>
      </Svg>
    </Scene>
  );
};

/* =============== S11: it only continues text -> fine-tune, safety, chat (p11) =============== */
const SHIELD = "M0 -210 C85 -178 175 -168 210 -158 C210 45 158 190 0 262 C-158 190 -210 45 -210 -158 C-175 -168 -85 -178 0 -210 Z";
export const S11: React.FC<{ t: number }> = ({ t }) => {
  const P = "p11";
  const cont = w(P, "continues"), ask = w(P, "Ask"), more = w(P, "more"), so = w(P, "So"), fine = w(P, "fine"), instr = w(P, "instructions"), good = w(P, "good");
  const train = w(P, "train"), safe = w(P, "safe"), wrap = w(P, "wrap"), chat = w(P, "chat"), iface = w(P, "interface");
  const aOut = so - 0.1, bOut = train - 0.1, cOut = wrap - 0.1;
  const qs = ["What is light?", "What is sound?", "What is heat?"];
  return (
    <Scene t={t} from={T.s11[0]} to={T.s11[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "PROBLEM", at: PS.p11, k: "p" }, { text: "SOLUTION", at: so, k: "s" }]} />
        <Heads t={t} s={74} items={[{ text: "It only *continues* text", at: PS.p11 }, { text: "*Fine-tune* it", at: so }, { text: "Make it *safe*", at: train }, { text: "Add a *chat* window", at: wrap }]} />
        {/* A: the pretrained model just keeps writing */}
        <Pop t={t} at={PS.p11 + 0.1} x={CX} y={560} out={aOut}>
          <rect x={-330} y={-60} width={660} height={120} rx={36} fill={LT} stroke={COBALT} strokeWidth={6} />
          <g transform="translate(-240 0)"><MiniNet cx={0} cy={0} sc={0.3} nodeR={14} /></g>
          <text x={50} y={14} fontFamily={FONT} fontWeight={800} fontSize={36} fill={COBALT} textAnchor="middle" letterSpacing={2}>PRETRAINED MODEL</text>
        </Pop>
        <Arrow t={t} at={cont} x1={CX} y1={625} x2={CX} y2={700} c={INK} sw={8} dur={0.25} out={aOut} />
        <Pop t={t} at={cont} x={CX} y={980} out={aOut}>
          <Card w={900} h={540} sw={6} />
          <text x={-400} y={-220} fontFamily={FONT} fontWeight={800} fontSize={24} fill={DIM} letterSpacing={3}>YOU ASK</text>
          <text x={-400} y={-80} fontFamily={FONT} fontWeight={800} fontSize={24} fill={DIM} letterSpacing={3}>IT WRITES</text>
        </Pop>
        <RT t={t} at={ask} x={140} y={845} s={52} anchor="start" out={aOut}>{"What is gravity?"}</RT>
        {qs.map((q, i) => <RT key={i} t={t} at={more - 0.5 + i * 0.3} x={140} y={985 + i * 72} s={46} c={CORAL} anchor="start" out={aOut}>{q}</RT>)}
        <Pop t={t} at={more + 0.5} x={880} y={1060} out={aOut} d={0.3}><Cross x={0} y={0} r={36} /></Pop>
        <RT t={t} at={cont} x={CX} y={1340} s={44} out={aOut}>{mk("it just *continues* the text")}</RT>
        <RT t={t} at={more + 0.4} x={CX} y={1410} s={36} c={DIM} wt={600} out={aOut}>{"no real answer"}</RT>
        {/* B: fine-tune on instructions + good answers */}
        <Pop t={t} at={fine - 0.2} x={CX} y={640} out={bOut} d={0.4}>
          {[2, 1].map((k) => <rect key={k} x={-430 + k * 16} y={-95 + k * 16} width={860} height={190} rx={36} fill={LT} stroke={INK} strokeWidth={4} opacity={0.6} />)}
        </Pop>
        <Pop t={t} at={instr - 0.2} x={CX} y={640} out={bOut} d={0.4}>
          <Card w={860} h={190} fill={LT} stroke={COBALT} sw={7} />
          <text x={-400} y={-52} fontFamily={FONT} fontWeight={800} fontSize={26} fill={COBALT} letterSpacing={3}>INSTRUCTION</text>
          <text x={0} y={30} fontFamily={FONT} fontWeight={800} fontSize={46} fill={INK} textAnchor="middle">What is gravity?</text>
        </Pop>
        <Arrow t={t} at={good - 0.3} x1={CX} y1={760} x2={CX} y2={850} c={INK} out={bOut} />
        <Pop t={t} at={good - 0.1} x={CX} y={1000} out={bOut} d={0.4}>
          <Card w={860} h={220} fill={LC} stroke={CORAL} sw={7} />
          <text x={-400} y={-64} fontFamily={FONT} fontWeight={800} fontSize={26} fill={CORAL} letterSpacing={3}>GOOD ANSWER</text>
          <text x={0} y={2} fontFamily={FONT} fontWeight={800} fontSize={42} fill={INK} textAnchor="middle">Gravity pulls objects</text>
          <text x={0} y={58} fontFamily={FONT} fontWeight={800} fontSize={42} fill={INK} textAnchor="middle">toward each other.</text>
        </Pop>
        <RT t={t} at={fine} x={CX} y={1240} s={44} out={bOut}>{mk("many *examples* like this")}</RT>
        {[-1, 0, 1].map((k) => <Dial key={k} x={CX + k * 130} y={1380} r={34} ang={-90 + k * 70 + (t - fine) * 140 * (k === 0 ? -1 : 1)} o={clamp(prog(t, fine, fine + 0.3)) * (1 - prog(t, bOut, bOut + 0.25))} />)}
        {/* C: safety */}
        <Pop t={t} at={train} x={CX} y={900} out={cOut} d={0.45}>
          <path d={SHIELD} fill={COBALT} stroke={INK} strokeWidth={9} strokeLinejoin="round" transform={`scale(${1 + pulse(t, safe, 0.8) * 0.05})`} />
          <path d="M-80 10 L-25 70 L90 -60" fill="none" stroke="#fff" strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
        </Pop>
        <Pill t={t} at={safe - 0.1} cx={CX} cy={1300} text="SAFE AND HELPFUL" s={38} c={COBALT} out={cOut} />
        {/* D: chat interface */}
        <Pop t={t} at={wrap} x={CX} y={990} d={0.45}>
          <rect x={-270} y={-450} width={540} height={900} rx={64} fill={CARD} stroke={INK} strokeWidth={9} />
          <rect x={-270} y={-450} width={540} height={110} rx={64} fill={COBALT} stroke={INK} strokeWidth={9} />
          <rect x={-272} y={-400} width={544} height={62} fill={COBALT} />
          <text x={0} y={-370} fontFamily={FONT} fontWeight={800} fontSize={44} fill="#fff" textAnchor="middle">Chat</text>
          <rect x={-215} y={340} width={350} height={70} rx={35} fill={LT} stroke={INK} strokeWidth={4} />
          <circle cx={190} cy={375} r={35} fill={CORAL} stroke={INK} strokeWidth={4} />
        </Pop>
        <Pop t={t} at={chat - 0.2} x={CX + 60} y={735} d={0.35}>
          <rect x={-190} y={-45} width={380} height={90} rx={40} fill={COBALT} stroke={INK} strokeWidth={5} />
          <text x={0} y={14} fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fff" textAnchor="middle">What is gravity?</text>
        </Pop>
        <Pop t={t} at={iface + 0.3} x={CX - 20} y={905} d={0.4}>
          <rect x={-215} y={-80} width={430} height={160} rx={40} fill={LT} stroke={INK} strokeWidth={5} />
          <text x={0} y={-12} fontFamily={FONT} fontWeight={800} fontSize={34} fill={INK} textAnchor="middle">Gravity pulls things</text>
          <text x={0} y={36} fontFamily={FONT} fontWeight={800} fontSize={34} fill={INK} textAnchor="middle">toward each other.</text>
        </Pop>
        {t > iface + 0.7 ? <Check x={CX + 220} y={1000} r={30} p={prog(t, iface + 0.7, iface + 1.0)} /> : null}
      </Svg>
    </Scene>
  );
};

/* =============== S12: recap (p12) =============== */
const ROWS: [IconKind, string, string, string, string, number][] = [
  ["neuron", "Neurons", "Neurons", "make decisions", "decisions", 0],
  ["net", "Layers", "Layers", "make them powerful", "powerful", 0],
  ["tokens", "Tokens + embeddings", "Tokens", "turn text into meaning", "meaning", 0],
  ["block", "Transformers", "Transformers", "add context", "context", 0],
  ["train", "Training", "training", "random dials into knowledge", "knowledge", 0],
];
export const S12: React.FC<{ t: number }> = ({ t }) => {
  const P = "p12";
  return (
    <Scene t={t} from={T.s12[0]} to={T.s12[1]}>
      <Svg>
        <Tags t={t} items={[{ text: "THE FULL JOURNEY", at: PS.p12 }]} />
        <RT t={t} at={PS.p12} x={CX} y={340} s={86}>{mk("All the *pieces*")}</RT>
        {ROWS.map(([k, name, key, role, rkey], i) => {
          const y = 540 + i * 160;
          return (
            <g key={name}>
              <Pop t={t} at={w(P, key)} x={190} y={y} d={0.35}><Icon k={k} s={0.95} /></Pop>
              <RT t={t} at={w(P, key)} x={290} y={y + 2} s={54} anchor="start">{name}</RT>
              <RT t={t} at={w(P, rkey) - 0.35} x={290} y={y + 50} s={34} c={CORAL} wt={800} anchor="start">{role}</RT>
              {i < 4 ? <Arrow t={t} at={w(P, ROWS[i + 1][2]) - 0.15} x1={190} y1={y + 62} x2={190} y2={y + 104} c={CORAL} sw={7} dur={0.2} /> : null}
            </g>
          );
        })}
        <RT t={t} at={w(P, "powers")} x={CX} y={1385} s={44} c={DIM} wt={600}>{"what powers models like"}</RT>
        <Pill t={t} at={w(P, "GPT")} cx={360} cy={1475} text="GPT" s={44} c={COBALT} />
        <Pill t={t} at={w(P, "Gemini")} cx={730} cy={1475} text="Gemini" s={44} c={CORAL} />
      </Svg>
    </Scene>
  );
};

/* =============== S13: end card (p13) =============== */
export const S13: React.FC<{ t: number }> = ({ t }) => {
  const P = "p13";
  const more = w(P, "more");
  return (
    <Scene t={t} from={T.s13[0]} to={T.s13[1] + 2}>
      <Svg>
        <RT t={t} at={w(P, "Follow")} x={CX} y={780} s={170}>{"Follow"}</RT>
        <RT t={t} at={w(P, "for")} x={CX} y={950} s={170}>{mk("for *more*")}</RT>
        <Pill t={t} at={more} cx={CX} cy={1160} text="FOLLOW" s={64} c={CORAL} wd={440} />
        <RT t={t} at={more + 0.3} x={CX} y={1310} s={48} c={DIM} wt={600} ls={4}>{"SAUD AHMAD"}</RT>
      </Svg>
    </Scene>
  );
};
void GOOD;
