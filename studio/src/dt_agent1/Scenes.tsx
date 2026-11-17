import React from "react";
import { Img } from "remotion";
import { BRUSH } from "./fonts";
import { C, LS, LE, P, clamp, eb, eo, prog, w } from "./common";
import { Arrow, Pic, Pop, Sc, Sketch, T, Tag, Title, Under, img } from "./Parts";

/* ===== times (seconds) pulled from the spoken words; each P() also becomes a sound cue ===== */
export const TM = {
  // hook
  tells: P(1, "tells"), does: P(1, "actually"),
  flight: LS(2), chatbot: LS(3), how: P(3, "how", 0, "ping"),
  agent: LS(4), search: P(4, "search"), compare: P(4, "compare"), check: P(4, "check"), present: P(4, "present"),
  diff: LS(5), brk: LS(6),
  // 1 chatbot / workflow / agent
  s1: LS(7), chat: P(7, "chatbot"), ask: P(9, "ask"), answer: P(9, "answers", 0, "ping"),
  wf: P(7, "workflow"), one: P(11, "one"), two: P(11, "two"), three: P(11, "three"), designed: P(12, "designed", 0, "ping"),
  ag: P(7, "agent"), decide: P(13, "decide", 0, "ping"),
  ex: LS(14), exSearch: P(14, "search"), exNone: P(14, "doesn't", 0, "ping"), exChange: P(14, "change"), exAgain: P(14, "again", 0, "ok"),
  key: LS(15), adapt: P(15, "adapt"), fixed: P(15, "fixed"),
  // 2 components
  s2: LS(16), model: P(17, "model"), brain: P(18, "brain", 0, "ping"), tools: P(20, "tools"), tl: P(21, "searching"), tl2: P(21, "database"), tl3: P(21, "API"),
  instr: P(22, "instructions"), goal: P(23, "goal"), req: P(23, "requirements"), bound: P(23, "boundaries"),
  fx: LS(24), fxModel: P(24, "model"), fxTool: P(24, "search", 1), fxInstr: P(24, "instructions"), together: P(25, "together", 0, "ok"),
  // 3 loop
  s3: LS(26), loop: P(27, "loop"), recv: P(28, "receives"), g500: P(29, "500"),
  dec: P(30, "decides"), act: P(30, "uses"), obs: P(31, "checks"), pres: P(32, "present", 0, "ok"),
  but: P(33, "what", 0, "ping"), try: P(34, "try"), airports: P(34, "airports"), new: P(35, "checks"),
  cycle: P(36, "cycle"), limit: P(36, "limit"), help: P(36, "help"),
  remember: LS(37), w1: LS(38), w2: LS(39), w3: LS(40), w4: LS(41), basic: LS(42),
  // 4 when
  s4: LS(43), not: P(43, "not"), q1: P(44, "capital"), a1: P(44, "chatbot"), q2: P(45, "fixed"), a2: P(45, "workflow"),
  q3: P(46, "multiple"), a3: P(46, "agent"), goalIs: LS(47), simplest: P(48, "simplest"),
  // 5 limits
  s5: LS(49), mis: P(50, "misunderstand", 0, "ping"), wrong: P(50, "incorrect", 0, "ping"), stuck: P(50, "stuck", 0, "ping"), cost: P(51, "cost", 0, "ping"), longer: P(51, "longer", 0, "ping"),
  testing: P(52, "testing", 0, "ok"), limits: P(52, "limits", 0, "ok"), safe: P(52, "safeguards", 0, "ok"), approve: P(53, "approval", 0, "ok"),
  // 6 recap
  s6: LS(54), r1: P(55, "chatbot"), r2: P(56, "workflow"), r3: P(57, "agent"), next: LS(58), nextTools: P(58, "tools"), end: LS(59),
};

const rot = (i: number) => (i % 2 ? 0.8 : -0.8);

