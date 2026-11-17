import React from "react";
import { C, ENT, LS, TOTAL, FPS, clamp, eb, eio, eo, lerp, prog, rnd, w } from "./common";
import { SANS, SERIF } from "./fonts";
import { Arrow, Bubble, Card, Chip, Icon, Node, Ph, Pic, Scene, Stamp } from "./Parts";

const END = TOTAL / FPS;
type P = { t: number };
export const B = { s1: 0, s2: LS("a2") - 0.2, s3: LS("a3") - 0.2, s5: LS("a5") - 0.2, s6: LS("a6") - 0.2, s7: LS("a7") - 0.2 };
const fade = (id: string) => LS(id) - 0.25;

/* ---------------- shared: the meaning map (2D plane, dots = embeddings) ---------------- */
type Dot = { x: number; y: number; c: string; at: number; label?: string; r?: number; until?: number };
const MapBox: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; dots: Dot[]; query?: { x: number; y: number; at: number; label?: string }; links?: { to: number[]; at: number }; clusters?: { x: number; y: number; r: number; c: string; label: string; at: number }[]; title?: string }> = ({ t, at, x, y, w: W, h: H, dots, query, links, clusters = [], title }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + ENT));
  const X = (u: number) => u * W, Y = (v: number) => v * H;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: W, height: H, opacity: p, transform: `translateY(${(1 - p) * 30}px)`, background: C.white, borderRadius: 40, boxShadow: "0 22px 48px rgba(18,48,90,0.16)", overflow: "hidden" }}>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={(W / 9) * (i + 0.5)} y1={0} x2={(W / 9) * (i + 0.5)} y2={H} stroke={C.line} strokeWidth="2" opacity="0.6" />)}
        {Array.from({ length: 7 }, (_, i) => <line key={`h${i}`} x1={0} y1={(H / 7) * (i + 0.5)} x2={W} y2={(H / 7) * (i + 0.5)} stroke={C.line} strokeWidth="2" opacity="0.6" />)}
        {clusters.map((cl, i) => { const q = eo(prog(t, cl.at, cl.at + 0.4)); return t >= cl.at ? <circle key={i} cx={X(cl.x)} cy={Y(cl.y)} r={cl.r * W * q} fill={cl.c} opacity={0.14} stroke={cl.c} strokeWidth="4" strokeDasharray="10 10" /> : null; })}
        {query && links && t >= links.at && links.to.map((k, i) => {
          const d = dots[k]; const q = eo(prog(t, links.at + i * 0.12, links.at + i * 0.12 + 0.3));
          return <line key={i} x1={X(query.x)} y1={Y(query.y)} x2={lerp(X(query.x), X(d.x), q)} y2={lerp(Y(query.y), Y(d.y), q)} stroke={C.orange} strokeWidth="7" strokeLinecap="round" />;
        })}
        {query && t >= query.at && [0, 1, 2].map((k) => { const ph = ((t - query.at) * 0.9 + k / 3) % 1; return <circle key={k} cx={X(query.x)} cy={Y(query.y)} r={30 + ph * 220} fill="none" stroke={C.orange} strokeWidth="4" opacity={(1 - ph) * 0.6 * clamp((t - query.at) * 3)} />; })}
      </svg>
      {clusters.map((cl, i) => t >= cl.at + 0.2 ? <div key={i} style={{ position: "absolute", left: X(cl.x) - 150, top: Y(cl.y) + cl.r * W * 0.98 - 6, width: 300, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 30, color: cl.c, opacity: eo(prog(t, cl.at + 0.2, cl.at + 0.5)) }}>{cl.label}</div> : null)}
      {dots.map((d, i) => {
        if (t < d.at) return null;
        const q = eb(prog(t, d.at, d.at + 0.3)), r = d.r ?? 16;
        const lit = links && t >= links.at && links.to.includes(i) && query;
        return (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: X(d.x) - r, top: Y(d.y) - r, width: r * 2, height: r * 2, borderRadius: r, background: d.c, transform: `scale(${q * (lit ? 1.25 : 1)})`, boxShadow: lit ? `0 0 0 6px ${C.orangeL}` : "none" }} />
            {d.label && (d.until === undefined || t < d.until + 0.3) && <div style={{ position: "absolute", left: X(d.x) + r + 8, top: Y(d.y) - 20, fontFamily: SANS, fontWeight: 700, fontSize: 26, color: C.navy, background: "rgba(255,255,255,0.9)", padding: "2px 10px", borderRadius: 10, whiteSpace: "nowrap", opacity: clamp(q) * (d.until === undefined ? 1 : 1 - prog(t, d.until, d.until + 0.3)) }}>{d.label}</div>}
          </React.Fragment>
        );
      })}
      {query && t >= query.at && (
        <div style={{ position: "absolute", left: X(query.x) - 26, top: Y(query.y) - 26, width: 52, height: 52, borderRadius: 26, background: C.navy, border: `6px solid ${C.orange}`, boxSizing: "border-box", transform: `scale(${eb(prog(t, query.at, query.at + 0.3))})` }} />
      )}
      {query?.label && t >= query.at && <div style={{ position: "absolute", left: X(query.x) - 160, top: Y(query.y) - 80, width: 320, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 28, color: C.navy, opacity: eo(prog(t, query.at, query.at + 0.3)) }}>{query.label}</div>}
      {title && <div style={{ position: "absolute", left: 24, top: 16, fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: 3, color: C.grey }}>{title}</div>}
    </div>
  );
};

