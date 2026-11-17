import React from "react";
import { Img, staticFile } from "remotion";
import { Bot, Bubble, Check, Cross, G, Gear, Packet, T, Typed } from "./Draw";
import { Cam, Chip, CYAN, GREEN, GREY, HAND, HEAD, Hand, HeadSeq, INK, ORANGE, Page, RED, SArrow, SBox, SCirc, SLine, SOFT, SPoly, Scene, YELLOW, clamp, eio, lerp, prog } from "./Parts";
import { END, L0, SC, VOICE_END, w } from "./common";

export const ORANGE_S = "#FFE0CC", CYAN_S = "#CDEFF6", GREEN_S = "#CFEFE0", RED_S = "#FADADB", YEL_S = "#FFF1B8";
const L = (n: number) => "p" + String(n).padStart(2, "0") + "s00";
type R = readonly [number, number];
type CamP = { z0?: number; z1?: number; fx?: number; fy?: number; dx?: number; dy?: number };
const S: React.FC<{ t: number; r: R; children: React.ReactNode } & CamP> = ({ t, r, children, ...c }) => (
  <Scene t={t} a={r[0]} b={r[1]}><Cam t={t} a={r[0]} b={r[1]} {...c}>{children}</Cam></Scene>
);

// ------------------------------------------------------------------ small parts
const Person: React.FC<{ seed?: number; fill?: string; hat?: boolean }> = ({ seed = 1, fill = "#FFFFFF", hat = false }) => (
  <g>
    <SPoly pts={[[-84, 70], [-74, -2], [-34, -16], [34, -16], [74, -2], [84, 70]]} fill={fill} seed={seed + 2} />
    <SCirc cx={0} cy={-70} r={46} fill={fill} seed={seed} />
    <circle cx={-16} cy={-76} r={5} fill={INK} /><circle cx={16} cy={-76} r={5} fill={INK} />
    <SLine pts={[[-18, -54], [0, -46], [18, -54]]} sw={4} seed={seed + 5} />
    {hat && (<g><SPoly pts={[[-50, -104], [-42, -138], [0, -152], [42, -138], [50, -104]]} fill={YELLOW} seed={seed + 7} /><SLine pts={[[-64, -104], [64, -104]]} sw={7} seed={seed + 9} /></g>)}
  </g>
);

const Msg: React.FC<{ t: number; at: number; x: number; y: number; lines: string[]; w?: number; h?: number; fill?: string; tail?: "l" | "r" | "none"; to?: number; size?: number; seed?: number; color?: string }> = ({ t, at, x, y, lines, w: bw = 600, h = 140, fill = "#FFFFFF", tail = "l", to, size = 44, seed = 90, color = INK }) => (
  <G t={t} at={at} x={x} y={y} to={to}>
    <Bubble w={bw} h={h} fill={fill} tail={tail} seed={seed} />
    {lines.map((l, i) => <T key={i} x={0} y={(i - (lines.length - 1) / 2) * size * 1.2} size={size} color={color}>{l}</T>)}
  </G>
);

const NotesIcon: React.FC<{ seed?: number }> = ({ seed = 140 }) => (
  <g>
    <SBox x={-70} y={-90} w={140} h={180} r={12} fill={GREEN_S} seed={seed} />
    {[-50, -10, 30].map((yy, i) => <SLine key={i} pts={[[-34, yy], [46, yy]]} sw={4} seed={seed + 3 + i} o={0.7} />)}
    {[-60, -20, 20, 60].map((yy, i) => <SCirc key={i} cx={-70} cy={yy} r={7} fill={INK} sw={3} seed={seed + 9 + i} />)}
  </g>
);
const Parcel: React.FC<{ seed?: number }> = ({ seed = 150 }) => (
  <g>
    <SBox x={-76} y={-60} w={152} h={120} r={10} fill={YEL_S} seed={seed} />
    <SLine pts={[[0, -60], [0, 60]]} sw={5} seed={seed + 2} />
    <SLine pts={[[-76, -16], [76, -16]]} sw={4} seed={seed + 3} o={0.6} />
  </g>
);
const DocIcon: React.FC<{ seed?: number; fill?: string; k?: number }> = ({ seed = 160, fill = "#FFFFFF", k = 1 }) => (
  <g transform={`scale(${k})`}>
    <SBox x={-70} y={-90} w={140} h={180} r={12} fill={fill} seed={seed} />
    {[-52, -18, 16, 50].map((yy, i) => <SLine key={i} pts={[[-38, yy], [38, yy]]} sw={4} seed={seed + 3 + i} o={0.7} />)}
  </g>
);