/* ---------------- hook ---------------- */
export const S0: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Sc t={t} from={0.3} to={LE(1) + 0.1}>
      <Pop t={t} at={TM.tells - 0.5} x={110} y={210} w={760} h={460}>
        <Sketch w={760} h={460} color={C.ink} />
        <div style={{ position: "absolute", left: 60, top: 50 }}>
          <T size={70} font="hand" color={C.grey}>AI that</T>
          <T size={190} style={{ marginTop: 4 }}>TELLS</T>
          <T size={64} font="hand" color={C.grey}>you what to do</T>
        </div>
      </Pop>
      <Pop t={t} at={TM.does - 0.5} x={1050} y={210} w={760} h={460}>
        <Sketch w={760} h={460} color={C.mint} />
        <div style={{ position: "absolute", left: 60, top: 50 }}>
          <T size={70} font="hand" color={C.grey}>AI that</T>
          <T size={190} color={C.mint} style={{ marginTop: 4 }}>DOES</T>
          <T size={64} font="hand" color={C.grey}>the work</T>
        </div>
      </Pop>
      <Pop t={t} at={TM.tells - 0.1} x={895} y={380} dy={0}><T size={88} font="hand" color={C.dim}>vs</T></Pop>
    </Sc>
    <Sc t={t} from={TM.flight - 0.05} to={LE(2) + 0.1}>
      <Pic t={t} at={TM.flight} name="hook" x={330} y={90} w={1180} />
    </Sc>
    <Sc t={t} from={TM.chatbot - 0.05} to={LE(3) + 0.1}>
      <Pic t={t} at={TM.chatbot} name="chatbot" x={150} y={190} w={560} />
      <Pop t={t} at={TM.chatbot + 0.5} x={860} y={250} w={880} h={420}>
        <Sketch w={880} h={420} color={C.ink} dash />
        <div style={{ position: "absolute", left: 48, top: 36 }}>
          <T size={30} font="mono" color={C.dim}>how to find a flight:</T>
          <T size={64} style={{ marginTop: 18, opacity: prog(t, TM.how - 0.2, TM.how + 0.2) }}>1. open a travel site</T>
          <T size={64} style={{ marginTop: 6, opacity: prog(t, TM.how + 0.5, TM.how + 0.9) }}>2. enter your dates</T>
          <T size={64} style={{ marginTop: 6, opacity: prog(t, TM.how + 0.9, TM.how + 1.3) }}>3. compare prices</T>
        </div>
      </Pop>
      <Tag t={t} at={TM.chatbot + 0.6} x={860} y={700} />
    </Sc>
    <Sc t={t} from={TM.agent - 0.05} to={LE(4) + 0.1}>
      <Pic t={t} at={TM.agent} name="robot" x={110} y={120} w={640} />
      {[["Search flights", TM.search], ["Compare prices", TM.compare], ["Check your requirements", TM.check], ["Present the best options", TM.present]].map(([txt, at], i) => (
        <Pop key={i} t={t} at={at as number - 0.05} x={850} y={165 + i * 160} w={950} h={120}>
          <svg width={86} height={86} style={{ position: "absolute", left: 0, top: 12, filter: "url(#wob)" }}>
            <rect x={6} y={6} width={74} height={74} rx={14} fill="none" stroke={C.mint} strokeWidth={6} />
            <path d="M22 44 L38 60 L66 24" stroke={C.mint} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <T size={82} style={{ position: "absolute", left: 120, top: 8 }}>{txt}</T>
        </Pop>
      ))}
    </Sc>
    <Sc t={t} from={TM.diff - 0.05} to={LE(6) + 0.1}>
      <Pop t={t} at={TM.diff} x={160} y={250} w={1600} dy={40}>
        <T size={150} style={{ textAlign: "center", lineHeight: 1.0 }}>So, what makes an <span style={{ color: C.mint }}>AI agent</span> different?</T>
      </Pop>
      <Under t={t} at={TM.diff + 1.2} x={520} y={600} w={900} />
      <Pop t={t} at={TM.brk} x={600} y={680} w={720}><T size={86} font="hand" color={C.grey} style={{ textAlign: "center" }}>Let&apos;s break it down.</T></Pop>
    </Sc>
  </>
);

