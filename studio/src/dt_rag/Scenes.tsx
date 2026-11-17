import React from "react";
import { C, ENT, LS, TOTAL, FPS, clamp, eb, eio, eo, lerp, prog, w } from "./common";
import { SANS, SERIF } from "./fonts";
import { Arrow, Bubble, Card, Chip, Header, Icon, Node, Ph, Pic, Scene, Stamp } from "./Parts";

const END = TOTAL / FPS;
type P = { t: number };
export const B = {
  a: 0, b: LS("b1") - 0.4, c: LS("c1") - 0.4, d: LS("d1") - 0.4, e: LS("e1") - 0.4, f: LS("f1") - 0.4, g: LS("g1") - 0.4,
};
const fadeAt = (id: string) => LS(id) - 0.25;

/* ================================================================ A: intro, with RAG, what RAG means, five ways */
export const SA: React.FC<P> = ({ t }) => {
  const how = w("a1", "How"), wo = w("a2", "Without"), ai = w("a2", "AI"), tr = w("a2", "training"), conv = w("a2", "conversation."), give = w("a2", "give"), outd = w("a2", "outdated"), make = w("a2", "make");
  const wi = w("a3", "With"), srch = w("a3", "searches"), docs = w("a3", "documents,"), retr = w("a3", "retrieves"), ans = w("a3", "answer");
  const ex = w("a4", "For"), twenty = w("a4", "20"), use = w("a4", "use"), ga = w("a4", "give");
  const rag = w("a5", "Retrieval-Augmented"), gen = w("a5", "Generation,"), ret = w("a5", "retrieve"), gnr = w("a5", "generate");
  const five = w("a6", "five"), basic = w("a6", "basic"), dec = w("a6", "decides"), more = w("a6", "more");
  const PY = 400;
  const docMove = eio(prog(t, retr, retr + 0.8));
  return (
    <Scene t={t} from={B.a} to={B.b}>
      <Header t={t} at={0.05} title="Types of RAG" sub="From basic to agentic AI" />
      {/* 1) the question, without RAG */}
      <Ph t={t} to={fadeAt("a3")}>
        <Pic t={t} at={0.1} img="p1_ask" x={1010} y={210} w={820} h={550} ox={45} oy={50} dur={18} />
        <Bubble t={t} at={how} x={100} y={240} w={830} text="How many paid leaves do employees get at my company?" size={40} cps={32} />
        <Chip t={t} at={wo} x={100} y={430} text="Without RAG" bg={C.terra} size={34} />
        <Node t={t} at={tr} x={190} y={610} icon="clock" label="Old training" size={130} border={C.grey} />
        <Node t={t} at={conv} x={420} y={610} icon="chat" label="This chat" size={130} border={C.grey} />
        <Node t={t} at={ai} x={720} y={610} icon="brain" label="AI" size={150} border={C.forest} />
        <Arrow t={t} at={tr + 0.1} x1={262} y1={610} x2={636} y2={600} bend={0.12} color={C.grey} />
        <Arrow t={t} at={conv + 0.1} x1={490} y1={610} x2={636} y2={612} color={C.grey} />
        <Bubble t={t} at={give} x={130} y={790} w={520} text="Maybe 15 days?" size={36} bg={C.white} cps={40} />
        <Stamp t={t} at={outd} x={760} y={800} text="OUTDATED" size={38} />
        <Stamp t={t} at={make} x={800} y={870} text="MADE UP" size={38} rot={6} />
      </Ph>
      {/* 2) with RAG: question -> search -> policy docs -> AI -> answer */}
      <Ph t={t} to={fadeAt("a5")}>
        <Chip t={t} at={wi} x={100} y={210} text="With RAG" bg={C.forest} size={34} />
        <Node t={t} at={wi} x={210} y={PY} icon="chat" label="Your question" size={140} />
        <Arrow t={t} at={srch} x1={290} y1={PY} x2={470} y2={PY} />
        <Node t={t} at={srch} x={560} y={PY} icon="search" label="Search" size={140} border={C.mustard} />
        <Arrow t={t} at={docs} x1={640} y1={PY} x2={820} y2={PY} />
        <Node t={t} at={docs} x={910} y={PY} icon="db" label="Policy documents" size={140} border={C.mustard} />
        <Arrow t={t} at={retr} x1={990} y1={PY} x2={1170} y2={PY} color={C.terra} />
        {t >= retr && <div style={{ position: "absolute", left: lerp(890, 1235, docMove), top: PY - 110 - 40 * Math.sin(docMove * Math.PI), opacity: 1 - prog(docMove, 0.85, 1) }}><Icon n="doc" s={70} c={C.terra} /></div>}
        <Node t={t} at={w("a3", "AI")} x={1260} y={PY} icon="brain" label="AI" size={140} />
        <Arrow t={t} at={ans} x1={1340} y1={PY} x2={1520} y2={PY} />
        <Node t={t} at={ans} x={1610} y={PY} icon="check" label="Answer" size={140} border={C.forest} />
        {/* example */}
        <Card t={t} at={ex} x={160} y={600} w={760} h={230} border={C.mustard}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 30, color: C.forest, letterSpacing: 3 }}><Icon n="doc" s={50} /> LEAVE POLICY</div>
          <div style={{ fontWeight: 600, fontSize: 40, marginTop: 18 }}>Employees get <span style={{ background: t >= twenty ? C.mustard : "transparent", padding: "0 10px", borderRadius: 8 }}>20 paid leaves</span> a year.</div>
        </Card>
        <Arrow t={t} at={use} x1={930} y1={715} x2={1060} y2={715} color={C.terra} />
        <Bubble t={t} at={ga} x={1080} y={640} w={720} text="You get 20 paid leaves a year. ✓" size={40} bg={C.forest} color="#fff" cps={40} />
      </Ph>
      {/* 3) R-A-G */}
      <Ph t={t} to={fadeAt("a6")}>
        {[["R", "Retrieval", rag], ["A", "Augmented", rag + 0.45], ["G", "Generation", gen]].map(([l, word, at], i) => {
          const a = at as number;
          if (t < a) return null;
          const p = eb(prog(t, a, a + ENT));
          return (
            <div key={i} style={{ position: "absolute", left: 300 + i * 460, top: 230, width: 400, textAlign: "center", opacity: clamp(p), transform: `translateY(${(1 - p) * 30}px)` }}>
              <div style={{ fontFamily: SERIF, fontSize: 230, lineHeight: 1, color: [C.forest, C.mustard, C.terra][i] }}>{l}</div>
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 48, color: C.ink }}>{word as string}</div>
            </div>
          );
        })}
        <Chip t={t} at={ret} x={560} y={690} text="1  Retrieve relevant info" bg={C.forest} size={38} center />
        <Arrow t={t} at={gnr - 0.2} x1={840} y1={712} x2={1060} y2={712} />
        <Chip t={t} at={gnr} x={1340} y={690} text="2  Generate the answer" bg={C.terra} size={38} center />
      </Ph>
      {/* 4) five ways */}
      <div style={{ position: "absolute", left: 0, width: 1920, top: 230, textAlign: "center", fontFamily: SERIF, fontSize: 84, color: C.ink, opacity: t >= more ? eo(prog(t, more, more + ENT)) : 0 }}>More than one way to build RAG</div>
      {[["Naive", "doc"], ["Advanced", "search"], ["GraphRAG", "dept"], ["Agentic", "brain"], ["Adaptive", "road"]].map(([n, ic], i) => (
        <Card key={n} t={t} at={five + i * 0.18} x={110 + i * 350} y={400} w={300} h={300} border={[C.forest, C.mustard, C.terra, C.forest, C.mustard][i]}>
          <div style={{ textAlign: "center" }}><div style={{ fontFamily: SERIF, fontSize: 44, color: C.grey }}>{i + 1}</div><Icon n={ic as "doc"} s={110} /><div style={{ fontWeight: 800, fontSize: 38, marginTop: 6 }}>{n}</div></div>
        </Card>
      ))}
      {t >= basic && (
        <div style={{ position: "absolute", left: 120, top: 760, width: 1680 * eo(prog(t, basic, dec + 0.4)), height: 18, borderRadius: 9, background: `linear-gradient(90deg, ${C.forest}, ${C.mustard}, ${C.terra})` }} />
      )}
      <Chip t={t} at={basic} x={120} y={800} text="Basic retrieval" bg={C.forest} size={30} />
      <Chip t={t} at={dec} x={1400} y={800} text="AI decides what to search" bg={C.terra} size={30} />
    </Scene>
  );
};

