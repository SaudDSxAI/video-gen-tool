import React from "react";
import { Bot, Bubble, Calendar, Check, ContactCard, Cross, Cursor, Doc, G, Gear, Packet, Phone, Plug, Server, Socket, Spark, T, Tile, Typed, Wire } from "./Draw";
import { Cam, Chip, CYAN, GREEN, Hand, HEAD, HeadSeq, INK, ORANGE, PAPER, Page, RED, SArrow, SBox, SCirc, SLine, SOFT, SPoly, Scene, YELLOW, eo, lerp, prog } from "./Parts";
import { END, L0, SC, VOICE_END, w } from "./common";

const P0 = "p00s00", P1 = "p01s00", P2 = "p02s00", P3 = "p03s00", P4 = "p04s00", P5 = "p05s00", P6 = "p06s00", P7 = "p07s00";
type R = readonly [number, number];
type CamP = { z0?: number; z1?: number; fx?: number; fy?: number; dx?: number; dy?: number };
const S: React.FC<{ t: number; r: R; children: React.ReactNode } & CamP> = ({ t, r, children, ...c }) => (
  <Scene t={t} a={r[0]} b={r[1]}><Cam t={t} a={r[0]} b={r[1]} {...c}>{children}</Cam></Scene>
);
const nodeLabel = (t: number, at: number, k = 0.4) => prog(t, at, at + k);

// ------------------------------------------------------------------ intro
export const SIntro: React.FC<{ t: number }> = ({ t }) => {
  const hub: [number, number] = [640, 1190];
  const tAt = [w(P0, "Notion"), w(P0, "GitHub"), w(P0, "Canva")];
  const tiles = [{ y: 860, l: "N", n: "Notion", f: "#FFFFFF" }, { y: 1190, l: "G", n: "GitHub", f: SOFT }, { y: 1520, l: "C", n: "Canva", f: CYAN }];
  const conn = w(P0, "connect");
  const plugX = lerp(430, 500, eo(prog(t, conn, conn + 0.4)));
  const mood = t > conn && t < conn + 0.9 ? "wow" : "happy";
  return (
    <S t={t} r={SC.intro} z0={1} z1={1.07} fx={540} fy={1150}>
      <Page>
        <G t={t} at={w(P0, "MCP")} x={540} y={310} rot={-1.5}>
          <SBox x={-310} y={-98} w={620} h={170} r={24} fill={YELLOW} stroke="none" sw={0} seed={5} />
          <T x={0} y={0} size={230} font={HEAD} weight={800}>MCP</T>
        </G>
        <G t={t} at={w(P0, "AI")} x={200} y={1150} s={0.95}><Bot t={t} mood={mood} seed={3} /></G>
        {t > w(P0, "AI") && (
          <g>
            <Wire a={[320, 1240]} b={[plugX - 150, 1195]} bend={40} seed={7} />
            <g transform={`translate(${plugX} 1190)`}><Plug seed={9} /></g>
          </g>
        )}
        <G t={t} at={conn} x={hub[0]} y={hub[1]} s={1}>
          <SCirc cx={0} cy={0} r={82} fill={YELLOW} seed={31} />
          <T x={0} y={2} size={50} font={HEAD} weight={800}>MCP</T>
        </G>
        {tiles.map((x, i) => (
          <g key={i}>
            <Wire a={[hub[0] + 70, hub[1] + (x.y - hub[1]) * 0.25]} b={[780, x.y]} bend={i === 1 ? 0 : (i === 0 ? -30 : 30)} p={prog(t, tAt[i] + 0.25, tAt[i] + 0.7)} seed={40 + i} />
            <G t={t} at={tAt[i]} x={880} y={x.y}><Tile letter={x.l} label={x.n} fill={x.f} size={150} seed={50 + i} /></G>
          </g>
        ))}
        <G t={t} at={w(P0, "prompts") - 0.1} x={330} y={800}>
          <Bubble w={520} h={120} seed={61} />
          <Typed t={t} at={w(P0, "prompts") + 0.1} text="Summarize my notes" x={0} y={0} size={42} cps={20} />
        </G>
      </Page>
      <Hand x={540} y={470} text="Model Context Protocol" size={66} t={t} at={w(P0, "Model")} />
      <Chip t={t} at={w(P0, "open")} x={540} y={585} text="OPEN STANDARD" size={44} rot={-2} />
      <Chip t={t} at={w(P0, "doing")} x={540} y={1760} text="no manual work" size={46} fill={ORANGE} rot={2} />
    </S>
  );
};