// ------------------------------------------------------------------ intro
export const SIntro: React.FC<{ t: number }> = ({ t }) => {
  const P = L(0);
  const aP = w(P, "prompt"), aC = w(P, "context"), aV = w(P, "and") - 0.1;
  return (
    <S t={t} r={SC.intro} z1={1.05} fy={1000}>
      <Hand x={540} y={190} text="Let's see the difference" size={62} t={t} at={w(P, "Let's")} />
      <HeadSeq t={t} items={[
        { text: "Prompt Engineering", from: aP, size: 84, color: ORANGE, top: 300, hl: [0] },
        { text: "Context Engineering", from: aC, size: 84, color: CYAN, top: 480, hl: [0] },
      ]} />
      <Page>
        <G t={t} at={aV} x={540} y={440} rot={-4}>
          <SCirc cx={0} cy={0} r={46} fill={YELLOW} seed={21} />
          <T x={0} y={3} size={48} font={HEAD} weight={800}>vs</T>
        </G>
        <G t={t} at={w(P, "prompt") + 0.3} x={290} y={900} s={1.25}><DocIcon fill={ORANGE_S} seed={31} /></G>
        <G t={t} at={w(P, "context") + 0.3} x={790} y={900}>
          <SBox x={-190} y={-210} w={380} h={420} r={22} fill="#FFFFFF" seed={41} />
          <SBox x={-150} y={-170} w={300} h={70} r={12} fill={ORANGE_S} seed={42} />
          <SBox x={-150} y={-80} w={300} h={70} r={12} fill={CYAN_S} seed={43} />
          <SBox x={-150} y={10} w={300} h={70} r={12} fill={YEL_S} seed={44} />
          <SBox x={-150} y={100} w={300} h={70} r={12} fill={GREEN_S} seed={45} />
        </G>
        <G t={t} at={w(P, "Let's") + 0.2} x={540} y={1500} s={0.8}><Bot t={t} mood="happy" wave seed={3} /></G>
      </Page>
      <Hand x={290} y={1200} text="instructions" size={46} t={t} at={w(P, "engineering") + 0.4} color={ORANGE} />
      <Hand x={790} y={1200} text="everything it sees" size={46} t={t} at={w(P, "engineering", 1) + 0.3} color={CYAN} />
    </S>
  );
};

// ------------------------------------------------------------------ refund question
const Example: React.FC<{ t: number; at: number; to?: number }> = ({ t, at, to }) => <Hand x={540} y={115} text="Example: a company's support agent" size={42} t={t} at={at} to={to} color={GREY} />;

export const SRefund: React.FC<{ t: number }> = ({ t }) => {
  const P = L(1);
  const q = w(P, "What"), srch = w(P, "searches"), docs = w(P, "documents"), ans = w(P, "answers"), ok = w(P, "correctly");
  const go = prog(t, srch, srch + 0.5), ret = prog(t, docs, docs + 0.55);
  return (
    <S t={t} r={SC.refund} z1={1.05} fy={1000}>
      <Example t={t} at={w(P, "company's") - 0.2} />
      <Page>
        <G t={t} at={w(P, "customer")} x={230} y={520}><Person seed={3} fill={CYAN_S} /><T x={0} y={130} size={40} color={GREY}>Customer</T></G>
        <Msg t={t} at={q} x={660} y={520} lines={["What is your", "refund policy?"]} w={600} h={170} seed={11} />
        <G t={t} at={w(P, "agent")} x={290} y={1050} s={0.8}><Bot t={t} mood={t < ans ? "think" : "happy"} seed={5} /></G>
        <G t={t} at={srch - 0.25} x={800} y={1040}><DocIcon k={1.7} seed={71} /></G>
        <SArrow x1={460} y1={1010} x2={650} y2={1010} p={go} color={ORANGE} seed={17} />
        {ret > 0 && ret < 1 && <Packet a={[650, 1110]} b={[460, 1110]} u={ret} />}
        <Msg t={t} at={ans} x={470} y={1590} lines={["Refunds are accepted", "within 30 days."]} w={760} h={190} fill={GREEN_S} tail="r" seed={13} />
        <G t={t} at={ok} x={900} y={1590}><Check s={50} /></G>
      </Page>
      <Hand x={290} y={1300} text="Support agent" size={40} t={t} at={w(P, "agent")} color={GREY} />
      <Hand x={800} y={1250} text="Company documents" size={40} t={t} at={srch} color={GREY} />
    </S>
  );
};

// ------------------------------------------------------------------ order question (hallucination)
export const SOrder: React.FC<{ t: number }> = ({ t }) => {
  const P = L(2);
  const q = w(P, "Where"), nod = w(P, "data"), mk = w(P, "make"), hal = w(P, "hallucination");
  return (
    <S t={t} r={SC.order} z1={1.05} fy={1000}>
      <Example t={t} at={SC.order[0]} />
      <Page>
        <G t={t} at={SC.order[0] + 0.1} x={230} y={520}><Person seed={3} fill={CYAN_S} /><T x={0} y={130} size={40} color={GREY}>Customer</T></G>
        <Msg t={t} at={q} x={660} y={520} lines={["Where is", "my order?"]} w={560} h={170} seed={12} />
        <G t={t} at={SC.order[0] + 0.1} x={290} y={1050} s={0.8}><Bot t={t} mood={t < mk ? "think" : "wow"} seed={5} /></G>
        <G t={t} at={SC.order[0] + 0.2} x={800} y={1040}>
          <SBox x={-120} y={-150} w={240} h={300} r={14} fill="#FFFFFF" seed={72} o={0.6} dash="0.02 0.014" stroke={GREY} />
          <T x={0} y={0} size={44} color={GREY}>no order</T>
          <T x={0} y={50} size={44} color={GREY}>data</T>
        </G>
        <G t={t} at={nod} x={800} y={1040}><Cross s={110} seed={81} /></G>
        <Msg t={t} at={mk} x={470} y={1590} lines={["It arrives tomorrow!"]} w={760} h={160} fill={RED_S} tail="r" seed={14} />
        <G t={t} at={hal} x={700} y={1400} rot={-7} s={1.05}>
          <SBox x={-300} y={-62} w={600} h={124} r={14} fill="#FFFFFF" stroke={RED} sw={9} seed={91} />
          <T x={0} y={4} size={74} color={RED} font={HEAD} weight={800}>HALLUCINATION</T>
        </G>
      </Page>
      <Hand x={800} y={1250} text="Company documents" size={40} t={t} at={nod} color={GREY} />
      <Chip t={t} at={mk + 0.2} x={540} y={1790} text="it made up an answer" size={44} fill={RED_S} rot={-1.5} />
    </S>
  );
};