/* ================================================================ B: naive RAG */
const Chunks: React.FC<{ t: number; at: number; x: number; y: number; hot?: number[] }> = ({ t, at, x, y, hot = [] }) => {
  if (t < at) return null;
  return (
    <div style={{ position: "absolute", left: x - 75, top: y - 75, width: 150, height: 150, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      {[0, 1, 2, 3].map((i) => { const p = eb(prog(t, at + i * 0.08, at + i * 0.08 + ENT)); return <div key={i} style={{ background: hot.includes(i) ? C.terra : C.mustardL, border: `4px solid ${hot.includes(i) ? C.terra : C.mustard}`, borderRadius: 12, opacity: clamp(p), transform: `scale(${0.5 + 0.5 * p})` }} />; })}
    </div>
  );
};
export const SB: React.FC<P> = ({ t }) => {
  const first = w("b1", "First,"), img = w("b2", "Imagine"), th = w("b2", "thousand"), dc = w("b2", "documents."), sp = w("b2", "splits"), num = w("b2", "numerical"), emb = w("b2", "embeddings,"), st = w("b2", "stores");
  const asks = w("b3", "asks"), retr = w("b3", "retrieves"), rel = w("b3", "relevant"), lang = w("b3", "language"), gen = w("b3", "generate");
  const simple = w("b4", "Simple."), miss = w("b5", "misses"), exact = w("b5", "exact"), poor = w("b5", "poor"), wrong = w("b5", "wrong");
  const Y = 430, Q = 470;
  return (
    <Scene t={t} from={B.b} to={B.c}>
      <Header t={t} at={first} no="1" title="Naive RAG" sub="The basic approach" />
      <Ph t={t} to={fadeAt("b3")}>
        <Pic t={t} at={img} img="p2_docs" x={90} y={210} w={760} h={520} ox={50} oy={50} dur={14} />
        <Chip t={t} at={th} x={130} y={660} text="1,000 documents" bg={C.terra} size={32} />
        <Node t={t} at={dc} x={1010} y={Y} icon="doc" label="Documents" size={140} />
        <Arrow t={t} at={sp} x1={1090} y1={Y} x2={1170} y2={Y} />
        <Chunks t={t} at={sp} x={1260} y={Y} />
        {t >= sp && <div style={{ position: "absolute", left: 1185, top: Y + 92, width: 150, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 28, color: C.ink, opacity: eo(prog(t, sp, sp + ENT)) }}>Pieces</div>}
        <Arrow t={t} at={num} x1={1345} y1={Y} x2={1425} y2={Y} />
        <Node t={t} at={num} x={1510} y={Y} icon="chart" label="Embeddings" size={140} border={C.mustard} glow={t >= emb ? 0.6 : 0} />
        <Card t={t} at={num + 0.3} x={1280} y={Y + 140} w={460} border={C.mustard} pad={16}>
          <div style={{ fontFamily: "monospace", fontSize: 28, whiteSpace: "nowrap", fontWeight: 700, color: C.forest, textAlign: "center" }}>[0.12, -0.40, 0.87 …]</div>
        </Card>
        <Arrow t={t} at={st} x1={1590} y1={Y} x2={1670} y2={Y} />
        <Node t={t} at={st} x={1760} y={Y} icon="db" label="Database" size={140} border={C.terra} />
      </Ph>
      {/* question flow */}
      <Ph t={t} to={fadeAt("b5")}>
        <Node t={t} at={asks} x={220} y={Q} icon="chat" label="Question" size={150} />
        <Arrow t={t} at={asks + 0.2} x1={305} y1={Q} x2={480} y2={Q} />
        <Node t={t} at={asks + 0.2} x={570} y={Q} icon="db" label="Database" size={150} border={C.terra} />
        <Arrow t={t} at={retr} x1={655} y1={Q} x2={830} y2={Q} color={C.terra} />
        <Chunks t={t} at={retr} x={920} y={Q} hot={t >= rel ? [0, 3] : []} />
        {t >= retr && <div style={{ position: "absolute", left: 820, top: Q + 92, width: 200, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 28 }}>Top pieces</div>}
        <Arrow t={t} at={lang - 0.1} x1={1005} y1={Q} x2={1180} y2={Q} />
        <Node t={t} at={lang} x={1270} y={Q} icon="spark" label="Language model" size={150} />
        <Arrow t={t} at={gen} x1={1355} y1={Q} x2={1530} y2={Q} />
        <Node t={t} at={gen} x={1620} y={Q} icon="check" label="Answer" size={150} />
        <Stamp t={t} at={simple} x={960} y={760} text="SIMPLE ✓" color={C.forest} size={56} rot={-6} />
      </Ph>
      {/* the miss */}
      <Card t={t} at={miss} x={220} y={260} w={680} h={300} border={C.terra}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 32, color: C.terra }}><Icon n="x" s={56} /> Retrieved</div>
        <div style={{ height: 22, width: "80%", background: C.terraL, borderRadius: 11, marginTop: 30 }} /><div style={{ height: 22, width: "60%", background: C.terraL, borderRadius: 11, marginTop: 14 }} />
        <div style={{ fontWeight: 600, fontSize: 30, color: C.grey, marginTop: 26 }}>a paragraph that looks similar</div>
      </Card>
      <Card t={t} at={exact} x={1020} y={260} w={680} h={300} border={C.forest}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 32, color: C.forest }}><Icon n="doc" s={56} /> The paragraph you needed</div>
        <div style={{ height: 22, width: "80%", background: C.mustardL, borderRadius: 11, marginTop: 30 }} /><div style={{ height: 22, width: "60%", background: C.mustardL, borderRadius: 11, marginTop: 14 }} />
        <div style={{ fontWeight: 600, fontSize: 30, color: C.grey, marginTop: 26 }}>still in the database, missed</div>
      </Card>
      <Bubble t={t} at={poor} x={560} y={660} w={800} text="Poor answer from the wrong information" size={38} bg={C.terra} color="#fff" cps={40} />
      {t >= wrong && <div style={{ position: "absolute", left: 1380, top: 640, transform: `scale(${eb(prog(t, wrong, wrong + ENT))})` }}><Icon n="x" s={90} /></div>}
    </Scene>
  );
};