// ------------------------------------------------------------------ retail
export const SRetail: React.FC<{ t: number }> = ({ t }) => {
  const bars = [0.45, 0.7, 0.55, 0.9, 0.75];
  const aiAt = w(P1, "ask");
  const an = w(P1, "analyze");
  const xo = w(P1, "ask");
  const pts: [number, number][] = bars.map((b, i) => [-290 + i * 145, 150 - b * 260 - 20]);
  return (
    <S t={t} r={SC.retail} z0={1} z1={1.07} fx={540} fy={1150}>
      <Page>
        <G t={t} at={w(P1, "retail")} x={540} y={600} to={xo - 0.1}>
          <SBox x={-140} y={-20} w={280} h={150} r={10} fill="#FFFFFF" seed={8} />
          <SPoly pts={[[-175, -20], [175, -20], [145, -95], [-145, -95]]} fill={ORANGE} seed={9} />
          <SLine pts={[[-60, -20], [-50, -95]]} sw={5} seed={10} /><SLine pts={[[60, -20], [50, -95]]} sw={5} seed={11} />
          <SBox x={-32} y={36} w={64} h={94} r={8} fill={CYAN} seed={12} />
          <SBox x={60} y={30} w={64} h={50} r={8} fill={YELLOW} seed={13} />
        </G>
        <G t={t} at={w(P1, "checking")} x={300} y={1050} rot={-3} to={xo - 0.1}>
          <Doc rows={6} seed={14} /><T x={0} y={225} size={44}>sales data</T>
        </G>
        <G t={t} at={w(P1, "updating")} x={780} y={1100} rot={3} to={xo - 0.1}>
          <Doc rows={4} seed={15} cells={false} fill={SOFT} /><T x={0} y={225} size={44}>reports</T>
        </G>
        {t > w(P1, "reports") && t < xo && (
          <>
            <g transform="translate(300 1050)"><Cross s={150} d={prog(t, w(P1, "reports"), w(P1, "reports") + 0.35)} /></g>
            <g transform="translate(780 1100)"><Cross s={150} d={prog(t, w(P1, "reports") + 0.2, w(P1, "reports") + 0.55)} seed={90} /></g>
          </>
        )}
        <G t={t} at={aiAt} x={190} y={1020} s={0.8}><Bot t={t} mood={t > an ? "wow" : "think"} seed={21} /></G>
        <G t={t} at={w(P1, "AI")} x={650} y={900}>
          <Bubble w={640} h={130} seed={72} />
          <Typed t={t} at={w(P1, "AI") + 0.15} text="How were sales this week?" x={0} y={0} size={42} cps={22} />
        </G>
        <G t={t} at={an} x={540} y={1380} dur={0.4}>
          <SBox x={-410} y={-190} w={820} h={380} r={26} fill="#FFFFFF" seed={73} />
          {bars.map((b, i) => { const hh = b * 260 * eo(prog(t, an + 0.2 + i * 0.12, an + 0.7 + i * 0.12)); return hh > 2 ? <SBox key={i} x={-340 + i * 145} y={150 - hh} w={90} h={hh} r={8} fill={i === 3 ? ORANGE : CYAN} seed={80 + i} amp={1.2} /> : null; })}
          <SLine pts={pts} stroke={INK} sw={7} draw={prog(t, an + 0.7, an + 1.4)} seed={95} />
        </G>
        {[0, 1, 2].map((i) => {
          const at = w(P1, "connected") + i * 0.15;
          const x = 300 + i * 240;
          return (
            <g key={i}>
              <Wire a={[540 + (i - 1) * 200, 1570]} b={[x, 1650]} p={prog(t, at + 0.2, at + 0.5)} seed={100 + i} dash="1 0" />
              <G t={t} at={at} x={x} y={1720} s={0.8}><Tile letter={["S", "R", "E"][i]} label={["Sales", "CRM", "Email"][i]} fill={[YELLOW, "#FFFFFF", SOFT][i]} size={110} seed={110 + i} /></G>
            </g>
          );
        })}
      </Page>
      <HeadSeq t={t} items={[
        { text: "Running a retail business?", from: w(P1, "imagine"), to: xo - 0.05, size: 76, hl: [2, 3] },
        { text: "Just ask an AI", from: xo, size: 84, hl: [2, 3] },
      ]} />
      <Chip t={t} at={w(P1, "manually")} x={540} y={800} text="by hand" size={46} fill={SOFT} to={xo - 0.1} rot={-3} />
    </S>
  );
};

