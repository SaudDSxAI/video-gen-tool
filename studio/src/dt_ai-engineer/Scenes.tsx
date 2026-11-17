import React from "react";
import { C, B, LS, LE, TH, TOTAL, FPS, clamp, eo, lerp, prog, w } from "./common";
import { Arrow, Bubble, Check, Chip, Header, Node, PictureCard, Say, Scene, VArrow } from "./Parts";

/* every moment something appears; used by the animation AND by the sound cues */
export const TM = {
  // intro
  q1: w("i1", "training"), q2: w("i1", "writing"), q3: w("i1", "building"),
  allOk: w("i2", "all"), none: w("i2", "none"), statement: w("i2", "engineer"), example: w("i3", "customer"),
  // 1
  n1: w("a1", "customer"), n2: w("a1", "application"), n3: w("a1", "model"), n4: w("a1", "shows"), simple: w("a1b", "sounds"),
  only: w("a2", "only"), eng: w("a2", "engineer"), code: w("a2", "code"), api: w("a2", "api"), errors: w("a2", "errors"), product: w("a2", "actual"),
  // 2
  ask: w("r1", "return"), unknown: w("r1", "might"), search: w("r1", "searches"), retr: w("r1", "retrieves"), pass: w("r1", "passes"), answer: w("r1", "answers"),
  source: w("r2", "show"), rag: w("r2", "retrieval-augmented"), c1: w("r3", "finds"), c2: w("r3", "supported"),
  // 3
  cancel: w("g1", "cancel"), s1: w("g1", "retrieve"), s2: w("g1", "check"), s3: w("g1", "call"), agent: w("g2", "agents"),
  access: w("g3", "access"), actions: w("g3", "actions"), refund: w("g3", "refund"), ordinary: w("g3", "ordinary"),
  // 4
  some: w("t1", "sometimes"), fraud: w("t1", "fraudulent"), existing: w("t2", "existing"), many: w("t2", "many"),
  f1: w("t2", "problem"), f2: w("t2", "data"), f3: w("t2", "cost"), f4: w("t2", "performance", 1),
  // 5
  b1: w("d1", "incorrect"), b2: w("d1", "slowly"), b3: w("d1", "expose"), b4: w("d1", "expensive"),
  l1: w("d2", "tests"), l2: w("d2", "evaluate"), l3: w("d2", "investigate"), l4: w("d2", "deploy"), l5: w("d2", "monitor"),
  m1: w("d2", "answer"), m2: w("d2", "response"), m3: w("d2", "cost"), keep: w("d2", "keeping"),
  // 6
  k1: w("l1", "python"), k2: w("l1", "apis"), k3: w("l1", "understand"), k4: w("l1", "explore"),
  p1: w("l2", "choose"), p2: w("l2", "build"), p3: w("l2", "learn"),
  // close
  r1: w("c1", "identify"), r2: w("c1", "choose"), r3: w("c1", "build"), r4: w("c1", "test"), r5: w("c1", "keep"),
  goal: w("c2", "goal"), made: w("c2", "build"), next: w("c2", "next"), sub: w("c2", "subscribe"),
};

const dim = (t: number, at: number, to = 0.4) => 1 - 0.65 * eo(prog(t, at, at + 0.4)) * (to ? 1 : 0);
type P = { t: number };