/* ================================================================ C: advanced RAG */
export const SC: React.FC<P> = ({ t }) => {
  const adv = w("c1", "Advanced"), sp = w("c1", "search"), rw = w("c2", "rewrite"), cl = w("c2", "clearer,"), cb = w("c2", "combine"), kw = w("c2", "keyword"), sem = w("c2", "semantic"), rr = w("c2", "rerank"), mu = w("c2", "most");
  const up = w("c3", "upgrading"), bs = w("c3", "basic"), sm = w("c3", "smart"), ch = w("c4", "changing"), imp = w("c4", "improving"), info = w("c4", "information"), exc = w("c5", "excellent");
  const sw = eio(prog(t, mu, mu + 0.6));
  const rows = [{ n: "Result A", s: 0.42, c: C.line }, { n: "Result B", s: 0.91, c: C.forest }, { n: "Result C", s: 0.63, c: C.mustard }, { n: "Result D", s: 0.35, c: C.line }];
  const order0 = [0, 1, 2, 3], order1 = [1, 2, 0, 3];
  return (
    <Scene t={t} from={B.c} to={B.d}>
      <Header t={t} at={adv} no="2" title="Advanced RAG" sub="Better search" color={C.mustard} />
      <Ph t={t} to={fadeAt("c3")}>
        <Card t={t} at={sp} x={560} y={215} w={800} h={100} border={C.mustard} pad={18}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, fontWeight: 700, fontSize: 36, color: C.grey }}><Icon n="search" s={56} /> Better search = better answers</div>
        </Card>
        {/* 1 rewrite */}
        <Card t={t} at={rw} x={110} y={360} w={540} h={440} border={C.forest}>
          <div style={{ fontWeight: 800, fontSize: 34, color: C.forest }}>1 · Rewrite the question</div>
          <div style={{ marginTop: 30, fontSize: 32, color: C.grey, textDecoration: t >= cl ? "line-through" : "none" }}>leave days how many??</div>
          {t >= cl && <div style={{ marginTop: 24, fontSize: 34, fontWeight: 700, padding: "14px 18px", background: C.mustardL, borderRadius: 16, opacity: eo(prog(t, cl, cl + ENT)) }}>How many paid leaves do employees get per year?</div>}
        </Card>
        {/* 2 keyword + semantic */}
        <Card t={t} at={cb} x={690} y={360} w={540} h={440} border={C.mustard}>
          <div style={{ fontWeight: 800, fontSize: 34, color: C.forest }}>2 · Keyword + semantic</div>
          {t >= kw && <div style={{ marginTop: 34, fontSize: 32, fontWeight: 700, background: C.soft, borderRadius: 14, padding: "12px 18px", opacity: eo(prog(t, kw, kw + ENT)) }}>🔤 Keyword: “paid leave”</div>}
          {t >= sem && <div style={{ marginTop: 18, fontSize: 32, fontWeight: 700, background: C.soft, borderRadius: 14, padding: "12px 18px", opacity: eo(prog(t, sem, sem + ENT)) }}>💡 Meaning: “time off rules”</div>}
          {t >= sem + 0.4 && <div style={{ marginTop: 18, fontSize: 32, fontWeight: 800, color: "#fff", background: C.forest, borderRadius: 14, padding: "12px 18px", textAlign: "center", opacity: eo(prog(t, sem + 0.4, sem + 0.7)) }}>Both together</div>}
        </Card>
        {/* 3 rerank */}
        <Card t={t} at={rr} x={1270} y={360} w={540} h={440} border={C.terra}>
          <div style={{ fontWeight: 800, fontSize: 34, color: C.forest }}>3 · Rerank the results</div>
          {rows.map((r, i) => {
            const y0 = 90 + order0.indexOf(i) * 74, y1 = 90 + order1.indexOf(i) * 74;
            return <div key={i} style={{ position: "absolute", left: 26, top: lerp(y0, y1, sw), width: 480, height: 60, display: "flex", alignItems: "center", gap: 14, fontSize: 28, fontWeight: 700 }}>
              <div style={{ width: 150, fontSize: 26, whiteSpace: "nowrap" }}>{r.n}</div><div style={{ height: 24, width: 250 * r.s, background: r.c, borderRadius: 12 }} /><div style={{ color: C.grey }}>{r.s.toFixed(2)}</div></div>;
          })}
        </Card>
      </Ph>
      <Ph t={t} to={fadeAt("c4")}>
        <Card t={t} at={bs} x={130} y={330} w={620} h={260} border={C.line}>
          <div style={{ fontWeight: 800, fontSize: 34, color: C.grey }}>Basic search box</div>
          <div style={{ marginTop: 30, display: "flex", alignItems: "center", gap: 16, border: `4px solid ${C.line}`, borderRadius: 40, padding: "12px 20px", fontSize: 30, color: C.grey }}><Icon n="search" s={44} c={C.grey} /> type a word…</div>
        </Card>
        <Arrow t={t} at={up} x1={770} y1={460} x2={980} y2={460} color={C.terra} width={10} />
      </Ph>
      <Pic t={t} at={sm} img="p3_assistant" x={1010} y={220} w={820} h={550} ox={50} oy={45} dur={14} />
      <Chip t={t} at={sm + 0.3} x={1420} y={800} text="Smart research assistant" bg={C.forest} size={32} center />
      <Node t={t} at={ch} x={560} y={430} icon="spark" label="Same AI model" size={170} />
      <Chip t={t} at={ch + 0.2} x={560} y={600} text="not changed" bg={C.grey} size={28} center icon="🔒" />
      <Node t={t} at={imp} x={220} y={430} icon="doc" label="Better information" size={150} border={C.mustard} glow={t >= info ? 0.8 : 0} />
      <Arrow t={t} at={info} x1={305} y1={430} x2={460} y2={430} color={C.mustard} width={10} />
      <Stamp t={t} at={exc} x={430} y={760} text="GREAT PLACE TO START" color={C.forest} size={44} rot={-5} />
    </Scene>
  );
};