/* ---------------- 1: chatbot vs workflow vs agent ---------------- */
const Col: React.FC<{ t: number; at: number; x: number; label: string; color?: string; note?: React.ReactNode; out: number; children?: React.ReactNode }> = ({ t, at, x, label, color = C.ink, note, out, children }) => (
  <Pop t={t} at={at - 0.1} x={x} y={190} w={540} h={640} out={out}>
    <Sketch w={540} h={640} color={color} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 30, textAlign: "center" }}><T size={92} color={color}>{label}</T></div>
    {children}
    <div style={{ position: "absolute", left: 20, right: 20, bottom: 36, textAlign: "center" }}>{note}</div>
  </Pop>
);

export const S1: React.FC<{ t: number }> = ({ t }) => {
  const out = TM.ex - 0.1;
  const steps: [string, number][] = [["Step 1", TM.one], ["Step 2", TM.two], ["Step 3", TM.three]];
  const exNodes: { at: number; x: number; title: string; sub: string; color: string }[] = [
    { at: TM.exSearch, x: 110, title: "Search flights", sub: "first try", color: C.mint },
    { at: TM.exNone, x: 550, title: "Nothing in budget", sub: "over the limit", color: C.amber },
    { at: TM.exChange, x: 990, title: "Change the search", sub: "new criteria", color: C.mint },
    { at: TM.exAgain, x: 1430, title: "Try again", sub: "and check", color: C.mint },
  ];
  return (
    <>
      <Sc t={t} from={TM.s1 - 0.05} to={TM.ex - 0.1}>
        <Title t={t} at={TM.s1 + 0.3} text="Chatbot  vs  Workflow  vs  Agent" w={1180} />
        <Col t={t} at={TM.chat} x={90} label="Chatbot" out={out} note={<T size={56} font="hand" color={C.grey} style={{ opacity: prog(t, TM.ask, TM.ask + 0.3) }}>you ask, it answers</T>}>
          <Img src={img("chatbot")} style={{ position: "absolute", left: 95, top: 140, width: 350 }} />
        </Col>
        <Col t={t} at={TM.wf} x={690} label="Workflow" out={out} note={<T size={56} font="hand" color={C.grey} style={{ opacity: prog(t, TM.designed - 0.2, TM.designed + 0.2) }}>the process is designed</T>}>
          <Img src={img("workflow")} style={{ position: "absolute", left: 30, top: 120, width: 480 }} />
          {steps.map(([txt, at], i) => (
            <Pop key={i} t={t} at={at} x={30 + i * 170} y={430} w={150} h={84} dy={12}>
              <Sketch w={150} h={84} color={C.ink} r={18} sw={4} />
              <T size={42} font="hand" style={{ textAlign: "center", marginTop: 20 }}>{txt}</T>
            </Pop>
          ))}
        </Col>
        <Col t={t} at={TM.ag} x={1290} label="AI Agent" color={C.mint} out={out} note={<T size={56} font="hand" color={C.mint} style={{ opacity: prog(t, TM.decide, TM.decide + 0.3) }}>decides what to do next</T>}>
          <Img src={img("robot")} style={{ position: "absolute", left: 85, top: 120, width: 370 }} />
        </Col>
      </Sc>
      <Sc t={t} from={TM.ex - 0.05} to={TM.key - 0.1}>
        <Title t={t} at={TM.ex + 0.1} text="Example: the agent adapts" w={950} />
        <Tag t={t} at={TM.ex + 0.3} x={1380} y={130} />
        {exNodes.map((n, i) => (
          <React.Fragment key={i}>
            <Pop t={t} at={n.at - 0.1} x={n.x} y={330} w={340} h={220}>
              <Sketch w={340} h={220} color={n.color} />
              <div style={{ position: "absolute", left: 0, right: 0, top: 36, textAlign: "center", padding: "0 10px" }}>
                <T size={52} color={n.color}>{n.title}</T>
                <T size={44} font="hand" color={C.grey} style={{ marginTop: 10 }}>{n.sub}</T>
              </div>
            </Pop>
            {i < 3 && <Arrow t={t} at={exNodes[i + 1].at - 0.3} x1={n.x + 350} y1={440} x2={n.x + 430} y2={440} color={i === 0 ? C.amber : C.mint} dur={0.3} />}
          </React.Fragment>
        ))}
      </Sc>
      <Sc t={t} from={TM.key - 0.05} to={LE(15) + 0.2}>
        <Pop t={t} at={TM.key} x={100} y={60} w={1500}>
          <T size={84}>The key difference: an agent can <span style={{ color: C.mint }}>adapt</span> its steps</T>
        </Pop>
        <Under t={t} at={TM.adapt} x={1060} y={150} w={400} />
        <Pop t={t} at={TM.fixed - 0.3} x={100} y={560} w={380}><T size={74} color={C.grey}>Workflow</T><T size={44} font="hand" color={C.dim}>one fixed path</T></Pop>
        <Arrow t={t} at={TM.fixed} x1={520} y1={620} x2={1720} y2={620} color={C.ink} dur={1.2} />
        {[620, 900, 1180, 1460].map((x, i) => <Pop key={i} t={t} at={TM.fixed + 0.3 + i * 0.25} x={x - 22} y={598} dy={0}><div style={{ width: 44, height: 44, borderRadius: 22, border: `5px solid ${C.ink}`, filter: "url(#wob)" }} /></Pop>)}
        <Pop t={t} at={TM.adapt - 0.2} x={100} y={300} w={380}><T size={74} color={C.mint}>Agent</T><T size={44} font="hand" color={C.mint}>adapts as it goes</T></Pop>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, filter: "url(#wob)" }}>
          <path d="M520 360 L760 360 Q860 210 980 300 Q1090 380 1180 440 Q1300 500 1400 360 L1700 360" stroke={C.mint} strokeWidth={7} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - eo(prog(t, TM.adapt, TM.adapt + 1.8))} />
          <path d="M980 300 L1060 210 M1060 210 L1140 260" stroke={C.amber} strokeWidth={5} strokeDasharray="10 10" fill="none" strokeLinecap="round" opacity={prog(t, TM.adapt + 1.0, TM.adapt + 1.4)} />
        </svg>
      </Sc>
    </>
  );
};