// ------------------------------------------------------------------ voice agent
export const SVoice: React.FC<{ t: number }> = ({ t }) => {
  const cal = w(P2, "calendar"), cus = w(P2, "customer"), bk = w(P2, "book");
  return (
    <S t={t} r={SC.voice} z0={1} z1={1.07} fx={540} fy={1100}>
      <Page>
        <G t={t} at={w(P2, "voice")} x={250} y={1060} s={1.1}><Phone t={t} seed={33} /></G>
        <Wire a={[370, 1010]} b={[620, 830]} bend={-40} p={prog(t, cal, cal + 0.45)} seed={140} />
        <Wire a={[370, 1090]} b={[610, 1230]} bend={40} p={prog(t, cus, cus + 0.45)} seed={141} />
        <G t={t} at={cal + 0.1} x={800} y={820}><Calendar tick={prog(t, bk, bk + 0.6)} seed={42} /><T x={0} y={178} size={44}>calendar</T></G>
        <G t={t} at={cus + 0.1} x={790} y={1260}><ContactCard seed={52} /><T x={0} y={128} size={44}>customer info</T></G>
      </Page>
      <HeadSeq t={t} items={[
        { text: "Building a voice agent?", from: w(P2, "Building"), to: w(P2, "use") - 0.05, size: 80, hl: [2, 3] },
        { text: "It can use tools too", from: w(P2, "use"), size: 80, hl: [3] },
      ]} />
      <Chip t={t} at={w(P2, "connected")} x={540} y={1560} text="connected tools" size={46} rot={-2} />
      <Chip t={t} at={bk + 0.5} x={540} y={1680} text="BOOKED!" size={56} fill={GREEN} color={PAPER} rot={2} />
    </S>
  );
};