/* ================================================================ D: GraphRAG */
const GN = {
  mgr: { x: 470, y: 470, icon: "person" as const, label: "Manager" },
  dec: { x: 760, y: 640, icon: "doc" as const, label: "Decision" },
  pa: { x: 1080, y: 440, icon: "folder" as const, label: "Project A" },
  pb: { x: 1100, y: 800, icon: "folder" as const, label: "Project B" },
  ana: { x: 420, y: 790, icon: "person" as const, label: "Ana" },
  sales: { x: 1460, y: 520, icon: "dept" as const, label: "Sales" },
  eng: { x: 1480, y: 790, icon: "dept" as const, label: "Engineering" },
};
const EDGES: [keyof typeof GN, keyof typeof GN, boolean][] = [["mgr", "dec", true], ["dec", "pa", true], ["dec", "pb", true], ["pa", "sales", false], ["pb", "eng", false], ["ana", "pb", false]];
export const SD: React.FC<P> = ({ t }) => {
  const gr = w("d1", "Now"), which = w("d1", "“Which"), sc = w("d2", "scattered"), g3 = w("d3", "GraphRAG"), ppl = w("d3", "people,"), prj = w("d3", "projects,"), dep = w("d3", "departments,"), map = w("d3", "mapping"), rel = w("d3", "relationships"), kn = w("d3", "knowledge");
  const con = w("d4", "connections"), fnd = w("d4", "related"), mult = w("d5", "multiple"), pat = w("d5", "patterns"), col = w("d5", "collection"), tr = w("d6", "tradeoff?"), pr = w("d6", "processing,"), tm = w("d6", "time,"), mo = w("d6", "money.");
  const at = (k: keyof typeof GN) => (GN[k].icon === "person" ? ppl : GN[k].icon === "folder" ? prj : GN[k].icon === "dept" ? dep : rel);
  return (
    <Scene t={t} from={B.d} to={B.e}>
      <Header t={t} at={gr} no="3" title="GraphRAG" sub="Connecting the dots" color={C.terra} />
      <Ph t={t} to={g3 + 0.3}>
        <Bubble t={t} at={which} x={120} y={230} w={1180} text="Which projects were affected by a decision made by a particular manager, and why?" size={40} cps={36} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Card key={i} t={t} at={sc + i * 0.15} x={160 + i * 330} y={520 + (i % 2) * 90} w={260} h={230} rot={(i % 2 ? 4 : -4)} border={C.line}>
            <Icon n="doc" s={70} /><div style={{ height: 16, width: "90%", background: C.soft, borderRadius: 8, marginTop: 16 }} /><div style={{ height: 16, width: "70%", background: i % 2 ? C.mustardL : C.terraL, borderRadius: 8, marginTop: 10 }} />
          </Card>
        ))}
      </Ph>
      <Ph t={t} to={fadeAt("d5")}>
        <svg width="1920" height="1080" style={{ position: "absolute", left: 0, top: 0 }}>
          {EDGES.map(([a, b, hot], i) => {
            const s = map + i * 0.35; if (t < s) return null;
            const p = eo(prog(t, s, s + 0.4)), A = GN[a], Bn = GN[b];
            const lit = hot && t >= con;
            return <line key={i} x1={A.x} y1={A.y} x2={lerp(A.x, Bn.x, p)} y2={lerp(A.y, Bn.y, p)} stroke={lit ? C.terra : C.line} strokeWidth={lit ? 12 : 7} strokeLinecap="round" />;
          })}
        </svg>
        {(Object.keys(GN) as (keyof typeof GN)[]).map((k) => <Node key={k} t={t} at={at(k)} x={GN[k].x} y={GN[k].y} icon={GN[k].icon} label={GN[k].label} size={120} border={GN[k].icon === "person" ? C.forest : GN[k].icon === "folder" ? C.mustard : GN[k].icon === "dept" ? C.terra : C.grey} glow={t >= con && ["mgr", "dec", "pa", "pb"].includes(k) ? 0.7 : 0} />)}
        <Chip t={t} at={kn} x={1460} y={250} text="Knowledge graph" bg={C.forest} size={32} center />
        <Chip t={t} at={fnd} x={760} y={250} text="Follow the links to the answer" bg={C.terra} size={32} center />
      </Ph>
      <Pic t={t} at={fadeAt("d5") + 0.15} img="p4_graph" x={90} y={220} w={820} h={550} ox={50} oy={45} dur={16} />
      <Ph t={t} to={fadeAt("d6")}>
        <Chip t={t} at={mult} x={1000} y={330} text="Many relationships" bg={C.forest} size={40} />
        <Chip t={t} at={pat} x={1000} y={470} text="Patterns across documents" bg={C.mustard} color={C.ink} size={40} />
        <Chip t={t} at={col} x={1000} y={610} text="Large collections" bg={C.terra} size={40} />
      </Ph>
      {t >= tr && <div style={{ position: "absolute", left: 1000, top: 250, fontFamily: SERIF, fontSize: 76, color: C.ink, opacity: eo(prog(t, tr, tr + ENT)) }}>The tradeoff</div>}
      <Node t={t} at={pr} x={1100} y={530} icon="gear" label="Extra processing" size={140} border={C.terra} />
      <Node t={t} at={tm} x={1400} y={530} icon="clock" label="Time" size={140} border={C.terra} />
      <Node t={t} at={mo} x={1690} y={530} icon="coin" label="Money" size={140} border={C.terra} />
    </Scene>
  );
};