/* ---------------- intro ---------------- */
export const S0: React.FC<P> = ({ t }) => {
  const th = TH.dark;
  const end = B.s1;
  const cards = [["Training giant AI models", TM.q1, 470, "◎"], ["Writing complex code", TM.q2, 580, "</>"], ["Building chatbots with GPT", TM.q3, 690, "●●●"]] as const;
  const cardO = (1 - 0.65 * eo(prog(t, TM.none, TM.none + 0.4))) * (1 - eo(prog(t, TM.statement - 0.1, TM.statement + 0.25)));
  return (
    <Scene t={t} from={0} to={end} mode="dark">
      <Say t={t} at={0.15} x={80} y={52} w={900} text="SAUD AHMAD  ·  AI ENGINEERING" size={26} color={C.sand} weight={700} />
      <Say t={t} at={0.35} x={80} y={110} w={980} text="What AI Engineers Actually Do" size={104} color="#fff" serif />
      {cards.map(([label, at, y, ic], i) => (
        <React.Fragment key={i}>
          <Node t={t} at={at - 0.1} x={80} y={y} w={940} h={92} label="" th={th} o={cardO} />
          {t >= at - 0.1 && (
            <div style={{ position: "absolute", left: 80, top: y, width: 940, height: 92, opacity: cardO * clamp((t - at + 0.1) / 0.3), display: "flex", alignItems: "center", gap: 26, paddingLeft: 34, fontFamily: "DtInter", fontWeight: 700, fontSize: 38, color: "#fff" }}>
              <span style={{ width: 64, height: 64, borderRadius: 32, background: C.teal, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 800 }}>{ic}</span>
              <span>{label}</span>
            </div>
          )}
          <Check t={t} at={TM.allOk + i * 0.25} x={960} y={y + 46} r={26} />
        </React.Fragment>
      ))}
      {t >= TM.statement && (
        <div style={{ position: "absolute", left: 80, top: 470, width: 940, height: 300, borderRadius: 34, background: C.teal, opacity: eo(prog(t, TM.statement, TM.statement + 0.4)), transform: `translateY(${(1 - eo(prog(t, TM.statement, TM.statement + 0.45))) * 40}px)`, boxShadow: "0 20px 44px rgba(0,0,0,0.3)", display: "flex", alignItems: "center", padding: "0 52px", fontFamily: "DtDMSerif", fontSize: 58, lineHeight: 1.15, color: "#fff" }}>
          An AI engineer builds systems that use AI to solve real problems.
        </div>
      )}
      <Chip t={t} at={TM.example} x={80} y={812} text="Our example: a customer support assistant" bg={C.orange} size={34} />
      <PictureCard t={t} at={0.9} to={end} img="p1_intro" th={th} />
    </Scene>
  );
};

/* ---------------- helpers ---------------- */
const cw = (txt: string, size: number, pad = 26) => Math.round(txt.length * size * 0.56 + pad * 2);
const rowX = (txts: string[], size: number, gap: number, x0: number, pad = 26) => {
  const xs: number[] = []; let x = x0;
  txts.forEach((tx) => { xs.push(x); x += cw(tx, size, pad) + gap; });
  return xs;
};

/* ---------------- 1 build the application ---------------- */
export const S1: React.FC<P> = ({ t }) => {
  const th = TH.light, from = B.s1, to = B.s2;
  const NW = 215, GAP = 45, Y = 230, NH = 190, x = (i: number) => 80 + i * (NW + GAP);
  const aiGlow = t >= TM.only && t < TM.eng;
  const oth = (t >= TM.only && t < TM.eng) ? 0.5 : 1;
  const simpleO = 1 - prog(t, LS("a2") - 0.1, LS("a2") + 0.2);
  const labels = ["Application code", "API connection", "Error handling"];
  const xs = rowX(labels, 32, 16, 80);
  return (
    <Scene t={t} from={from} to={to} mode="light">
      <Header t={t} at={from + 0.2} no="1" title="Build the application" th={th} />
      <Node t={t} at={TM.n1} x={x(0)} y={Y} w={NW} h={NH} label="Customer message" size={30} th={th} o={oth} />
      <Arrow t={t} at={TM.n2 - 0.25} x1={x(0) + NW + 3} x2={x(1) - 3} y={Y + NH / 2} color={C.teal} dot={false} />
      <Node t={t} at={TM.n2} x={x(1)} y={Y} w={NW} h={NH} label="Our application" size={30} th={th} fill={C.slate} color="#fff" border={C.slate} o={oth} />
      <Arrow t={t} at={TM.n3 - 0.25} x1={x(1) + NW + 3} x2={x(2) - 3} y={Y + NH / 2} color={C.teal} dot={false} />
      <Node t={t} at={TM.n3} x={x(2)} y={Y} w={NW} h={NH} label="AI model" size={34} th={th} fill={C.teal} color="#fff" border={aiGlow ? C.orange : C.teal} glow={aiGlow} />
      <Arrow t={t} at={TM.n4 - 0.3} x1={x(2) + NW + 3} x2={x(3) - 3} y={Y + NH / 2} color={C.teal} dot={false} />
      <Node t={t} at={TM.n4} x={x(3)} y={Y} w={NW} h={NH} label="Reply" size={34} th={th} fill={C.green} color="#fff" border={C.green} o={oth} />
      <Chip t={t} at={TM.simple} x={80} y={490} text="Sounds simple, right?" bg={C.orange} size={46} pad={34} o={simpleO} />
      <Say t={t} at={TM.eng} x={80} y={480} w={1000} text="The engineer builds everything around the model:" size={44} color={th.text} />
      {labels.map((l, i) => <Chip key={i} t={t} at={[TM.code, TM.api, TM.errors][i]} x={xs[i]} y={640} text={l} bg={C.dark} size={32} />)}
      <Node t={t} at={TM.product} x={1130} y={680} w={720} h={150} label="AI model + engineering = a real product" size={40} th={th} fill={C.green} color="#fff" border={C.green} />
      <PictureCard t={t} at={from + 0.5} to={to} img="p2_customer" th={th} />
    </Scene>
  );
};