/* ---------------- 1: what it is ---------------- */
const Panel: React.FC<{ t: number; at: number; x: number; good: boolean }> = ({ t, at, x, good }) => {
  if (t < at) return null;
  const rows = [["car", true], ["vehicle", good], ["automobile", good]] as [string, boolean][];
  return (
    <Card t={t} at={at} x={x} y={910} w={450} h={400} border={good ? C.blue : C.line} pad={24}>
      <div style={{ fontWeight: 800, fontSize: 34, color: good ? C.blue : C.grey }}>{good ? "Meaning match" : "Word match"}</div>
      <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12, border: `4px solid ${C.line}`, borderRadius: 30, padding: "8px 16px", fontSize: 30, fontWeight: 700 }}><Icon n="search" s={36} c={C.navy} /> car</div>
      {rows.map(([word, ok], i) => {
        const a = at + 0.25 + i * 0.18, q = eb(prog(t, a, a + 0.25));
        if (t < a) return null;
        return <div key={word} style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 700, opacity: clamp(q) * (ok ? 1 : 0.55), transform: `translateX(${(1 - q) * 30}px)` }}><Icon n={ok ? "check" : "x"} s={40} c={good ? C.blue : C.aqua} /><span style={{ textDecoration: ok ? "none" : "line-through" }}>{word}</span></div>;
      })}
    </Card>
  );
};
export const S1: React.FC<P> = ({ t }) => {
  const title = w("a1", "A"), db = w("a1", "database"), sp = w("a1", "special"), mean = w("a1", "meaning,"), match = w("a1", "matching");
  const tp = eo(prog(t, title, title + ENT));
  return (
    <Scene t={t} from={B.s1} to={B.s2}>
      <div style={{ position: "absolute", left: 70, top: 175, fontFamily: SERIF, fontSize: 116, lineHeight: 1, color: C.navy, opacity: tp, transform: `translateY(${(1 - tp) * -20}px)` }}>Vector <span style={{ color: C.blue }}>Database</span></div>
      <Pic t={t} at={db} img="p2_library" x={70} y={330} w={940} h={540} ox={50} oy={45} dur={9} />
      <Chip t={t} at={sp} x={540} y={800} text="A special kind of database" bg={C.navy} size={34} center />
      <Panel t={t} at={mean} x={560} good />
      <Panel t={t} at={match} x={70} good={false} />
    </Scene>
  );
};

/* ---------------- 2: three steps ---------------- */
export const S2: React.FC<P> = ({ t }) => {
  const how = w("a2", "how");
  const steps: [string, string, string][] = [["1", "Text", "becomes numbers"], ["2", "Store", "in a vector database"], ["3", "Search", "by meaning"]];
  return (
    <Scene t={t} from={B.s2} to={B.s3}>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 260, textAlign: "center", fontFamily: SERIF, fontSize: 96, color: C.navy, opacity: eo(prog(t, B.s2, B.s2 + ENT)) }}>How it works</div>
      {steps.map(([n, a, b], i) => (
        <Card key={n} t={t} at={how + i * 0.16} x={140} y={470 + i * 250} w={800} h={200} border={[C.blue, C.aqua, C.orange][i]}>
          <div style={{ display: "flex", alignItems: "center", gap: 30, height: "100%" }}>
            <div style={{ width: 110, height: 110, borderRadius: 55, background: [C.blue, C.aqua, C.orange][i], color: "#fff", fontFamily: SERIF, fontSize: 70, display: "flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{n}</div>
            <div><div style={{ fontWeight: 800, fontSize: 56 }}>{a}</div><div style={{ fontWeight: 600, fontSize: 36, color: C.grey }}>{b}</div></div>
          </div>
        </Card>
      ))}
    </Scene>
  );
};