/* ================================================================ E: agentic RAG */
export const SE: React.FC<P> = ({ t }) => {
  const mk = w("e1", "make"), wt = w("e2", "what"), wh = w("e2", "which"), en = w("e2", "enough"), why = w("e3", "“Why"), s1 = w("e4", "search"), s2 = w("e4", "compare"), s3 = w("e4", "query");
  const inc = w("e5", "incomplete,"), ag = w("e5", "again"), tool = w("e5", "tool"), ans = w("e5", "answering.");
  const ms = w("e6", "multi-step"), fx = w("e6", "fixed"), er = w("e7", "errors,"), hc = w("e7", "higher"), sl = w("e7", "slower");
  const meter = t < inc ? 0 : t < tool ? lerp(0, 0.55, eo(prog(t, inc, inc + 0.5))) : lerp(0.55, 1, eo(prog(t, tool, tool + 0.6)));
  const full = t >= tool + 0.3;
  return (
    <Scene t={t} from={B.e} to={B.f}>
      <Header t={t} at={w("e1", "Now")} no="4" title="Agentic RAG" sub="Search, check, repeat" color={C.forest} />
      <Ph t={t} to={fadeAt("e6")}>
        <Pic t={t} at={mk} img="p5_agent" x={80} y={220} w={820} h={550} ox={50} oy={50} dur={28} />
        <Ph t={t} to={fadeAt("e3")}>
          <Chip t={t} at={wt} x={980} y={300} text="What should I retrieve?" bg={C.forest} size={40} icon="?" />
          <Chip t={t} at={wh} x={980} y={430} text="Which tools should I use?" bg={C.mustard} color={C.ink} size={40} icon="?" />
          <Chip t={t} at={en} x={980} y={560} text="Do I have enough evidence?" bg={C.terra} size={40} icon="?" />
        </Ph>
        <Bubble t={t} at={why} x={980} y={220} w={840} text="Why did our sales drop last month?" size={42} cps={36} />
        <Node t={t} at={s1} x={1080} y={500} icon="search" label="Sales reports" size={130} />
        <Arrow t={t} at={s2 - 0.1} x1={1150} y1={500} x2={1290} y2={500} />
        <Node t={t} at={s2} x={1360} y={500} icon="chart" label="Compare months" size={130} border={C.mustard} />
        <Arrow t={t} at={s3 - 0.1} x1={1430} y1={500} x2={1570} y2={500} />
        <Node t={t} at={s3} x={1640} y={500} icon="db" label="Database" size={130} border={C.terra} />
        <Arrow t={t} at={ag} x1={1640} y1={420} x2={1080} y2={420} bend={-0.25} color={C.terra} dur={0.6} />
        <Arrow t={t} at={tool} x1={1710} y1={500} x2={1752} y2={500} color={C.mustard} />
        <Node t={t} at={tool} x={1812} y={500} icon="tool" label="Another tool" size={100} border={C.mustard} />
        {t >= inc && (
          <div style={{ position: "absolute", left: 980, top: 690, width: 840 }}>
            <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 30, color: full ? C.forest : C.terra }}>Evidence: {full ? "enough ✓" : "incomplete"}</div>
            <div style={{ marginTop: 10, height: 34, borderRadius: 17, background: C.white, border: `4px solid ${C.line}`, overflow: "hidden" }}><div style={{ height: "100%", width: `${meter * 100}%`, background: full ? C.forest : C.terra }} /></div>
          </div>
        )}
        <Stamp t={t} at={ans} x={1640} y={720} text="ANSWER" color={C.forest} size={40} rot={-8} />
      </Ph>
      <Card t={t} at={fx} x={150} y={260} w={760} h={380} border={C.line}>
        <div style={{ fontWeight: 800, fontSize: 36, color: C.grey }}>One fixed search</div>
        <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 70 }}><Icon n="chat" s={90} /><div style={{ flex: 1, height: 10, background: C.grey, borderRadius: 5 }} /><Icon n="db" s={90} c={C.grey} /><div style={{ width: 80, height: 10, background: C.grey, borderRadius: 5 }} /><Icon n="check" s={80} c={C.grey} /></div>
      </Card>
      <Card t={t} at={ms} x={1010} y={260} w={760} h={380} border={C.forest}>
        <div style={{ fontWeight: 800, fontSize: 36, color: C.forest }}>A multi-step process</div>
        <svg width="700" height="230" style={{ marginTop: 20 }} viewBox="0 0 700 230">
          <path d="M120 120 C 200 10, 500 10, 580 120 C 500 230, 200 230, 120 120" fill="none" stroke={C.forest} strokeWidth="10" strokeDasharray="20 14" strokeDashoffset={-t * 60} />
          {[["Search", 120, 120], ["Check", 350, 40], ["Search again", 580, 120], ["Answer", 350, 200]].map(([l, x, y]) => <g key={l as string}><circle cx={x as number} cy={y as number} r="16" fill={C.terra} /><text x={x as number} y={(y as number) - 26} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize="26" fill={C.ink}>{l as string}</text></g>)}
        </svg>
      </Card>
      <Chip t={t} at={er} x={330} y={740} text="More errors" bg={C.terra} size={40} icon="⚠" />
      <Chip t={t} at={hc} x={790} y={740} text="Higher costs" bg={C.terra} size={40} icon="$" />
      <Chip t={t} at={sl} x={1270} y={740} text="Slower responses" bg={C.terra} size={40} icon="⏱" />
    </Scene>
  );
};