// ------------------------------------------------------------------ engineer fixes the prompt
export const SFix: React.FC<{ t: number }> = ({ t }) => {
  const P = L(3);
  const a1 = w(P, "If"), a2 = w(P, "Ask"), ansT = w(P, "number") + 0.15;
  return (
    <S t={t} r={SC.fix} z1={1.05} fy={900}>
      <Example t={t} at={SC.fix[0]} />
      <Page>
        <G t={t} at={w(P, "engineer")} x={200} y={500}><Person seed={7} fill={ORANGE_S} hat /><T x={0} y={130} size={40} color={GREY}>Engineer</T></G>
        <G t={t} at={w(P, "prompt") - 0.1} x={640} y={640}>
          <SBox x={-330} y={-230} w={660} h={460} r={18} fill="#FFFFFF" seed={101} />
          <SBox x={-330} y={-230} w={660} h={80} r={18} fill={ORANGE} seed={102} />
          <T x={0} y={-188} size={46} color="#FFFFFF" font={HEAD} weight={800}>PROMPT</T>
          <T x={-290} y={-95} size={38} anchor="start" color={GREY}>You are a polite agent.</T>
        </G>
        {t > a1 && (
          <g>
            <SBox x={310} y={535} w={660} h={74} r={10} fill={YELLOW} stroke="none" sw={0} seed={103} o={prog(t, a1, a1 + 0.4)} />
            <Typed t={t} at={a1} text="If you don't know, never guess." x={340} y={573} size={38} cps={22} anchor="start" />
          </g>
        )}
        {t > a2 && <Typed t={t} at={a2} text="Ask for the order number." x={340} y={673} size={38} cps={22} anchor="start" />}
        <SArrow x1={330} y1={560} x2={300} y2={560} p={0} />
        <Msg t={t} at={w(P, "number") - 0.3} x={330} y={1250} lines={["Where is my order?"]} w={560} h={110} size={38} seed={15} />
        <G t={t} at={w(P, "number") - 0.3} x={250} y={1590} s={0.62}><Bot t={t} mood="happy" seed={5} /></G>
        <Msg t={t} at={ansT} x={720} y={1520} lines={["What is your", "order number?"]} w={560} h={170} fill={GREEN_S} tail="r" seed={16} />
        <G t={t} at={ansT + 0.3} x={960} y={1420}><Check s={44} /></G>
      </Page>
      <Chip t={t} at={w(P, "never") - 0.1} x={760} y={960} text="no guessing" size={42} fill={ORANGE_S} rot={2} />
    </S>
  );
};

// ------------------------------------------------------------------ rules pile up
const RULES: { txt: string; at: number }[] = [
  { txt: "Be polite.", at: -1 }, { txt: "Never guess.", at: -1 }, { txt: "Ask for order number.", at: -1 },
  { txt: "Handle address changes.", at: 37.6 }, { txt: "Send invoices as PDF.", at: 39.4 }, { txt: "Refunds: 30 days.", at: 41.0 },
  { txt: "No legal advice.", at: 41.9 }, { txt: "Greet by name.", at: 42.7 }, { txt: "Max 3 sentences.", at: 43.5 }, { txt: "If angry, apologise.", at: 44.2 },
];
const IGNORED = [3, 5, 7, 9];
export const SPile: React.FC<{ t: number }> = ({ t }) => {
  const P = L(4);
  const qs = [{ at: w(P, "something"), tx: "Can I change my address?", x: w(P, "struggles") }, { at: 38.4, tx: "Can I get an invoice?", x: 38.95 }, { at: 40.0, tx: "Where is my refund?", x: 40.5 }];
  const n = RULES.filter((r) => t >= r.at - 0.02).length;
  const cardH = 150 + 72 * n;
  const cur = [...qs].reverse().find((q) => t >= q.at - 0.02);
  const ignoreAt = (i: number) => 45.9 + IGNORED.indexOf(i) * 0.4;
  return (
    <S t={t} r={SC.pile} z1={1.04} fy={900}>
      <Example t={t} at={SC.pile[0]} />
      <Page>
        {cur && t < 45.3 && (
          <g>
            <G t={t} at={cur.at} x={540} y={300} key={cur.at}>
              <Bubble w={780} h={110} tail="none" seed={cur.at * 3} />
              <T x={0} y={0} size={42}>{cur.tx}</T>
            </G>
            {t > cur.x && t < cur.x + 1.4 && <G t={t} at={cur.x} x={880} y={300} to={cur.x + 1.4}><Cross s={36} seed={90} /></G>}
          </g>
        )}
        <SBox x={140} y={470} w={800} h={cardH} r={18} fill="#FFFFFF" seed={201} />
        <SBox x={140} y={470} w={800} h={76} r={18} fill={ORANGE} seed={202} />
        <T x={540} y={510} size={44} color="#FFFFFF" font={HEAD} weight={800}>PROMPT</T>
        {RULES.map((r, i) => {
          if (t < r.at - 0.02) return null;
          const p = r.at < 0 ? 1 : eio(prog(t, r.at, r.at + 0.35));
          const ig = IGNORED.includes(i) && t >= ignoreAt(i);
          const y = 590 + i * 72;
          return (
            <g key={i} opacity={p} transform={`translate(${(1 - p) * 40} 0)`}>
              {r.at > 0 && <SBox x={160} y={y - 28} w={760} h={58} r={8} fill={YEL_S} stroke="none" sw={0} seed={210 + i} o={1 - prog(t, r.at + 0.3, r.at + 1.2) * 0.7} />}
              <text x={186} y={y} fontSize={40} fill={ig ? GREY : INK} fontFamily={HAND} dominantBaseline="central">{i + 1}. {r.txt}</text>
              {ig && <SLine pts={[[180, y], [186 + r.txt.length * 19 + 40, y]]} stroke={RED} sw={7} seed={230 + i} draw={prog(t, ignoreAt(i), ignoreAt(i) + 0.25)} />}
            </g>
          );
        })}
      </Page>
      <Chip t={t} at={w(P, "pile")} x={540} y={1530} text="harder to maintain" size={46} fill={YEL_S} rot={-2} to={45.3} />
      <Chip t={t} at={w(P, "may") + 0.2} x={540} y={1650} text="some rules get ignored" size={46} fill={RED_S} rot={1.5} />
    </S>
  );
};