/* ---------------- 2 company knowledge (RAG) ---------------- */
export const S2: React.FC<P> = ({ t }) => {
  const th = TH.dark, from = B.s2, to = B.s3;
  const NW = 215, GAP = 45, Y = 410, NH = 190, x = (i: number) => 80 + i * (NW + GAP);
  const cl = ["Right information found?", "Answer supported by it?"];
  const cx = rowX(cl, 34, 20, 80);
  return (
    <Scene t={t} from={from} to={to} mode="dark">
      <Header t={t} at={from + 0.2} no="2" title="Give it company knowledge" th={th} />
      <Bubble t={t} at={TM.ask} x={80} y={170} w={760} text="Can I return a product after 30 days?" bg="#fff" color={C.ink} size={42} />
      <Chip t={t} at={TM.unknown} x={80} y={325} text="The model doesn't know our policy" bg={C.orange} size={34} />
      <Node t={t} at={TM.search} x={x(0)} y={Y} w={NW} h={NH} label="Search company documents" size={28} th={th} fill={C.slate} color="#fff" border="rgba(255,255,255,0.4)" />
      <Arrow t={t} at={TM.retr - 0.25} x1={x(0) + NW + 3} x2={x(1) - 3} y={Y + NH / 2} color={C.tealL} dot={false} />
      <Node t={t} at={TM.retr} x={x(1)} y={Y} w={NW} h={NH} label="Relevant passages" size={30} th={th} />
      <Arrow t={t} at={TM.pass - 0.25} x1={x(1) + NW + 3} x2={x(2) - 3} y={Y + NH / 2} color={C.tealL} dot={false} />
      <Node t={t} at={TM.pass} x={x(2)} y={Y} w={NW} h={NH} label="AI model" size={34} th={th} fill={C.teal} color="#fff" border={C.tealL} />
      <Arrow t={t} at={TM.answer - 0.3} x1={x(2) + NW + 3} x2={x(3) - 3} y={Y + NH / 2} color={C.tealL} dot={false} />
      <Node t={t} at={TM.answer} x={x(3)} y={Y} w={NW} h={NH} label="Answer" size={34} th={th} fill={C.green} color="#fff" border={C.green} />
      <Chip t={t} at={TM.source} x={640} y={635} text="+ Source: return policy" bg="#fff" color={C.dark} size={30} />
      <Node t={t} at={TM.rag} x={1130} y={680} w={720} h={130} label="RAG = Retrieval-Augmented Generation" size={36} th={th} fill={C.tealD} color="#fff" border={C.tealL} />
      <Chip t={t} at={TM.c1} x={cx[0]} y={740} text={cl[0]} bg="rgba(255,255,255,0.16)" size={34} />
      <Chip t={t} at={TM.c2} x={cx[1]} y={740} text={cl[1]} bg="rgba(255,255,255,0.16)" size={34} />
      <PictureCard t={t} at={from + 0.5} to={to} img="p3_documents" th={th} />
    </Scene>
  );
};