/* ================================================================ F: adaptive RAG */
export const SF: React.FC<P> = ({ t }) => {
  const cx = w("f1", "complex"), wq = w("f2", "“What’s"), dn = w("f2", "don’t"), hw = w("f3", "“How"), srcs = w("f3", "sources"), rs = w("f3", "reasoning");
  const ad = w("f4", "Adaptive"), se = w("f4", "selects"), si = w("f5", "Simple"), lw = w("f5", "lightweight"), cp = w("f5", "Complex"), ca = w("f5", "capable");
  const q = w("f6", "quality,"), sp = w("f6", "speed,"), co = w("f6", "cost.");
  return (
    <Scene t={t} from={B.f} to={B.g}>
      <Header t={t} at={w("f1", "But")} no="5" title="Adaptive RAG" sub="Choosing the right approach" color={C.mustard} />
      <Ph t={t} to={fadeAt("f2")}>
        {t >= cx && <div style={{ position: "absolute", left: 0, width: 1920, top: 420, textAlign: "center", fontFamily: SERIF, fontSize: 84, color: C.ink, opacity: eo(prog(t, cx, cx + ENT)) }}>The most complex system… for every question?</div>}
      </Ph>
      <Ph t={t} to={fadeAt("f4")}>
        <Bubble t={t} at={wq} x={120} y={250} w={760} text="What’s our office address?" size={42} cps={36} />
        <Card t={t} at={dn} x={120} y={450} w={760} h={180} border={C.forest}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, fontWeight: 800, fontSize: 36 }}><div style={{ position: "relative" }}><Icon n="brain" s={90} /><div style={{ position: "absolute", left: 40, top: 40 }}><Icon n="x" s={56} /></div></div> No investigation needed</div>
        </Card>
        <Bubble t={t} at={hw} x={1040} y={210} w={780} text="How did our hiring decisions affect project delivery across three departments?" size={36} cps={46} tail="right" />
        <Chip t={t} at={srcs} x={1040} y={520} text="Multiple sources" bg={C.terra} size={38} />
        <Chip t={t} at={rs} x={1040} y={630} text="Several reasoning steps" bg={C.terra} size={38} />
      </Ph>
      <Pic t={t} at={ad} img="p6_router" x={560} y={210} w={800} h={540} ox={50} oy={50} dur={18} />
      <Chip t={t} at={se} x={960} y={770} text="Picks a strategy for each question" bg={C.forest} size={34} center />
      <Card t={t} at={si} x={90} y={330} w={430} border={C.forest}>
        <div style={{ fontWeight: 800, fontSize: 34, color: C.forest }}>Simple question</div>
        {t >= lw && <div style={{ marginTop: 14, fontSize: 32, fontWeight: 700, opacity: eo(prog(t, lw, lw + ENT)) }}>→ lightweight pipeline</div>}
      </Card>
      <Card t={t} at={cp} x={1400} y={330} w={430} border={C.terra}>
        <div style={{ fontWeight: 800, fontSize: 34, color: C.terra }}>Complex question</div>
        {t >= ca && <div style={{ marginTop: 14, fontSize: 32, fontWeight: 700, opacity: eo(prog(t, ca, ca + ENT)) }}>→ more capable pipeline</div>}
      </Card>
      <Chip t={t} at={q} x={640} y={850} text="Quality" bg={C.forest} size={36} icon="★" />
      <Chip t={t} at={sp} x={900} y={850} text="Speed" bg={C.mustard} color={C.ink} size={36} icon="⏱" />
      <Chip t={t} at={co} x={1140} y={850} text="Cost" bg={C.terra} size={36} icon="$" />
    </Scene>
  );
};