// ------------------------------------------------------------------ problem 1
const SIT = ["Refund?", "Address?", "Invoice?", "Late order?", "Wrong item?", "Cancel?", "Gift card?", "Complaint?"];
export const SP1: React.FC<{ t: number }> = ({ t }) => {
  const P = L(5);
  const st = w(P, "anticipate"), sep = w(P, "separate");
  return (
    <S t={t} r={SC.p1} z1={1.05} fy={1000}>
      <Chip t={t} at={w(P, "first")} x={540} y={250} text="PROBLEM 1" size={78} fill={ORANGE} color="#FFFFFF" rot={-2} />
      <Hand x={540} y={410} text="we can't predict every situation" size={50} t={t} at={w(P, "anticipate")} />
      <Page>
        {SIT.map((s, i) => (
          <G key={i} t={t} at={st + 0.35 + i * 0.22} x={195 + (i % 4) * 230} y={560 + Math.floor(i / 4) * 150} rot={(i % 3) - 1}>
            <SBox x={-100} y={-48} w={200} h={96} r={20} fill={i % 2 ? CYAN_S : "#FFFFFF"} seed={300 + i} />
            <T x={0} y={2} size={34}>{s}</T>
          </G>
        ))}
        <SArrow x1={540} y1={850} x2={540} y2={990} p={prog(t, sep - 0.1, sep + 0.4)} color={ORANGE} seed={21} />
        <G t={t} at={sep} x={540} y={1330}>
          <SBox x={-320} y={-320} w={640} h={640} r={18} fill="#FFFFFF" seed={320} />
          <SBox x={-320} y={-320} w={640} h={76} r={18} fill={ORANGE} seed={321} />
          <T x={0} y={-282} size={42} color="#FFFFFF" font={HEAD} weight={800}>PROMPT</T>
        </G>
        {Array.from({ length: 8 }, (_, i) => {
          const at = sep + 0.4 + i * 0.28;
          const pp = prog(t, at, at + 0.3);
          return pp > 0 ? <SLine key={i} pts={[[240, 1100 + i * 66], [240 + 560 * (0.55 + 0.4 * ((i * 37) % 10) / 10), 1100 + i * 66]]} sw={9} stroke={i % 2 ? GREY : INK} draw={pp} seed={340 + i} /> : null;
        })}
        <G t={t} at={w(P, "each")} x={820} y={1420}><Cross s={70} seed={95} /></G>
      </Page>
      <Chip t={t} at={w(P, "separate") + 0.7} x={540} y={1760} text="one rule for each one?" size={48} fill={RED_S} rot={1.5} />
    </S>
  );
};