/* ---------------- 3+4: text -> numbers -> meaning map -> stored -> nearest neighbours ---------------- */
const VEC = ["0.21", "-0.83", "0.45", "0.10", "-0.37"];
export const S34: React.FC<P> = ({ t }) => {
  const ai = w("a3", "AI"), txt = w("a3", "text"), num = w("a3", "numbers"), emb = w("a3", "embeddings,"), pat = w("a3", "patterns"), mean = w("a3", "meaning.");
  const vdb = w("a4", "vector"), st = w("a4", "stores"), fi = w("a4", "finds"), mr = w("a4", "most"), inf = w("a4", "information"), qs = w("a4", "question.");
  // the top part (text -> model -> numbers) moves away when storing starts; the map moves up
  const up = eio(prog(t, st - 0.1, st + 0.5));
  const mapY = lerp(800, 330, up), mapH = lerp(500, 900, up);
  const dotFly = eio(prog(t, pat - 0.35, pat + 0.1));
  const dots: Dot[] = [
    { x: lerp(0.5, 0.3, dotFly), y: lerp(-0.2, 0.36, dotFly), c: C.aqua, at: pat - 0.35, label: "I want a refund", until: st },
    { x: 0.2, y: 0.5, c: C.aqua, at: pat + 0.1, label: "Return my order", until: st },
    { x: 0.36, y: 0.6, c: C.aqua, at: mean, label: "Get my money back", until: st },
    { x: 0.1, y: 0.72, c: C.grey, at: mean + 0.35, label: "What's the weather?", until: st },
  ];
  // extra stored dots (clusters) appear when storing
  const extra: Dot[] = [];
  const add = (cx: number, cy: number, c: string, n: number, s: number) => { for (let k = 0; k < n; k++) extra.push({ x: cx + (rnd(s + k) - 0.5) * 0.22, y: cy + (rnd(s + k + 50) - 0.5) * 0.16, c, at: st + 0.05 * k + rnd(s + k + 9) * 0.3, r: 12 }); };
  add(0.27, 0.48, C.aqua, 6, 1); add(0.72, 0.28, C.blue, 9, 20); add(0.66, 0.74, C.orange, 9, 40);
  const all = [...dots, ...extra];
  const near = [0, 2, 1];
  return (
    <Scene t={t} from={B.s3} to={B.s5}>
      <Ph t={t} to={st + 0.2}>
        <div style={{ opacity: 1 - up }}>
          <Chip t={t} at={B.s3 + 0.05} x={70} y={170} text="Step 1 · Text → numbers" bg={C.blue} size={34} />
          <Card t={t} at={txt} x={540} y={280} w={560} center pad={20}><div style={{ textAlign: "center", fontWeight: 800, fontSize: 44 }}>“I want a refund”</div></Card>
          <Arrow t={t} at={txt + 0.2} x1={540} y1={385} x2={540} y2={440} />
          <Node t={t} at={ai} x={540} y={510} icon="spark" label="" size={120} border={C.blue} glow={t >= txt && t < num ? 0.6 + 0.4 * Math.sin(t * 12) : 0} />
          {t >= ai && <div style={{ position: "absolute", left: 640, top: 490, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: C.blue, opacity: eo(prog(t, ai, ai + ENT)) }}>AI model</div>}
          <Arrow t={t} at={num - 0.15} x1={540} y1={580} x2={540} y2={630} />
          {t >= num && (
            <div style={{ position: "absolute", left: 0, width: 1080, top: 645, display: "flex", justifyContent: "center", gap: 14 }}>
              {VEC.map((v, i) => {
                const a = num + i * 0.08, q = eb(prog(t, a, a + 0.25)), settled = t > a + 0.5;
                const shown = settled ? v : (rnd(Math.floor(t * 20) + i) * 2 - 1).toFixed(2);
                return <div key={i} style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 38, color: C.navy, background: C.orangeL, border: `4px solid ${C.orange}`, borderRadius: 14, padding: "8px 14px", opacity: clamp(q), transform: `scale(${0.6 + 0.4 * q})` }}>{shown}</div>;
              })}
              {t >= num + 0.4 && <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 38, color: C.grey, alignSelf: "center" }}>…</div>}
            </div>
          )}
          <Chip t={t} at={emb} x={540} y={735} text="= an embedding" bg={C.orange} size={32} center />
        </div>
      </Ph>
      <Chip t={t} at={st - 0.1} x={70} y={170} text="Step 2 · Store & search" bg={C.aqua} size={34} />
      <MapBox t={t} at={pat - 0.4} x={70} y={mapY} w={940} h={mapH} dots={all} title={t >= st ? "VECTOR DATABASE · MAP OF MEANING" : "MAP OF MEANING"}
        clusters={[{ x: 0.28, y: 0.48, r: 0.17, c: C.aqua, label: "Refunds", at: st + 0.3 }, { x: 0.72, y: 0.28, r: 0.15, c: C.blue, label: "Shipping", at: st + 0.45 }, { x: 0.66, y: 0.74, r: 0.15, c: C.orange, label: "Accounts", at: st + 0.6 }]}
        query={t >= fi ? { x: 0.42, y: 0.42, at: fi, label: t >= qs ? "your question" : undefined } : undefined}
        links={{ to: near, at: mr }} />
      {/* while only the 3 sentences are shown: "close = similar meaning" */}
      {t >= mean + 0.5 && t < st && <Chip t={t} at={mean + 0.5} x={540} y={1240} text="Similar meaning = close together" bg={C.navy} size={32} center />}
      <Chip t={t} at={inf} x={540} y={1250} text="Nearest dots = most relevant" bg={C.orange} size={34} center />
      <Card t={t} at={vdb} x={820} y={150} w={190} pad={10} border={C.aqua}><div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}><Icon n="db" s={70} c={C.navy} c2={C.aqua} /><div style={{ fontWeight: 800, fontSize: 22, textAlign: "center" }}>Vector DB</div></div></Card>
    </Scene>
  );
};