// ------------------------------------------------------------------ builders
export const SBuild: React.FC<{ t: number }> = ({ t }) => {
  const A: R = [SC.build[0], w(P3, "ElevenLabs") - 0.05];
  const B: R = [w(P3, "ElevenLabs") - 0.05, w(P3, "n8n") - 0.05];
  const C: R = [w(P3, "n8n") - 0.05, SC.build[1]];
  const pr = w(P3, "prompting");
  const run0 = w(P3, "run");
  const bd = w(P3, "build", 1);
  const nodes = [{ x: -290, l: "Trigger" }, { x: 0, l: "AI" }, { x: 290, l: "Send" }];
  const act = (i: number) => prog(t, run0 + i * 0.5, run0 + i * 0.5 + 0.3);
  return (
    <>
      <S t={t} r={A} z0={1} z1={1.06} fx={540} fy={1050}>
        <Page>
          <G t={t} at={w(P3, "build")} x={250} y={1080}><Phone t={t} seed={37} /></G>
          <G t={t} at={w(P3, "build") + 0.15} x={830} y={1080} s={0.85}><Bot t={t} mood="happy" seed={13} /></G>
          <SArrow x1={380} y1={980} x2={700} y2={980} p={prog(t, w(P3, "voice"), w(P3, "voice") + 0.4)} seed={4} />
          <SArrow x1={700} y1={1200} x2={380} y2={1200} p={prog(t, w(P3, "other"), w(P3, "other") + 0.45)} color={ORANGE} seed={5} />
        </Page>
        <HeadSeq t={t} items={[
          { text: "Build voice agents?", from: w(P3, "build"), to: w(P3, "works") - 0.05, size: 82, hl: [1, 2] },
          { text: "It works both ways", from: w(P3, "works"), size: 82, hl: [3] },
        ]} />
      </S>
      <S t={t} r={B} z0={1} z1={1.06} fx={540} fy={1050}>
        <Page>
          <G t={t} at={w(P3, "ElevenLabs")} x={810} y={1010} s={0.9}><Server seed={61} label="ElevenLabs" /></G>
          <G t={t} at={w(P3, "create") - 0.3} x={220} y={1180} s={0.85}><Bot t={t} mood={t > pr ? "think" : "happy"} seed={17} /></G>
          <Wire a={[330, 1230]} b={[650, 1050]} bend={50} p={prog(t, pr - 0.5, pr)} seed={150} />
          <Packet a={[330, 1230]} b={[650, 1050]} u={prog(t, pr + 1.3, pr + 2.0)} />
          <G t={t} at={pr} x={430} y={760}>
            <Bubble w={680} h={130} seed={77} />
            <Typed t={t} at={pr + 0.2} text="Friendly support agent, calm voice" x={0} y={0} size={38} cps={20} />
          </G>
          <G t={t} at={w(P3, "gets")} x={540} y={1560}>
            <SBox x={-370} y={-100} w={740} h={200} r={30} fill="#FFFFFF" seed={78} />
            <SCirc cx={-270} cy={0} r={52} fill={CYAN} seed={79} />
            <SLine pts={[[-292, 4], [-272, -16], [-252, 4]]} sw={7} stroke={PAPER} seed={80} />
            <T x={20} y={-26} size={50} anchor="middle">Support agent</T>
            <T x={20} y={34} size={40} color={GREEN}>Ready</T>
          </G>
          {t > w(P3, "up") && <g transform="translate(300 1560)"><Check s={36} d={prog(t, w(P3, "up"), w(P3, "up") + 0.4)} /></g>}
        </Page>
        <HeadSeq t={t} items={[
          { text: "ElevenLabs has an MCP server", from: w(P3, "ElevenLabs"), to: w(P3, "create") - 0.05, size: 74, hl: [3, 4] },
          { text: "Create an agent with a prompt", from: w(P3, "create"), to: w(P3, "describe") - 0.05, size: 74, hl: [4, 5] },
          { text: "Describe it. It gets set up.", from: w(P3, "describe"), size: 74, hl: [3, 4, 5] },
        ]} />
        <Chip t={t} at={w(P3, "MCP")} x={810} y={1290} text="MCP server" size={44} rot={-3} />
      </S>
      <S t={t} r={C} z0={1} z1={1.06} fx={540} fy={1100}>
        <Page>
          <G t={t} at={w(P3, "n8n")} x={540} y={1130} dur={0.5}>
            <SBox x={-460} y={-330} w={920} h={660} r={34} fill="#FFFFFF" seed={90} />
            <T x={-370} y={-275} size={64} font={HEAD} weight={800}>n8n</T>
            {[0, 1].map((i) => <Wire key={i} a={[nodes[i].x + 100, -60]} b={[nodes[i + 1].x - 100, -60]} p={prog(t, w(P3, "n8n") + 0.3 + i * 0.2, w(P3, "n8n") + 0.6 + i * 0.2)} seed={160 + i} />)}
            {nodes.map((n, i) => (
              <g key={i}>
                <SBox x={n.x - 95} y={-120} w={190} h={120} r={24} fill={act(i) > 0 ? YELLOW : "#FFFFFF"} seed={170 + i} />
                <T x={n.x} y={-60} size={46}>{n.l}</T>
                {act(i) > 0.5 && <g transform={`translate(${n.x + 80} -128)`}><Check s={22} d={1} color={GREEN} seed={i + 3} /></g>}
              </g>
            ))}
            <Packet a={[nodes[0].x + 100, -60]} b={[nodes[1].x - 100, -60]} u={prog(t, run0 + 0.15, run0 + 0.5)} />
            <Packet a={[nodes[1].x + 100, -60]} b={[nodes[2].x - 100, -60]} u={prog(t, run0 + 0.65, run0 + 1.0)} />
            {t > bd && (
              <g>
                <Wire a={[0, 0]} b={[0, 100]} p={prog(t, bd, bd + 0.3)} seed={180} dash="1 0" />
                <SBox x={-95} y={100} w={190} h={120} r={24} fill={t > bd + 0.7 ? CYAN : undefined} dash={t > bd + 0.7 ? undefined : "14 12"} draw={prog(t, bd, bd + 0.5)} seed={181} />
                <T x={0} y={160} size={46}>{t > bd + 0.7 ? "New!" : "+"}</T>
              </g>
            )}
          </G>
          <G t={t} at={bd - 0.3} x={200} y={1230} s={0.5}><Bot t={t} mood="wow" seed={19} /></G>
        </Page>
        <HeadSeq t={t} items={[
          { text: "n8n has one too", from: w(P3, "n8n"), to: w(P3, "so", 1) - 0.05, size: 80, hl: [0] },
          { text: "AI runs your workflows", from: w(P3, "so", 1), to: bd - 0.1, size: 80, hl: [3] },
          { text: "and even builds them", from: bd - 0.1, size: 80, hl: [2, 3] },
        ]} />
      </S>
    </>
  );
};