/* ---------------- 3 actions (agents) ---------------- */
export const S3: React.FC<P> = ({ t }) => {
  const th = TH.light, from = B.s3, to = B.s4;
  const NW = 290, GAP = 55, Y = 330, NH = 180, x = (i: number) => 80 + i * (NW + GAP);
  const al = ["Control what it can access", "Limit what it can do"];
  const ax = rowX(al, 34, 16, 80);
  return (
    <Scene t={t} from={from} to={to} mode="light">
      <Header t={t} at={from + 0.2} no="3" title="Let the AI take actions" th={th} />
      <Bubble t={t} at={TM.cancel} x={80} y={175} w={600} text="Cancel my last order." bg={C.dark} color="#fff" size={44} />
      <Node t={t} at={TM.s1} x={x(0)} y={Y} w={NW} h={NH} label="Retrieve the order" size={32} th={th} />
      <Arrow t={t} at={TM.s2 - 0.25} x1={x(0) + NW + 4} x2={x(1) - 4} y={Y + NH / 2} color={C.teal} dot={false} />
      <Node t={t} at={TM.s2} x={x(1)} y={Y} w={NW} h={NH} label="Check the cancellation rules" size={30} th={th} />
      <Arrow t={t} at={TM.s3 - 0.25} x1={x(1) + NW + 4} x2={x(2) - 4} y={Y + NH / 2} color={C.teal} dot={false} />
      <Node t={t} at={TM.s3} x={x(2)} y={Y} w={NW} h={NH} label="Call a tool to cancel" size={32} th={th} fill={C.teal} color="#fff" border={C.teal} />
      <Chip t={t} at={TM.agent} x={80} y={550} text="AI agent = uses tools, takes several steps" bg={C.dark} size={36} pad={30} />
      <Chip t={t} at={TM.access} x={ax[0]} y={660} text={al[0]} bg={C.slate} size={34} />
      <Chip t={t} at={TM.actions} x={ax[1]} y={660} text={al[1]} bg={C.slate} size={34} />
      <Node t={t} at={TM.refund} x={1130} y={670} w={720} h={100} label="Refund? A person approves it" size={36} th={th} fill={C.orange} color="#fff" border={C.orange} />
      <Node t={t} at={TM.ordinary} x={1130} y={790} w={720} h={100} label="Ordinary code is often better" size={36} th={th} fill={C.green} color="#fff" border={C.green} />
      <PictureCard t={t} at={from + 0.5} to={to} img="p4_agent" th={th} />
    </Scene>
  );
};