/* ---------------- 2: three components ---------------- */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const act = (a: number, b: number) => t >= a - 0.1 && t < b;
  const allOn = t >= TM.fx - 0.1;
  const cards = [
    { at: TM.model, y: 130, n: "1", title: "Model", color: act(TM.model, LS(20)) || allOn ? C.mint : C.ink,
      desc: <span style={{ opacity: prog(t, TM.brain - 0.1, TM.brain + 0.3) }}>the brain</span>, ex: "decides what to search for", exAt: TM.fxModel },
    { at: TM.tools, y: 370, n: "2", title: "Tools", color: act(TM.tools, LS(22)) || allOn ? C.mint : C.ink,
      desc: <>
        <span style={{ opacity: prog(t, TM.tl - 0.1, TM.tl + 0.3) }}>web search</span>{"  ·  "}
        <span style={{ opacity: prog(t, TM.tl2 - 0.1, TM.tl2 + 0.3) }}>database</span>{"  ·  "}
        <span style={{ opacity: prog(t, TM.tl3 - 0.1, TM.tl3 + 0.3) }}>API</span></>, ex: "finds available flights", exAt: TM.fxTool },
    { at: TM.instr, y: 610, n: "3", title: "Instructions", color: act(TM.instr, LS(24)) || allOn ? C.mint : C.ink,
      desc: <>
        <span style={{ opacity: prog(t, TM.goal - 0.1, TM.goal + 0.3) }}>goal</span>{"  ·  "}
        <span style={{ opacity: prog(t, TM.req - 0.1, TM.req + 0.3) }}>requirements</span>{"  ·  "}
        <span style={{ opacity: prog(t, TM.bound - 0.1, TM.bound + 0.3) }}>boundaries</span></>, ex: "budget + travel preferences", exAt: TM.fxInstr },
  ];
  return (
    <Sc t={t} from={TM.s2 - 0.05} to={LE(25) + 0.2}>
      <Title t={t} at={TM.s2 + 0.3} text="An agent has 3 parts" w={760} />
      <Pic t={t} at={TM.s2 + 0.4} name="tools" x={80} y={190} w={850} />
      <Pop t={t} at={TM.together - 0.2} x={80} y={730} w={860}>
        <T size={50} font="hand" color={C.grey} style={{ textAlign: "center" }}>model + tools + instructions</T>
        <T size={76} color={C.mint} style={{ textAlign: "center", marginTop: 2 }}>= works toward a goal</T>
      </Pop>
      <Tag t={t} at={TM.fx} x={1010} y={72} />
      {cards.map((c, i) => (
        <Pop key={i} t={t} at={c.at - 0.15} x={1010} y={c.y} w={810} h={215}>
          <Sketch w={810} h={215} color={c.color} />
          <div style={{ position: "absolute", left: 30, top: 28, width: 70, height: 70, borderRadius: 35, border: `5px solid ${c.color}`, filter: "url(#wob)" }} />
          <T size={50} font="hand" color={c.color} style={{ position: "absolute", left: 30, top: 38, width: 70, textAlign: "center" }}>{c.n}</T>
          <T size={80} color={c.color} style={{ position: "absolute", left: 130, top: 14 }}>{c.title}</T>
          <T size={46} font="hand" color={C.grey} style={{ position: "absolute", left: 130, top: 100 }}>{c.desc}</T>
          <T size={44} font="hand" color={C.mint} style={{ position: "absolute", left: 130, top: 152, opacity: prog(t, c.exAt - 0.1, c.exAt + 0.3) }}>{"↳ "}{c.ex}</T>
        </Pop>
      ))}
    </Sc>
  );
};