// ------------------------------------------------------------------ the question
export const SAsk: React.FC<{ t: number }> = ({ t }) => {
  const a = SC.ask[0];
  const close = eo(prog(t, w(P4, "make"), w(P4, "possible") + 0.3));
  return (
    <S t={t} r={SC.ask} z0={1} z1={1.08} fx={540} fy={1000}>
      <Page>
        <G t={t} at={w(P4, "MCP") - 0.2} x={540} y={1050} s={1.2} dur={0.5}>
          <T x={12} y={12} size={600} font={HEAD} weight={800} color={INK}>?</T>
          <T x={0} y={0} size={600} font={HEAD} weight={800} color={ORANGE}>?</T>
        </G>
        <g transform={`translate(${lerp(150, 470, close)} 1500)`}><Plug seed={21} /></g>
        <g transform={`translate(${lerp(950, 650, close)} 1500)`}><Socket seed={22} /></g>
        {t > a && <Spark x={578} y={1500} k={prog(t, w(P4, "possible") + 0.2, w(P4, "possible") + 0.7)} />}
      </Page>
      <HeadSeq t={t} items={[{ text: "How does MCP work?", from: w(P4, "how") + 0.0, size: 90, hl: [3] }]} />
    </S>
  );
};

// ------------------------------------------------------------------ how it works
export const SHow: React.FC<{ t: number }> = ({ t }) => {
  const A: R = [SC.how[0], w(P5, "One") - 0.05];
  const B: R = [w(P5, "One") - 0.05, SC.how[1]];
  const tl = w(P5, "tools"), rd = w(P5, "reads"), cl = w(P5, "calls");
  const rows = ["get_sales", "send_report", "book_slot"];
  const std = w(P5, "One"), cust = w(P5, "custom"), ev = w(P5, "every");
  const L = (cx: number, cy: number) => [[-130, -170], [130, -170], [-130, 170], [130, 170]].map(([dx, dy]) => [cx + dx, cy + dy] as [number, number]);
  const lt = L(270, 1150), rt = L(810, 1150);
  const col = [ORANGE, CYAN, YELLOW, RED];
  const bend = [120, -110, -140, 130];
  return (
    <>
      <S t={t} r={A} z0={1} z1={1.07} fx={540} fy={1050}>
        <Page>
          <G t={t} at={w(P5, "MCP")} x={640} y={800} s={0.8}><Server seed={64} label="MCP server" /></G>
          <SLine pts={[[640, 975], [640, 1150]]} dash="16 14" sw={6} draw={prog(t, tl - 0.3, tl + 0.1)} seed={190} />
          <G t={t} at={tl - 0.2} x={640} y={1340} dur={0.4}>
            <SBox x={-270} y={-165} w={540} h={330} r={26} fill="#FFFFFF" seed={191} />
            <T x={0} y={-125} size={40} color={ORANGE}>tools</T>
            {rows.map((r, i) => {
              const on = i === 1 ? prog(t, cl, cl + 0.25) : 0;
              return (
                <g key={i} opacity={prog(t, tl + i * 0.25, tl + i * 0.25 + 0.2)}>
                  {on > 0 && <SBox x={-240} y={-86 + i * 80} w={480} h={64} r={14} fill={YELLOW} stroke="none" sw={0} seed={200 + i} />}
                  <T x={-210} y={-54 + i * 80} size={44} anchor="start" weight={400}>{r}</T>
                </g>
              );
            })}
          </G>
          <G t={t} at={w(P5, "AI") - 0.15} x={150} y={1340} s={0.75}><Bot t={t} mood={t > cl ? "wow" : t > rd ? "think" : "happy"} lookX={t > rd ? 6 : 0} seed={23} /></G>
          <SArrow x1={250} y1={1290} x2={360} y2={1290} p={prog(t, rd, rd + 0.35)} color={CYAN} seed={8} />
          <Packet a={[230, 1400]} b={[380, 1400]} u={prog(t, cl + 0.1, cl + 0.55)} color={ORANGE} />
        </Page>
        <HeadSeq t={t} items={[
          { text: "A server lists its tools", from: w(P5, "An") - 0.1, to: w(P5, "AI") - 0.1, size: 76, hl: [3, 4] },
          { text: "The AI reads the list", from: w(P5, "AI") - 0.1, to: cl - 0.05, size: 76, hl: [3, 4] },
          { text: "and calls a tool", from: cl - 0.05, size: 76, hl: [2, 3] },
        ]} />
      </S>
      <S t={t} r={B} z0={1} z1={1.06} fx={540} fy={1150}>
        <Page>
          <G t={t} at={std} x={0} y={0} dur={0.2}><g /></G>
          {t > std && (
            <g>
              <SCirc cx={810} cy={1150} r={62} fill={YELLOW} seed={210} draw={prog(t, std, std + 0.4)} />
              <T x={810} y={1152} size={46} font={HEAD} weight={800}>AI</T>
              {rt.map((p, i) => <SLine key={i} pts={[[810 + (p[0] - 810) * 0.4, 1150 + (p[1] - 1150) * 0.4], [810 + (p[0] - 810) * 0.78, 1150 + (p[1] - 1150) * 0.78]]} stroke={GREEN} sw={8} draw={prog(t, std + 0.2 + i * 0.08, std + 0.5 + i * 0.08)} seed={215 + i} />)}
              {rt.map((p, i) => <G key={i} t={t} at={std + 0.3 + i * 0.08} x={p[0]} y={p[1]} s={0.65}><Tile letter={["N", "G", "C", "S"][i]} fill={["#FFFFFF", SOFT, CYAN, YELLOW][i]} size={150} seed={220 + i} /></G>)}
              {t > std + 1.5 && <g transform="translate(810 1470)"><Check s={34} d={prog(t, std + 1.5, std + 1.9)} /></g>}
            </g>
          )}
          {t > cust && (
            <g>
              <SCirc cx={270} cy={1150} r={62} fill={YELLOW} seed={230} draw={prog(t, cust, cust + 0.4)} />
              <T x={270} y={1152} size={46} font={HEAD} weight={800}>AI</T>
              {lt.map((p, i) => <Wire key={i} a={[270, 1150]} b={p} bend={bend[i]} p={prog(t, cust + 0.2 + i * 0.12, cust + 0.6 + i * 0.12)} color={col[i]} seed={235 + i} />)}
              {lt.map((p, i) => <G key={i} t={t} at={cust + 0.4 + i * 0.12} x={p[0]} y={p[1]} s={0.65}><Tile letter={["N", "G", "C", "S"][i]} fill={["#FFFFFF", SOFT, CYAN, YELLOW][i]} size={150} seed={240 + i} /></G>)}
              {t > ev && <g transform="translate(270 1150)"><Cross s={200} d={prog(t, ev, ev + 0.5)} /></g>}
            </g>
          )}
        </Page>
        <HeadSeq t={t} items={[
          { text: "One standard", from: std, to: cust - 0.05, size: 92, hl: [1] },
          { text: "No custom link for every app", from: cust - 0.05, size: 72, hl: [4, 5] },
        ]} />
        <Hand x={810} y={1540} text="one standard" size={52} t={t} at={std + 0.6} />
        <Hand x={270} y={1540} text="custom for each" size={52} t={t} at={cust + 0.4} color={RED} />
      </S>
    </>
  );
};