// ------------------------------------------------------------------ problem 2
const CHAT = [
  { who: "c", tx: "My order is #4821." }, { who: "a", tx: "Thanks! Checking..." }, { who: "c", tx: "Also, change my address." }, { who: "a", tx: "Sure, what is the new one?" },
  { who: "c", tx: "12 Park Road." }, { who: "a", tx: "Done. Anything else?" }, { who: "c", tx: "Yes, where is my order?" }, { who: "a", tx: "Which order number?" },
];
export const SP2: React.FC<{ t: number }> = ({ t }) => {
  const P = L(6);
  const tr = w(P, "track"), earlier = w(P, "earlier"), alone = w(P, "alone");
  const at0 = w(P, "gets");
  return (
    <S t={t} r={SC.p2} z1={1.04} fy={1000}>
      <Chip t={t} at={w(P, "different")} x={540} y={220} text="PROBLEM 2" size={78} fill={CYAN} color="#FFFFFF" rot={2} />
      <Page>
        <G t={t} at={w(P, "three") - 0.2} x={540} y={540}>
          <SBox x={-300} y={-150} w={600} h={300} r={18} fill="#FFFFFF" seed={401} />
          <SBox x={-300} y={-150} w={600} h={64} r={18} fill={ORANGE} seed={402} />
          <T x={0} y={-118} size={38} color="#FFFFFF" font={HEAD} weight={800}>SHORT PROMPT</T>
          <T x={-262} y={-45} size={38} anchor="start">1. Be polite.</T>
          <T x={-262} y={5} size={38} anchor="start">2. Never guess.</T>
          <T x={-262} y={55} size={38} anchor="start">3. Ask for order number.</T>
        </G>
        {t > alone && <G t={t} at={alone} x={540} y={540}><Cross s={150} seed={83} /></G>}
        {CHAT.map((m, i) => {
          const at = at0 + 0.5 + i * 1.12;
          const early = i < 3 ? prog(t, earlier, earlier + 1.2 + i * 0.4) : 0;
          const lost = i === 0 ? prog(t, tr, tr + 0.5) : 0;
          const last = i === 7;
          return (
            <G key={i} t={t} at={at} x={m.who === "c" ? 340 : 740} y={800 + i * 105} s={0.9}>
              <g opacity={1 - early * 0.78 - lost * 0.2}>
                <SBox x={-290} y={-44} w={580} h={88} r={24} fill={last ? RED_S : m.who === "c" ? CYAN_S : "#FFFFFF"} seed={410 + i} />
                {i === 0 && <SBox x={-290} y={-44} w={580} h={88} r={24} fill={YELLOW} stroke="none" sw={0} seed={420} o={prog(t, w(P, "Important"), w(P, "Important") + 0.4) * (1 - early) * 0.8} />}
                <T x={0} y={2} size={42}>{m.tx}</T>
              </g>
            </G>
          );
        })}
        {t > tr && <G t={t} at={tr} x={540} y={800}><Cross s={34} seed={96} d={1} /></G>}
      </Page>
      <Hand x={540} y={730} text="the conversation gets longer" size={40} t={t} at={w(P, "conversation")} color={GREY} to={w(P, "Important")} />
      <Chip t={t} at={w(P, "Important")} x={800} y={745} text="important detail" size={36} fill={YELLOW} rot={-3} to={earlier + 1.5} />
      <Chip t={t} at={tr} x={540} y={1790} text="the model loses track" size={50} fill={RED_S} rot={-1.5} />
    </S>
  );
};

// ------------------------------------------------------------------ the turn
export const STurn: React.FC<{ t: number }> = ({ t }) => {
  const P = L(7);
  return (
    <S t={t} r={SC.turn} z1={1.06} fy={900}>
      <HeadSeq t={t} items={[{ text: "Context Engineering", from: w(P, "context") - 0.1, size: 112, color: CYAN, top: 520, hl: [0] }]} />
      <Hand x={540} y={420} text="This is where..." size={64} t={t} at={w(P, "This")} />
      <Page>
        <G t={t} at={w(P, "where")} x={540} y={1130}>
          <SBox x={-380} y={-260} w={760} h={520} r={28} fill="#FFFFFF" seed={501} />
          <SBox x={-340} y={-210} w={680} h={90} r={14} fill={ORANGE_S} seed={502} />
          <SBox x={-340} y={-90} w={680} h={90} r={14} fill={CYAN_S} seed={503} />
          <SBox x={-340} y={30} w={680} h={90} r={14} fill={YEL_S} seed={504} />
          <SBox x={-340} y={150} w={680} h={90} r={14} fill={GREEN_S} seed={505} />
        </G>
      </Page>
    </S>
  );
};

// ------------------------------------------------------------------ context window (p08 - p13)
const WIN = { x: 90, y: 240, w: 900, h: 700 };
const SLOTS = [
  { k: "inst", y: 330, empty: "", full: "Instructions", fill: ORANGE_S },
  { k: "docs", y: 465, empty: "documents", full: "Refund policy", fill: CYAN_S },
  { k: "order", y: 600, empty: "order data", full: "Order #4821: shipped", fill: YEL_S },
  { k: "notes", y: 735, empty: "notes", full: "Chat summary", fill: GREEN_S },
] as const;
const TOOLS = [{ x: 210, n: "search documents" }, { x: 540, n: "get order" }, { x: 870, n: "read notes" }];

const Slot: React.FC<{ t: number; i: number; show: number; fillA: number; fillB: number }> = ({ t, i, show, fillA, fillB }) => {
  const s = SLOTS[i];
  if (t < show) return null;
  const p = prog(t, show, show + 0.4);
  const filled = t >= fillA && t < fillB;
  const pop = filled ? 1 + 0.06 * Math.max(0, 1 - (t - fillA) * 5) : 1;
  return (
    <g opacity={p}>
      {filled ? (
        <g transform={`translate(${715} ${s.y + 55}) scale(${pop}) translate(${-715} ${-(s.y + 55)})`}>
          <SBox x={480} y={s.y} w={470} h={110} r={16} fill={s.fill} seed={600 + i} />
          <text x={715} y={s.y + 57} fontSize={42} fill={INK} fontFamily={HAND} textAnchor="middle" dominantBaseline="central">{s.full}</text>
        </g>
      ) : (
        <g>
          <SBox x={480} y={s.y} w={470} h={110} r={16} dash="0.012 0.01" stroke={GREY} sw={4} seed={610 + i} />
          <text x={715} y={s.y + 57} fontSize={42} fill={GREY} fontFamily={HAND} textAnchor="middle" dominantBaseline="central">{s.empty || "instructions"}</text>
        </g>
      )}
    </g>
  );
};

const hiAt = (t: number, a: number, b: number) => (t < a || t > b ? 0 : Math.min(prog(t, a, a + 0.25), 1 - prog(t, b - 0.3, b)));