/* ---------------- 5: the money-back example ---------------- */
export const S5: React.FC<P> = ({ t }) => {
  const fo = w("a5", "For"), se = w("a5", "search"), fd = w("a5", "find"), doc = w("a5", "document"), rf = w("a5", "refunds,"), ev = w("a5", "even"), ex = w("a5", "exact"), di = w("a5", "different.");
  const dots: Dot[] = [];
  for (let k = 0; k < 7; k++) dots.push({ x: 0.25 + (rnd(k + 3) - 0.5) * 0.2, y: 0.5 + (rnd(k + 33) - 0.5) * 0.3, c: C.aqua, at: fo + 0.1, r: 12 });
  for (let k = 0; k < 7; k++) dots.push({ x: 0.75 + (rnd(k + 63) - 0.5) * 0.2, y: 0.42 + (rnd(k + 93) - 0.5) * 0.3, c: C.blue, at: fo + 0.1, r: 12 });
  dots.push({ x: 0.3, y: 0.42, c: C.aqua, at: fo + 0.1, r: 18 });
  const qx = lerp(0.6, 0.38, eio(prog(t, fd, fd + 0.6))), qy = lerp(0.1, 0.4, eio(prog(t, fd, fd + 0.6)));
  return (
    <Scene t={t} from={B.s5} to={B.s6}>
      <Chip t={t} at={fo} x={70} y={170} text="Example" bg={C.orange} size={34} />
      <Pic t={t} at={fo} img="p1_phone" x={70} y={250} w={940} h={430} ox={50} oy={45} dur={9} />
      <Bubble t={t} at={se} x={120} y={600} w={840} text="How do I get my money back?" size={46} bg={C.navy} color="#fff" cps={30} />
      <MapBox t={t} at={fo + 0.1} x={70} y={790} w={460} h={430} dots={dots} query={t >= fd ? { x: qx, y: qy, at: fd } : undefined} links={{ to: [14], at: fd + 0.6 }} clusters={[{ x: 0.27, y: 0.5, r: 0.24, c: C.aqua, label: "", at: fo + 0.2 }]} />
      <Card t={t} at={doc} x={570} y={790} w={440} h={250} border={C.aqua}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontWeight: 800, fontSize: 36 }}><Icon n="doc" s={60} c={C.navy} c2={C.aqua} /> Refund policy</div>
        <div style={{ height: 16, width: "90%", background: C.aquaL, borderRadius: 8, marginTop: 24 }} /><div style={{ height: 16, width: "70%", background: C.aquaL, borderRadius: 8, marginTop: 12 }} />
      </Card>
      <Stamp t={t} at={rf} x={790} y={1000} text="FOUND ✓" color={C.blue} size={44} rot={-8} />
      <Card t={t} at={ev} x={570} y={1070} w={440} h={150} border={C.orange} pad={18}>
        <div style={{ fontWeight: 800, fontSize: 30 }}>“money back” <span style={{ color: C.orange }}>≠</span> “refund”</div>
        {t >= ex && <div style={{ marginTop: 10, fontWeight: 700, fontSize: 28, color: C.grey, opacity: eo(prog(t, ex, ex + ENT)) }}>0 words match</div>}
        {t >= di && <div style={{ fontWeight: 800, fontSize: 30, color: C.blue, opacity: eo(prog(t, di, di + ENT)) }}>same meaning ✓</div>}
      </Card>
    </Scene>
  );
};