/* ---------------- 3: the loop ---------------- */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const nodes = [
    { k: "D", label: "DECIDE", x: 520, y: 310 }, { k: "A", label: "ACT", x: 810, y: 520 },
    { k: "O", label: "OBSERVE", x: 520, y: 730 }, { k: "R", label: "REPEAT", x: 230, y: 520 },
  ];
  const wins: [string, number, number][] = [
    ["D", TM.dec, TM.act], ["A", TM.act, TM.obs], ["O", TM.obs, TM.but], ["D", TM.try, TM.airports], ["A", TM.airports, TM.new], ["O", TM.new, TM.cycle],
    ["D", TM.w1, TM.w2], ["A", TM.w2, TM.w3], ["O", TM.w3, TM.w4], ["R", TM.w4, TM.basic],
  ];
  const on = (k: string) => wins.some(([n, a, b]) => n === k && t >= a && t < b);
  const logOut = TM.remember - 0.1;
  const logLines: { at: number; k: string; v: string; color?: string }[] = [
    { at: TM.g500, k: "GOAL", v: "flight under $500" },
    { at: TM.dec, k: "Decide", v: "search these dates" },
    { at: TM.act, k: "Act", v: "search_flights()" },
    { at: TM.obs, k: "Observe", v: "checking results" },
    { at: TM.pres, k: "→", v: "options found: show you", color: C.mint },
    { at: TM.but, k: "Observe", v: "every flight over $500", color: C.amber },
    { at: TM.try, k: "Decide", v: "other dates / airports" },
    { at: TM.airports, k: "Act", v: "search_flights()" },
    { at: TM.new, k: "Observe", v: "new results" },
  ];
  const pills: [string, number][] = [["done", TM.cycle], ["limit reached", TM.limit], ["needs you", TM.help]];
  const big: [string, number][] = [["Decide.", TM.w1], ["Act.", TM.w2], ["Observe.", TM.w3], ["Repeat.", TM.w4]];
  return (
    <Sc t={t} from={TM.s3 - 0.05} to={TM.basic - 0.05}>
      <Title t={t} at={TM.s3 + 0.3} text="The agent loop" w={520} />
      {nodes.map((n, i) => (
        <Pop key={n.k} t={t} at={TM.s3 + 0.5 + i * 0.15} x={n.x - 125} y={n.y - 52} w={250} h={104}>
          <Sketch w={250} h={104} color={on(n.k) ? C.mint : C.ink} fill={on(n.k) ? C.mint : "transparent"} r={26} />
          <T size={60} color={on(n.k) ? C.navy : C.ink} style={{ textAlign: "center", marginTop: 20, position: "relative" }}>{n.label}</T>
        </Pop>
      ))}
      <Arrow t={t} at={TM.s3 + 1.3} x1={640} y1={345} x2={745} y2={450} dur={0.35} />
      <Arrow t={t} at={TM.s3 + 1.5} x1={745} y1={600} x2={640} y2={705} dur={0.35} />
      <Arrow t={t} at={TM.s3 + 1.7} x1={400} y1={705} x2={295} y2={600} dur={0.35} />
      <Arrow t={t} at={TM.s3 + 1.9} x1={295} y1={450} x2={400} y2={345} dur={0.35} />
      <Pop t={t} at={TM.recv - 0.1} x={410} y={462} w={220} h={116}>
        <T size={64} color={C.mint} style={{ textAlign: "center" }}>GOAL</T>
        <T size={36} font="hand" color={C.grey} style={{ textAlign: "center", opacity: prog(t, TM.g500, TM.g500 + 0.3) }}>flight &lt; $500</T>
      </Pop>
      <Pop t={t} at={TM.recv} x={1100} y={170} w={730} h={640} out={logOut}>
        <Sketch w={730} h={640} color={C.dim} dash />
        <T size={22} font="mono" color={C.dim} style={{ position: "absolute", left: 28, top: 20, letterSpacing: 2 }}>EXAMPLE (ILLUSTRATION)</T>
        {logLines.map((l, i) => {
          const o = prog(t, l.at - 0.05, l.at + 0.25);
          return (
            <div key={i} style={{ position: "absolute", left: 30, top: 74 + i * 52, opacity: o, transform: `translateX(${(1 - o) * 16}px)`, whiteSpace: "nowrap" }}>
              <T size={28} font="mono" color={l.color ?? C.ink}><span style={{ color: l.color ?? C.mint, display: "inline-block", width: 150, fontWeight: 700 }}>{l.k}</span>{l.v}</T>
            </div>
          );
        })}
        {pills.map(([txt, at], i) => (
          <Pop key={i} t={t} at={at - 0.05} x={26 + i * 232} y={568} w={216} h={52} dy={8}>
            <Sketch w={216} h={52} color={C.mint} r={14} sw={3} />
            <T size={24} font="mono" color={C.mint} style={{ textAlign: "center", marginTop: 12 }}>{txt}</T>
          </Pop>
        ))}
        <T size={22} font="mono" color={C.dim} style={{ position: "absolute", left: 30, top: 540, opacity: prog(t, TM.cycle - 0.2, TM.cycle + 0.2) }}>STOP WHEN:</T>
      </Pop>
      {big.map(([txt, at], i) => (
        <Pop key={i} t={t} at={at - 0.05} x={1180} y={140 + i * 170} w={620}>
          <T size={150} color={i === 3 ? C.mint : C.ink} style={{ transform: `rotate(${i % 2 ? 1.5 : -1.5}deg)` }}>{txt}</T>
        </Pop>
      ))}
    </Sc>
  );
};