// ------------------------------------------------------------------ care
export const SCare: React.FC<{ t: number }> = ({ t }) => {
  const A: R = [SC.care[0], w(P6, "And") - 0.05];
  const C: R = [w(P6, "And") - 0.05, SC.care[1]];
  const autoW = w(P6, "automatically"), someone = w(P6, "Someone"), bd = w(P6, "build"), srv = w(P6, "MCP", 1);
  let px = 340;
  if (t < 71.6) px = 340;
  else if (t < 72.4) px = lerp(340, 639, eo(prog(t, 71.6, 72.4)));
  else if (t < 73.1) px = lerp(639, 470, eo(prog(t, 72.4, 73.1)));
  else if (t < 75.9) px = 470;
  else if (t < 76.8) px = lerp(470, 669, eo(prog(t, 75.9, 76.8)));
  else px = 669;
  const hit = prog(t, 72.4, 72.9);
  const ask = w(P6, "ask"), allowT = w(P6, "tool", 0) + 0.0;
  const clickAt = w(P6, "tool") + 0.25;
  const cx = lerp(900, 710, eo(prog(t, ask + 0.6, clickAt - 0.1))), cy = lerp(1560, 1170, eo(prog(t, ask + 0.6, clickAt - 0.1)));
  const press = prog(t, clickAt, clickAt + 0.1) * (1 - prog(t, clickAt + 0.12, clickAt + 0.25));
  const allowed = t > clickAt + 0.05;
  void allowT;
  return (
    <>
      <S t={t} r={A} z0={1} z1={1.07} fx={540} fy={1150}>
        <Page>
          <G t={t} at={w(P6, "One") - 0.1} x={190} y={1150} s={0.85}><Bot t={t} mood={t > 72.4 && t < 76 ? "flat" : "happy"} seed={25} /></G>
          <Wire a={[309, 1235]} b={[px - 150, 1190]} bend={40} seed={250} />
          <g transform={`translate(${px} 1190)`}><Plug seed={9} /></g>
          <G t={t} at={w(P6, "MCP")} x={830} y={1150}><Tile letter="App" fill="#FFFFFF" size={230} seed={260} /></G>
          {t > bd && <G t={t} at={bd} x={735} y={1190}><Socket seed={262} /></G>}
          <Spark x={705} y={1190} k={hit} />
          {t > autoW && t < someone && <g transform="translate(830 1150)"><Cross s={150} d={prog(t, autoW, autoW + 0.4)} /></g>}
          {t > bd && <G t={t} at={bd} x={830} y={880} s={0.9}><Gear rot={t * 140} seed={265} /></G>}
          {t > 76.9 && <g transform="translate(900 960)"><Check s={44} d={prog(t, 76.9, 77.25)} /></g>}
        </Page>
        <HeadSeq t={t} items={[
          { text: "One important thing", from: w(P6, "One") - 0.1, to: w(P6, "MCP") - 0.15, size: 78, hl: [1, 2] },
          { text: "Not every app works automatically", from: w(P6, "MCP") - 0.1, to: someone - 0.05, size: 70, hl: [3, 4] },
          { text: "Someone builds the server", from: someone - 0.05, size: 76, hl: [2, 3] },
        ]} />
        <Chip t={t} at={srv} x={830} y={1400} text="MCP server" size={44} rot={-3} />
      </S>
      <S t={t} r={C} z0={1} z1={1.08} fx={540} fy={1100}>
        <Page>
          <G t={t} at={w(P6, "standard") + 0.3} x={190} y={1540} s={0.6}><Bot t={t} mood={allowed ? "happy" : "think"} seed={27} /></G>
          <G t={t} at={ask - 0.1} x={540} y={1010}>
            <SBox x={-380} y={-230} w={760} h={460} r={36} fill="#FFFFFF" seed={270} />
            <T x={0} y={-160} size={62}>Allow this tool?</T>
            <SBox x={-200} y={-90} w={400} h={74} r={20} fill={YELLOW} seed={271} />
            <T x={0} y={-52} size={44}>send_report</T>
            <SBox x={-320} y={50} w={290} h={110} r={24} fill="#FFFFFF" seed={272} />
            <T x={-175} y={106} size={46}>Deny</T>
            <SBox x={30} y={50} w={290} h={110} r={24} fill={allowed ? GREEN : SOFT} seed={273} />
            <T x={175} y={106} size={46} color={allowed ? PAPER : INK}>{allowed ? "Allowed" : "Allow"}</T>
          </G>
          {t > ask + 0.5 && <Cursor x={cx} y={cy} press={press} />}
        </Page>
        <HeadSeq t={t} items={[{ text: "The AI must ask first", from: w(P6, "standard") - 0.1, size: 84, hl: [3, 4] }]} />
        <Chip t={t} at={w(P6, "permission")} x={540} y={1700} text="your permission" size={50} rot={-2} />
      </S>
    </>
  );
};