export const SCtx: React.FC<{ t: number }> = ({ t }) => {
  const A = L(8), B = L(9), C = L(10), D = L(11), E = L(12), F = L(13);
  const tDocs = { a: w(C, "search"), b: w(C, "policy") + 0.2 };
  const tOrd = { a: w(D, "lookup") - 0.2, b: w(D, "information") + 0.4 };
  const tNote = { a: w(E, "retrieved") - 0.3, b: w(E, "later") + 0.5 };
  const hi = [hiAt(t, tDocs.a, tDocs.b), hiAt(t, tOrd.a, tOrd.b), hiAt(t, tNote.a, tNote.b)];
  // packets: down (call) then up (result)
  const pk = (a: number, mid: number, x: number) => {
    const d = prog(t, a, a + 0.5), u = prog(t, mid, mid + 0.55);
    if (u > 0 && u < 1) return <Packet a={[x, 1150]} b={[x, 950]} u={u} color={GREEN} />;
    if (d > 0 && d < 1) return <Packet a={[x, 950]} b={[x, 1150]} u={d} color={YELLOW} />;
    return null;
  };
  const fillDocs = [w(C, "documents") + 0.4, 105.0] as const;
  const fillOrd = [w(D, "retrieve") + 0.1, w(E, "And") + 0.1] as const;
  const fillNote = [w(E, "messages") + 0.3, 1e9] as const;
  const showSlot = [w(A, "design") - 0.1, w(A, "design") + 0.2, w(A, "information") + 0.2, w(A, "receives") - 0.1];
  const fillInst = [w(B, "instructions") - 0.1, 1e9] as const;
  const wiresP = prog(t, w(A, "access"), w(A, "access") + 0.6);
  const toolShow = [w(B, "search"), w(B, "get"), w(B, "read")];
  // old chat squashing into the notes slot (p12)
  const chatT0 = w(E, "conversation");
  const sq = prog(t, w(E, "summarize"), w(E, "summarize") + 0.9);
  return (
    <S t={t} r={SC.cd} z1={1.03} fy={800}>
      <Hand x={540} y={150} text="CONTEXT ENGINEERING" size={62} t={t} at={SC.cd[0]} color={CYAN} font={HEAD} weight={800} />
      <Page>
        <G t={t} at={SC.cd[0] + 0.15} x={WIN.x} y={WIN.y} dur={0.8}>
          <SBox x={0} y={0} w={WIN.w} h={WIN.h} r={30} fill="#FFFFFF" seed={700} />
        </G>
        <G t={t} at={SC.cd[0] + 0.4} x={300} y={WIN.y}>
          <SBox x={-250} y={-36} w={500} h={72} r={36} fill={CYAN} seed={701} />
          <T x={0} y={2} size={38} color="#FFFFFF" font={HEAD} weight={800}>CONTEXT WINDOW</T>
        </G>
        <G t={t} at={w(A, "model") - 0.2} x={270} y={650} s={0.62}><Bot t={t} mood={t > hi[0] && hi[0] > 0 ? "think" : "happy"} seed={5} /></G>
        {/* slots */}
        {SLOTS.map((s, i) => (
          <Slot key={s.k} t={t} i={i} show={showSlot[i]} fillA={[fillInst, fillDocs, fillOrd, fillNote][i][0]} fillB={[fillInst, fillDocs, fillOrd, fillNote][i][1]} />
        ))}
        {/* wires + tools */}
        {TOOLS.map((tl, i) => (
          <g key={i}>
            <SLine pts={[[tl.x, 1140], [tl.x, 945]]} dash="0.04 0.03" stroke={GREY} sw={5} seed={720 + i} draw={wiresP} o={0.8} />
            <G t={t} at={w(A, "access")} x={tl.x} y={1250} s={1 + 0.1 * hi[i]}>
              <SBox x={-100} y={-100} w={200} h={200} r={22} fill={i === 0 ? "#FFFFFF" : i === 1 ? YEL_S : GREEN_S} seed={730 + i} stroke={hi[i] > 0.1 ? ORANGE : INK} sw={hi[i] > 0.1 ? 11 : 6} />
              {i === 0 && <DocIcon k={0.8} seed={740} />}
              {i === 1 && <g transform="scale(0.85)"><Parcel seed={741} /></g>}
              {i === 2 && <g transform="scale(0.72)"><NotesIcon seed={742} /></g>}
            </G>
          </g>
        ))}
        {pk(tDocs.a, w(C, "documents"), 210)}
        {pk(tOrd.a, w(D, "retrieve") - 0.35, 540)}
        {pk(tNote.a, tNote.a + 0.9, 870)}
        {/* chat strip for the long conversation */}
        {t >= chatT0 && t < w(E, "save") + 0.6 && [0, 1, 2, 3, 4].map((i) => {
          const at = chatT0 + i * 0.25;
          const p = prog(t, at, at + 0.3);
          const x0 = i % 2 ? 330 : 250, y0 = 1470 + i * 74;
          const x = lerp(x0, 715, eio(sq)), y = lerp(y0, 790, eio(sq)), k = lerp(1, 0.15, eio(sq));
          return (
            <g key={i} opacity={p * (1 - prog(sq, 0.85, 1))} transform={`translate(${x} ${y}) scale(${k})`}>
              <SBox x={-190} y={-30} w={380} h={60} r={18} fill={i % 2 ? "#FFFFFF" : CYAN_S} seed={760 + i} sw={5} />
              <text x={0} y={2} fontSize={30} fill={INK} fontFamily={HAND} textAnchor="middle" dominantBaseline="central">{["Hi!", "Where is it?", "Order #4821", "Thanks", "One more thing..."][i]}</text>
            </g>
          );
        })}
        {/* refund */}
        <Msg t={t} at={w(C, "asks")} x={330} y={1560} lines={["What is your refund policy?"]} w={600} h={104} size={38} to={105.0} seed={21} tail="l" />
        <Msg t={t} at={w(C, "answer")} x={750} y={1710} lines={["Refunds within 30 days."]} w={600} h={104} size={38} fill={GREEN_S} to={105.0} seed={22} tail="r" />
        {/* order */}
        <Msg t={t} at={w(D, "asks")} x={330} y={1560} lines={["Where is my order?"]} w={600} h={104} size={38} to={115.6} seed={23} tail="l" />
        <Msg t={t} at={w(D, "details") - 0.2} x={750} y={1710} lines={["It ships tomorrow."]} w={600} h={104} size={38} fill={GREEN_S} to={115.6} seed={24} tail="r" />
        {/* tidy window at the end: junk bounces off */}
        {["old data", "junk", "ads", "noise"].map((j, i) => {
          const at = w(F, "overwhelming") - 0.1 + i * 0.28;
          const u = prog(t, at, at + 0.9);
          if (u <= 0) return null;
          const sx = [60, 1020, 80, 1000][i], sy = [330, 420, 800, 760][i];
          const ex = [WIN.x - 40, WIN.x + WIN.w + 40, WIN.x - 40, WIN.x + WIN.w + 40][i];
          const x = u < 0.5 ? lerp(sx, ex, u * 2) : lerp(ex, sx, (u - 0.5) * 2), y = sy;
          return (
            <g key={j} transform={`translate(${x} ${y})`} opacity={1 - prog(u, 0.8, 1)}>
              <SBox x={-70} y={-32} w={140} h={64} r={12} fill={SOFT} stroke={GREY} sw={4} seed={780 + i} />
              <text x={0} y={2} fontSize={30} fill={GREY} fontFamily={HAND} textAnchor="middle" dominantBaseline="central">{j}</text>
              {u > 0.45 && u < 0.7 && <g transform="scale(0.35)"><Cross s={80} seed={97} /></g>}
            </g>
          );
        })}
      </Page>
      <Img src={staticFile("promptctx/logos/claude-icon-rounded.png")} style={{ position: "absolute", left: 125, top: 285, width: 96, opacity: prog(t, w(A, "model"), w(A, "model") + 0.4) }} />
      <Hand x={200} y={405} text="model: Claude" size={34} t={t} at={w(A, "model") + 0.2} color={GREY} />
      <Chip t={t} at={w(A, "putting")} x={540} y={1090} text="not everything in the prompt" size={44} fill={RED_S} rot={-1.5} to={w(A, "design") - 0.1} />
      <Chip t={t} at={w(A, "when")} x={540} y={1060} text="only when needed" size={44} fill={YEL_S} rot={1.5} to={w(B, "The") + 0.3} />
      <Chip t={t} at={w(B, "tools") - 0.1} x={540} y={1060} text="TOOLS" size={52} fill={ORANGE} color="#FFFFFF" rot={-1} to={w(C, "When") - 0.2} />
      {TOOLS.map((tl, i) => <Hand key={i} x={tl.x} y={1395} text={tl.n} size={44} t={t} at={toolShow[i]} color={INK} />)}
      <Chip t={t} at={w(D, "provided") - 0.1} x={540} y={1440} text="needs details + permission" size={40} fill={YEL_S} rot={1} to={w(D, "permissions") + 0.9} />
      <Chip t={t} at={w(F, "right") + 0.2} x={540} y={1500} text="right info, right time" size={56} fill={GREEN_S} rot={-1.5} />
      <Chip t={t} at={w(F, "irrelevant")} x={540} y={1650} text="no irrelevant details" size={46} fill={RED_S} rot={1.5} />
    </S>
  );
};