/* ---------------- 4: when to use an agent ---------------- */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const rows = [
    { y: 200, q: "Capital of Japan?", a: "CHATBOT", at: TM.q1, aAt: TM.a1, pic: "chatbot", pw: 150, c: C.ink },
    { y: 415, q: "A fixed series of steps", a: "WORKFLOW", at: TM.q2, aAt: TM.a2, pic: "workflow", pw: 230, c: C.ink },
    { y: 630, q: "Many decisions, tools, changes", a: "AI AGENT", at: TM.q3, aAt: TM.a3, pic: "robot", pw: 175, c: C.mint },
  ];
  return (
    <>
      <Sc t={t} from={TM.s4 - 0.05} to={TM.goalIs - 0.1}>
        <Title t={t} at={TM.s4 + 0.1} text="Not every task needs an agent" w={1100} />
        {rows.map((r, i) => (
          <Pop key={i} t={t} at={r.at - 0.4} x={100} y={r.y} w={1640} h={185}>
            <Sketch w={1640} h={185} color={C.dim} dash r={28} />
            <T size={66} font="hand" style={{ position: "absolute", left: 44, top: 56 }}>{r.q}</T>
            <Arrow t={t} at={r.aAt - 0.4} x1={1000} y1={92} x2={1110} y2={92} color={r.c} dur={0.3} />
            <Pop t={t} at={r.aAt - 0.05} x={1160} y={12} w={470} h={160} dy={10}>
              <Img src={img(r.pic)} style={{ position: "absolute", left: 0, top: 80 - r.pw * (r.pic === "workflow" ? 0.33 : 0.5), width: r.pw }} />
              <T size={72} color={r.c} style={{ position: "absolute", left: r.pw + 20, top: 48 }}>{r.a}</T>
            </Pop>
          </Pop>
        ))}
      </Sc>
      <Sc t={t} from={TM.goalIs - 0.05} to={LE(48) + 0.1}>
        <Pop t={t} at={TM.goalIs} x={160} y={290} w={1600}><T size={78} font="hand" color={C.grey} style={{ textAlign: "center" }}>The goal isn&apos;t to use the most advanced AI.</T></Pop>
        <Pop t={t} at={TM.simplest - 0.6} x={160} y={420} w={1600}><T size={112} style={{ textAlign: "center", lineHeight: 1.05 }}>Use the <span style={{ color: C.mint }}>simplest</span> solution that gets the job done.</T></Pop>
        <Under t={t} at={TM.simplest} x={560} y={650} w={800} />
      </Sc>
    </>
  );
};