/* ---------------- 4 train or use ---------------- */
export const S4: React.FC<P> = ({ t }) => {
  const th = TH.dark, from = B.s4, to = B.s5;
  const panel = (at: number, x0: number, title: string, sub: string, subAt: number, col: string) => {
    if (t < at) return null;
    const p = eo(prog(t, at, at + 0.5));
    return (
      <div style={{ position: "absolute", left: x0, top: 200, width: 480, height: 380, borderRadius: 32, background: "rgba(255,255,255,0.1)", border: `3px solid ${col}`, opacity: p, transform: `translateY(${(1 - p) * 40}px)`, padding: "40px 36px", boxShadow: "0 18px 40px rgba(0,0,0,0.25)" }}>
        <div style={{ fontFamily: "DtDMSerif", fontSize: 66, color: "#fff", lineHeight: 1.05 }}>{title}</div>
        <div style={{ marginTop: 28, fontFamily: "DtInter", fontWeight: 600, fontSize: 36, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", opacity: eo(prog(t, subAt, subAt + 0.4)) }}>{sub}</div>
      </div>
    );
  };
  const fl = ["The problem", "The data", "The cost", "Performance"];
  const fx = rowX(fl, 36, 16, 80);
  return (
    <Scene t={t} from={from} to={to} mode="dark">
      <Header t={t} at={from + 0.2} no="4" title="Do engineers train models?" th={th} />
      {panel(TM.some, 80, "Sometimes", "e.g. spot fraud, learning from past transactions", TM.fraud, C.sand)}
      {panel(TM.existing - 0.2, 590, "Often not", "Use an existing model: integrate it, improve it, evaluate it", TM.existing, C.tealL)}
      <Say t={t} at={TM.f1 - 0.5} x={80} y={625} w={1000} text="The right approach depends on:" size={38} color="rgba(255,255,255,0.85)" />
      {fl.map((l, i) => <Chip key={i} t={t} at={[TM.f1, TM.f2, TM.f3, TM.f4][i]} x={fx[i]} y={705} text={l} bg={C.teal} size={36} />)}
      <PictureCard t={t} at={from + 0.5} to={to} img="p1_intro" th={th} z1={1.12} px={-30} />
    </Scene>
  );
};

/* ---------------- 5 test, deploy, maintain ---------------- */
export const S5: React.FC<P> = ({ t }) => {
  const th = TH.light, from = B.s5, to = B.s6;
  const probs: [string, number][] = [["Wrong answers", TM.b1], ["Too slow", TM.b2], ["Data exposed", TM.b3], ["Costly", TM.b4]];
  const steps: [string, number][] = [["Create tests", TM.l1], ["Evaluate", TM.l2], ["Investigate failures", TM.l3], ["Deploy", TM.l4], ["Monitor", TM.l5]];
  const tiles: [string, number, number[]][] = [["Answer quality", TM.m1, [0.5, 0.7, 0.85, 0.95]], ["Response time", TM.m2, [0.9, 0.7, 0.5, 0.4]], ["Cost", TM.m3, [0.8, 0.6, 0.5, 0.45]]];
  return (
    <Scene t={t} from={from} to={to} mode="light">
      <Header t={t} at={from + 0.2} no="5" title="Test it. Deploy it. Maintain it." th={th} />
      <Say t={t} at={from + 0.7} x={80} y={150} w={1000} text="Demos hide problems that real users find:" size={34} color={th.sub} weight={600} />
      {probs.map(([l, at], i) => (
        <React.Fragment key={i}>
          <Node t={t} at={at} x={80 + i * 250} y={205} w={230} h={120} label={l} size={31} th={th} border={C.orange} />
          <Check t={t} at={at + 0.15} x={80 + i * 250 + 212} y={211} r={22} bad />
        </React.Fragment>
      ))}
      {steps.map(([l, at], i) => (
        <Node key={i} t={t} at={at} x={80 + i * 198} y={375} w={188} h={125} label={l} size={29} th={th} fill={i < 3 ? C.slate : C.teal} color="#fff" border={i < 3 ? C.slate : C.teal} />
      ))}
      {tiles.map(([l, at, bars], i) => {
        if (t < at) return null;
        const p = eo(prog(t, at, at + 0.45)), x0 = 80 + i * 335;
        return (
          <div key={i} style={{ position: "absolute", left: x0, top: 530, width: 310, height: 235, borderRadius: 26, background: "#fff", border: `3px solid ${C.border}`, boxShadow: "0 12px 26px rgba(0,0,0,0.1)", opacity: p, transform: `translateY(${(1 - p) * 30}px)`, padding: "22px 26px" }}>
            <div style={{ fontFamily: "DtInter", fontWeight: 700, fontSize: 32, color: C.ink }}>{l}</div>
            <div style={{ position: "absolute", left: 28, bottom: 22, display: "flex", alignItems: "flex-end", gap: 18 }}>
              {bars.map((b, k) => <div key={k} style={{ width: 52, height: 120 * b * eo(prog(t, at + 0.2 + k * 0.12, at + 0.7 + k * 0.12)), background: i === 0 ? C.teal : i === 1 ? C.slate : C.sand, borderRadius: 8 }} />)}
            </div>
          </div>
        );
      })}
      <Node t={t} at={TM.keep} x={1130} y={680} w={720} h={130} label="Build it, then keep it reliable" size={40} th={th} fill={C.dark} color="#fff" border={C.dark} />
      <PictureCard t={t} at={from + 0.5} to={to} img="p5_monitoring" th={th} />
    </Scene>
  );
};

/* ---------------- 6 what to learn ---------------- */
export const S6: React.FC<P> = ({ t }) => {
  const th = TH.dark, from = B.s6, to = B.s7;
  const rows: [string, string, number][] = [
    ["1", "Python", TM.k1], ["2", "APIs, databases, Git, software basics", TM.k2],
    ["3", "Machine learning and how to evaluate models", TM.k3], ["4", "Language models, RAG, AI agents, deployment", TM.k4],
  ];
  const pl = ["Choose a real problem", "Build something small", "Learn as you go"];
  const px = rowX(pl, 32, 16, 80);
  return (
    <Scene t={t} from={from} to={to} mode="dark">
      <Header t={t} at={from + 0.2} no="6" title="What should you learn?" th={th} />
      {rows.map(([n, l, at], i) => (
        <React.Fragment key={i}>
          <Node t={t} at={at} x={80 + i * 30} y={180 + i * 128} w={960 - i * 30} h={112} label="" th={th} fill={i === 3 ? C.teal : "rgba(255,255,255,0.1)"} border={i === 3 ? C.tealL : "rgba(255,255,255,0.25)"} />
          {t >= at && (
            <div style={{ position: "absolute", left: 80 + i * 30, top: 180 + i * 128, height: 112, width: 960 - i * 30, display: "flex", alignItems: "center", gap: 24, paddingLeft: 26, paddingRight: 20, opacity: clamp((t - at) / 0.35), fontFamily: "DtInter", fontWeight: 700, fontSize: 36, lineHeight: 1.15, color: "#fff" }}>
              <span style={{ flex: "0 0 62px", height: 62, borderRadius: 31, background: C.orange, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "DtDMSerif", fontSize: 34, fontWeight: 400 }}>{n}</span>
              <span>{l}</span>
            </div>
          )}
        </React.Fragment>
      ))}
      {pl.map((l, i) => <Chip key={i} t={t} at={[TM.p1, TM.p2, TM.p3][i]} x={px[i]} y={735} text={l} bg={C.sand} color={C.deep} size={32} />)}
      <PictureCard t={t} at={from + 0.5} to={to} img="p6_learn" th={th} />
    </Scene>
  );
};

/* ---------------- close ---------------- */
export const S7: React.FC<P> = ({ t }) => {
  const th = TH.teal, from = B.s7, to = TOTAL / FPS + 1;
  const rows: [string, number][] = [["Identify a problem", TM.r1], ["Choose the right AI approach", TM.r2], ["Build the software around it", TM.r3], ["Test the results", TM.r4], ["Keep it working in the real world", TM.r5]];
  const rowO = 1 - eo(prog(t, TM.goal - 0.15, TM.goal + 0.25));
  const pulse = 1 + 0.05 * Math.sin((t - TM.sub) * 6);
  return (
    <Scene t={t} from={from} to={to} mode="teal">
      <Say t={t} at={from + 0.2} x={80} y={60} w={1000} text="So, what does an AI engineer do?" size={70} color="#fff" serif to={TM.goal - 0.15} />
      {rows.map(([l, at], i) => (
        <React.Fragment key={i}>
          <Node t={t} at={at} x={80} y={200 + i * 124} w={980} h={104} label="" th={th} o={rowO} />
          {t >= at && (
            <div style={{ position: "absolute", left: 80, top: 200 + i * 124, width: 980, height: 104, display: "flex", alignItems: "center", gap: 24, paddingLeft: 26, opacity: clamp((t - at) / 0.35) * rowO, fontFamily: "DtInter", fontWeight: 700, fontSize: 40, color: "#fff" }}>
              <span style={{ flex: "0 0 58px", height: 58, borderRadius: 29, background: C.orange, display: "inline-flex", alignItems: "center", justifyContent: "center", fontFamily: "DtDMSerif", fontSize: 32, fontWeight: 400 }}>{i + 1}</span>
              <span>{l}</span>
            </div>
          )}
        </React.Fragment>
      ))}
      <Say t={t} at={TM.made} x={80} y={190} w={1000} text="Build something useful that people can rely on." size={92} color="#fff" serif />
      <Say t={t} at={TM.next} x={80} y={600} w={1000} text="Next video: we build a small AI application together." size={48} color="rgba(255,255,255,0.95)" weight={600} />
      {t >= TM.sub && (
        <div style={{ position: "absolute", left: 80, top: 760, transform: `scale(${pulse})`, transformOrigin: "0 50%", background: C.orange, color: "#fff", fontFamily: "DtInter", fontWeight: 800, fontSize: 46, padding: "22px 54px", borderRadius: 60, boxShadow: "0 14px 30px rgba(0,0,0,0.3)", opacity: eo(prog(t, TM.sub, TM.sub + 0.3)) }}>Subscribe</div>
      )}
      <PictureCard t={t} at={from + 0.4} to={to} img="p7_close" th={th} />
    </Scene>
  );
};