// ------------------------------------------------------------------ prompt vs context (p14, p15)
export const SVs: React.FC<{ t: number }> = ({ t }) => {
  const A = L(14), B = L(15);
  const sw = w(B, "For") - 0.05;
  const o1 = 1 - prog(t, sw - 0.3, sw);
  const items = [
    { x: 690, y: 900, k: "instructions", at: w(A, "instructions", 1), n: "Instructions", f: ORANGE_S },
    { x: 890, y: 900, k: "information", at: w(A, "information"), n: "Information", f: CYAN_S },
    { x: 690, y: 1190, k: "tools", at: w(A, "tools"), n: "Tools", f: YEL_S },
    { x: 890, y: 1190, k: "memory", at: w(A, "memory"), n: "Memory", f: GREEN_S },
  ];
  const sq = w(B, "simple"), both = w(B, "both");
  return (
    <S t={t} r={SC.vs} z1={1.03} fy={1000}>
      <div style={{ position: "absolute", inset: 0, opacity: o1 }}>
        <Hand x={290} y={430} text="Prompt" size={76} font={HEAD} weight={800} t={t} at={w(A, "Prompt")} color={ORANGE} />
        <Hand x={290} y={510} text="Engineering" size={60} font={HEAD} weight={800} t={t} at={w(A, "engineering")} color={ORANGE} />
        <Hand x={790} y={430} text="Context" size={76} font={HEAD} weight={800} t={t} at={w(A, "Context")} color={CYAN} />
        <Hand x={790} y={510} text="Engineering" size={60} font={HEAD} weight={800} t={t} at={w(A, "engineering", 1)} color={CYAN} />
        <Hand x={290} y={1330} text="writing effective" size={42} t={t} at={w(A, "writing")} />
        <Hand x={290} y={1395} text="instructions" size={42} t={t} at={w(A, "effective")} />
        <Hand x={790} y={1460} text="designing everything" size={42} t={t} at={w(A, "designing")} />
        <Hand x={790} y={1525} text="the model has" size={42} t={t} at={w(A, "designing") + 0.4} />
        <Page>
          <SLine pts={[[540, 390], [540, 1600]]} dash="0.02 0.014" stroke={GREY} sw={5} seed={801} draw={prog(t, w(A, "Context") - 0.4, w(A, "Context") + 0.4)} />
          <G t={t} at={w(A, "instructions")} x={290} y={950} s={2.0}><DocIcon fill={ORANGE_S} seed={810} /></G>
          {items.map((it) => (
            <G key={it.k} t={t} at={it.at - 0.1} x={it.x} y={it.y}>
              <SBox x={-90} y={-90} w={180} h={180} r={22} fill={it.f} seed={820 + it.x} />
              {it.k === "instructions" && <g transform="scale(0.7)"><DocIcon fill="#FFFFFF" seed={830} /></g>}
              {it.k === "information" && <g transform="scale(0.8)"><Parcel seed={831} /></g>}
              {it.k === "tools" && <Gear rot={t * 40} r={52} seed={832} />}
              {it.k === "memory" && <g transform="scale(0.62)"><NotesIcon seed={833} /></g>}
              <T x={0} y={122} size={38}>{it.n}</T>
            </G>
          ))}
        </Page>
      </div>
      {t >= sq - 0.1 && (
        <>
          <Page>
            <G t={t} at={sq} x={290} y={560}>
              <Bubble w={480} h={150} tail="l" seed={841} />
              <T x={0} y={-24} size={36}>What are your</T><T x={0} y={24} size={36}>opening hours?</T>
            </G>
            <G t={t} at={w(B, "prompt")} x={740} y={600}><DocIcon fill={ORANGE_S} k={1.1} seed={842} /></G>
            <SArrow x1={560} y1={600} x2={640} y2={600} p={prog(t, w(B, "prompt"), w(B, "prompt") + 0.4)} color={ORANGE} seed={843} />
            <G t={t} at={w(B, "enough")} x={930} y={600}><Check s={44} /></G>
            <G t={t} at={w(B, "capable") - 0.2} x={210} y={1230} s={0.7}><Bot t={t} mood="think" seed={5} /></G>
            <G t={t} at={w(B, "agent") - 0.1} x={540} y={1230}><DocIcon fill={ORANGE_S} k={1.1} seed={851} /></G>
            <G t={t} at={both - 0.8} x={655} y={1230}><T x={0} y={0} size={90} font={HEAD} weight={800}>+</T></G>
            <G t={t} at={both - 0.8} x={830} y={1230}>
              <SBox x={-120} y={-150} w={240} h={300} r={20} fill="#FFFFFF" seed={852} />
              <SBox x={-90} y={-120} w={180} h={50} r={10} fill={ORANGE_S} seed={853} />
              <SBox x={-90} y={-55} w={180} h={50} r={10} fill={CYAN_S} seed={854} />
              <SBox x={-90} y={10} w={180} h={50} r={10} fill={YEL_S} seed={855} />
              <SBox x={-90} y={75} w={180} h={50} r={10} fill={GREEN_S} seed={856} />
            </G>
          </Page>
          <Hand x={540} y={340} text="Simple question" size={74} font={HEAD} weight={800} t={t} at={w(B, "simple")} color={ORANGE} />
          <Chip t={t} at={w(B, "enough") - 0.3} x={540} y={800} text="a prompt is enough" size={46} fill={GREEN_S} rot={-1} />
          <Hand x={540} y={1000} text="Capable AI agent" size={74} font={HEAD} weight={800} t={t} at={w(B, "capable")} color={CYAN} />
          <Chip t={t} at={both} x={540} y={1640} text="YOU NEED BOTH" size={84} fill={YELLOW} rot={-2} />
          <Hand x={540} y={1460} text="prompt  +  context" size={52} t={t} at={both + 0.3} color={GREY} />
        </>
      )}
    </S>
  );
};

// ------------------------------------------------------------------ end card
export const SEnd: React.FC<{ t: number }> = ({ t }) => {
  const P = L(16);
  return (
    <S t={t} r={[SC.end[0], END + 1] as const} z1={1.06} fy={900}>
      <Page>
        <G t={t} at={SC.end[0] + 0.1} x={540} y={820} s={0.95}><Bot t={t} mood="happy" wave seed={3} /></G>
        <G t={t} at={w(P, "Follow") + 0.1} x={540} y={1330} rot={-2}>
          <SBox x={-290} y={-70} w={580} h={140} r={70} fill={ORANGE} seed={901} />
          <T x={0} y={4} size={74} color="#FFFFFF" font={HEAD} weight={800}>Follow</T>
        </G>
      </Page>
      <HeadSeq t={t} items={[{ text: "Follow for more", from: w(P, "Follow"), size: 96, top: 250, hl: [2] }]} />
      <Hand x={540} y={1520} text="Saud Ahmad" size={70} t={t} at={w(P, "more") + 0.2} color={CYAN} font={HEAD} weight={800} />
    </S>
  );
};
void clamp; void CYAN; void GREEN; void L0; void VOICE_END; void RED; void SBox; void SCirc;