/* ---------------- 5: limits ---------------- */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const items: { at: number; txt: string; c: string }[] = [
    { at: TM.mis, txt: "Misunderstand instructions", c: C.amber },
    { at: TM.wrong, txt: "Make wrong decisions", c: C.amber },
    { at: TM.stuck, txt: "Get stuck repeating", c: C.amber },
    { at: TM.cost, txt: "Cost more", c: C.amber },
    { at: TM.longer, txt: "Take longer", c: C.amber },
    { at: TM.testing, txt: "Testing", c: C.mint },
    { at: TM.limits, txt: "Clear limits", c: C.mint },
    { at: TM.safe, txt: "Safeguards", c: C.mint },
  ];
  return (
    <Sc t={t} from={TM.s5 - 0.05} to={LE(53) + 0.2}>
      <Title t={t} at={TM.s5 + 0.1} text="Agents aren't perfect" color={C.amber} w={760} />
      {items.map((it, i) => (
        <Pop key={i} t={t} at={it.at - 0.1} x={100} y={185 + i * 80 + (i >= 5 ? 24 : 0)} w={880} h={72} dy={12}>
          <svg width={52} height={52} style={{ position: "absolute", left: 0, top: 10, filter: "url(#wob)" }}>
            {it.c === C.amber
              ? <path d="M8 8 L44 44 M44 8 L8 44" stroke={C.amber} strokeWidth={8} strokeLinecap="round" />
              : <path d="M6 28 L20 42 L46 8" stroke={C.mint} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
          </svg>
          <T size={64} color={it.c} style={{ position: "absolute", left: 76, top: 4 }}>{it.txt}</T>
        </Pop>
      ))}
            <Pic t={t} at={TM.s5 + 0.6} name="approval" x={1000} y={235} w={820} />
      <Pop t={t} at={TM.approve - 0.15} x={1090} y={100} w={560} h={100} rot={-3}>
        <Sketch w={560} h={100} color={C.mint} fill="rgba(109,214,203,0.12)" r={22} />
        <T size={58} color={C.mint} style={{ textAlign: "center", marginTop: 20, position: "relative" }}>HUMAN APPROVAL</T>
      </Pop>
    </Sc>
  );
};