/* ---------------- 6: RAG ---------------- */
export const S6: React.FC<P> = ({ t }) => {
  const vd = w("a6", "vector"), rag = w("a6", "RAG"), ai = w("a6", "AI"), re = w("a6", "retrieves"), rel = w("a6", "relevant"), bf = w("a6", "before"), an = w("a6", "answering.");
  const Y = 990;
  return (
    <Scene t={t} from={B.s6} to={B.s7}>
      <Pic t={t} at={vd} img="p3_robot" x={70} y={180} w={940} h={520} ox={50} oy={45} dur={9} />
      <Chip t={t} at={rag} x={540} y={730} text="RAG = Retrieval-Augmented Generation" bg={C.navy} size={34} center />
      <Node t={t} at={rag + 0.2} x={130} y={Y} icon="chat" label="Question" size={120} />
      <Arrow t={t} at={re} x1={195} y1={Y} x2={265} y2={Y} />
      <Node t={t} at={re} x={330} y={Y} icon="db" label="Vector DB" size={120} border={C.aqua} />
      <Arrow t={t} at={rel} x1={395} y1={Y} x2={465} y2={Y} color={C.orange} />
      <Node t={t} at={rel} x={530} y={Y} icon="doc" label="Relevant info" size={120} border={C.orange} glow={0.6} />
      <Arrow t={t} at={bf} x1={595} y1={Y} x2={665} y2={Y} />
      <Node t={t} at={ai} x={730} y={Y} icon="spark" label="AI" size={120} border={C.blue} />
      <Arrow t={t} at={an} x1={795} y1={Y} x2={865} y2={Y} />
      <Node t={t} at={an} x={930} y={Y} icon="check" label="Answer" size={120} border={C.blue} />
      <Chip t={t} at={re} x={330} y={1165} text="1 · Retrieve" bg={C.aqua} size={30} center />
      <Chip t={t} at={bf} x={830} y={1165} text="2 · Then answer" bg={C.blue} size={30} center />
    </Scene>
  );
};

/* ---------------- 7: follow ---------------- */
export const S7: React.FC<P> = ({ t }) => {
  const f = w("a7", "Follow"), s = w("a7", "simple");
  return (
    <Scene t={t} from={B.s7} to={END + 1}>
      {t >= f && <div style={{ position: "absolute", left: 0, width: 1080, top: 520, textAlign: "center", fontFamily: SERIF, fontSize: 150, lineHeight: 1.02, color: C.navy, opacity: eo(prog(t, f, f + ENT)) }}>Follow<br /><span style={{ color: C.blue }}>for more</span></div>}
      {t >= s && <div style={{ position: "absolute", left: 0, width: 1080, top: 880, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.grey, opacity: eo(prog(t, s, s + ENT)) }}>Simple tech explanations</div>}
      <Chip t={t} at={s + 0.2} x={540} y={980} text="+ Saud Ahmad" bg={C.orange} size={48} center />
    </Scene>
  );
};
void eb;