// ------------------------------------------------------------------ summary + end card
export const SSum: React.FC<{ t: number }> = ({ t }) => {
  const r: R = [SC.sum[0], VOICE_END + 0.15];
  const ans = w(P7, "answers"), into = w(P7, "into"), act = w(P7, "actually");
  const tiles = [{ l: "N", n: "Notion", f: "#FFFFFF" }, { l: "G", n: "GitHub", f: SOFT }, { l: "C", n: "Canva", f: CYAN }];
  const ticks = [w(P7, "get"), w(P7, "work"), w(P7, "done")];
  return (
    <S t={t} r={r} z0={1} z1={1.07} fx={540} fy={1200}>
      <Page>
        <G t={t} at={w(P7, "something")} x={540} y={1090} s={1.2}><Bot t={t} mood={t > into ? "happy" : "flat"} seed={29} wave={t > ticks[2]} /></G>
        <G t={t} at={ans} x={540} y={720} to={into} >
          <Bubble w={600} h={120} seed={281} />
          <Typed t={t} at={ans + 0.1} text="Here's the answer." x={0} y={0} size={46} cps={20} />
        </G>
        {tiles.map((x, i) => {
          const at = act + i * 0.22;
          const tx = 240 + i * 300;
          return (
            <g key={i}>
              <Wire a={[540 + (i - 1) * 90, 1380]} b={[tx, 1540]} bend={(i - 1) * -30} p={prog(t, at + 0.2, at + 0.55)} seed={290 + i} />
              <G t={t} at={at} x={tx} y={1640} s={0.9}><Tile letter={x.l} label={x.n} fill={x.f} size={140} seed={295 + i} /></G>
              {t > ticks[i] && <g transform={`translate(${tx + 70} 1550)`}><Check s={28} d={prog(t, ticks[i], ticks[i] + 0.3)} /></g>}
            </g>
          );
        })}
      </Page>
      <HeadSeq t={t} items={[
        { text: "In simple terms", from: w(P7, "In") - 0.05, to: w(P7, "AI") - 0.05, size: 84, hl: [1, 2] },
        { text: "AI that just answers", from: w(P7, "AI") - 0.05, to: into - 0.02, size: 84, hl: [2, 3] },
        { text: "AI that gets work done", from: into - 0.02, size: 84, hl: [3, 4] },
      ]} />
    </S>
  );
};

export const SEnd: React.FC<{ t: number }> = ({ t }) => {
  const a = VOICE_END + 0.15;
  return (
    <S t={t} r={[a, END]} z0={1} z1={1.05} fx={540} fy={1000}>
      <Page>
        <G t={t} at={a + 0.1} x={540} y={760} s={1.15}><Bot t={t} mood="happy" wave seed={31} /></G>
        <G t={t} at={a + 0.35} x={540} y={1240}>
          <SBox x={-390} y={-80} w={780} h={150} r={28} fill={YELLOW} stroke="none" sw={0} seed={300} />
          <T x={0} y={-4} size={92} font={HEAD} weight={800}>FOLLOW FOR MORE</T>
        </G>
        <G t={t} at={a + 0.6} x={540} y={1450}><T x={0} y={0} size={84} color={INK}>Saud Ahmad</T></G>
      </Page>
    </S>
  );
};