/* ---------------- 6: recap + next + end ---------------- */
export const S6: React.FC<{ t: number; total: number }> = ({ t, total }) => {
  const rows = [
    { y: 150, at: TM.r1, pic: "chatbot", pw: 170, big: <>A chatbot <span style={{ color: C.mint }}>answers.</span></>, sub: null as string | null, c: C.ink },
    { y: 375, at: TM.r2, pic: "workflow", pw: 270, big: <>A workflow <span style={{ color: C.mint }}>follows</span> predefined steps.</>, sub: null, c: C.ink },
    { y: 600, at: TM.r3, pic: "robot", pw: 200, big: <>An AI agent works toward a <span style={{ color: C.mint }}>goal</span>,</>, sub: "choosing and adjusting its actions", c: C.mint },
  ];
  return (
    <>
      <Sc t={t} from={TM.s6 - 0.05} to={TM.next - 0.1}>
        <Title t={t} at={TM.s6 + 0.1} text="The simplest way to remember" w={1150} />
        {rows.map((r, i) => (
          <Pop key={i} t={t} at={r.at - 0.15} x={100} y={r.y + 20} w={1640} h={190}>
            <Sketch w={1640} h={190} color={r.c} r={28} />
            <Img src={img(r.pic)} style={{ position: "absolute", left: 40 + (270 - r.pw) / 2, top: 95 - r.pw * (r.pic === "workflow" ? 0.33 : 0.5), width: r.pw }} />
            <T size={r.sub ? 72 : 84} style={{ position: "absolute", left: 360, top: r.sub ? 26 : 50 }}>{r.big}</T>
            {r.sub && <T size={56} font="hand" color={C.grey} style={{ position: "absolute", left: 360, top: 112 }}>{r.sub}</T>}
          </Pop>
        ))}
      </Sc>
      <Sc t={t} from={TM.next - 0.05} to={TM.end - 0.1}>
        <Pop t={t} at={TM.next} x={130} y={250} w={900}>
          <T size={30} font="mono" color={C.mint} style={{ letterSpacing: 4 }}>NEXT VIDEO</T>
          <T size={120} style={{ marginTop: 14 }}>How AI agents use <span style={{ color: C.mint }}>tools</span></T>
        </Pop>
        <Under t={t} at={TM.nextTools} x={130} y={560} w={230} />
        <Pic t={t} at={TM.next + 0.2} name="tools" x={1010} y={190} w={800} />
      </Sc>
      <Sc t={t} from={TM.end - 0.05} to={total + 1}>
        <Pop t={t} at={TM.end + 0.45} x={460} y={600} w={1000} dy={14}>
          <T size={110} style={{ textAlign: "center" }}>Learn<span style={{ color: C.mint }}>Digit</span></T>
        </Pop>
        <Pop t={t} at={TM.end + 0.8} x={460} y={730} w={1000} dy={8}>
          <T size={52} font="hand" color={C.grey} style={{ textAlign: "center" }}>technology explained simply</T>
        </Pop>
      </Sc>
    </>
  );
};