/* ================================================================ G: closing */
const STEPS: [string, string, string, string][] = [["1", "Naive", "start here", "g2:Start"], ["2", "Advanced", "better search", "g2:Improve"], ["3", "GraphRAG", "relationships matter", "g2:GraphRAG"], ["4", "Agentic", "multi-step questions", "g2:Agentic"], ["5", "Adaptive", "brings them together", "g3:Adaptive"]];
export const SG: React.FC<P> = ({ t }) => {
  const tog = w("g3", "together."), best = w("g4", "best"), its = w("g4", "It’s"), right = w("g4", "right"), fol = w("g5", "Follow");
  const cols = [C.forest, C.mustard, C.terra, C.forest, C.mustard];
  return (
    <Scene t={t} from={B.g} to={END + 1}>
      <Ph t={t} to={fadeAt("g4")}>
        <Header t={t} at={w("g1", "which")} title="Which RAG should you use?" />
        {STEPS.map(([no, name, sub, key], i) => {
          const [l, word] = key.split(":"); const at = w(l, word);
          return (
            <Card key={no} t={t} at={at} x={110 + i * 345} y={720 - i * 110} w={320} h={150} border={cols[i]} pad={18}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}><div style={{ width: 54, height: 54, borderRadius: 27, background: cols[i], color: "#fff", fontFamily: SERIF, fontSize: 36, display: "flex", alignItems: "center", justifyContent: "center" }}>{no}</div><div style={{ fontWeight: 800, fontSize: 36 }}>{name}</div></div>
              <div style={{ fontWeight: 600, fontSize: 26, color: C.grey, marginTop: 10 }}>{sub}</div>
            </Card>
          );
        })}
        {t >= tog && <div style={{ position: "absolute", left: 110, top: 900 - 26, width: 1690 * eo(prog(t, tog, tog + 0.6)), height: 10, borderRadius: 5, background: C.mustard }} />}
      </Ph>
      <Ph t={t} to={fadeAt("g5")}>
        {t >= best && <div style={{ position: "absolute", left: 160, width: 1600, top: 260, textAlign: "center", fontFamily: SERIF, fontSize: 80, lineHeight: 1.15, color: C.ink, opacity: eo(prog(t, best, best + ENT)) }}>The best RAG system isn’t the most complex.</div>}
        {t >= its && <div style={{ position: "absolute", left: 160, width: 1600, top: 480, textAlign: "center", fontFamily: SERIF, fontSize: 72, lineHeight: 1.2, color: C.forest, opacity: eo(prog(t, its, its + ENT)) }}>It’s the one that retrieves the <span style={{ background: t >= right ? C.mustard : "transparent", padding: "0 12px", borderRadius: 12, color: C.ink }}>right evidence</span> for the job.</div>}
      </Ph>
      {t >= fol && (
        <div style={{ position: "absolute", left: 0, width: 1920, top: 280, textAlign: "center", opacity: eo(prog(t, fol, fol + ENT)) }}>
          <div style={{ fontFamily: SERIF, fontSize: 150, color: C.ink, lineHeight: 1 }}>Follow for more</div>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.grey, marginTop: 24 }}>Practical AI engineering breakdowns</div>
          <div style={{ display: "inline-block", marginTop: 40, background: C.terra, color: "#fff", fontFamily: SANS, fontWeight: 800, fontSize: 46, padding: "16px 46px", borderRadius: 60, boxShadow: "0 14px 30px rgba(31,42,36,0.2)" }}>+ Saud Ahmad</div>
        </div>
      )}
    </Scene>
  );
};
void eb;
