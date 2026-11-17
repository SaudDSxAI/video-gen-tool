import React from "react";
import { CARD, DIM, INK, LINE, LS, TEAL, TEAL_L, appear, clamp, eio, eo, lerp, prog, w, ws } from "./common";
import { Accent, Bars, Big, Box, Bulb, CheckMark, CrossMark, Label, Person, Scene, Strike, Svg, Tag } from "./Parts";
import { FB, FM } from "./fonts";

const sc = (a: string, b: string | null, end = 9999): [number, number] => [Math.max(0, LS(a) - 0.25), b ? LS(b) - 0.02 : end];
const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 === 0 ? r : r * 0.45; pts.push(`${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`); }
  return pts.join(" ");
};
const Txt: React.FC<{ children: React.ReactNode; size?: number; color?: string; font?: string }> = ({ children, size = 44, color = INK, font = FM }) => (
  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: font, fontWeight: 700, fontSize: size, color, lineHeight: 1.1, whiteSpace: "pre-line" }}>{children}</div>
);

/* ================= S5: reason 3 (sounds new is not the same as works) ================= */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p04s00", "p05s00");
  const o1 = ws("p04s01", "In") - 0.25;
  const o4 = ws("p04s04", "The") - 0.25;
  // bar chart (illustration, no numbers)
  const base = 1330, bw = 120;
  const grow = (at: number) => eo(prog(t, at, at + 0.6));
  const drop = eio(prog(t, w("p04s02", "lost"), w("p04s02", "lost") + 0.9));
  const gNew = grow(w("p04s01", "judged")), gDo = grow(w("p04s01", "doable"));
  const aiNew = 640 - 240 * drop, aiDo = 432 - 176 * drop;
  const chartOn = t > w("p04s01", "In") - 0.1 && t < o4 + 0.3;
  const co = chartOn ? Math.min(appear(t, w("p04s01", "In"), 0.25), 1 - prog(t, o4, o4 + 0.2)) : 0;
  const stars = [0, 1, 2, 3, 4];
  const wob = (i: number) => 1 + 0.08 * Math.sin(t * 7 + i * 1.7) * prog(t, w("p04s04", "reliable"), w("p04s04", "reliable") + 0.3);
  return (
    <Scene t={t} from={a} to={b}>
      <Tag t={t} at={w("p04s00", "Third")} text="REASON 3" />
      <Big t={t} at={w("p04s00", "idea")} y={300} size={84} text={<>Sounds new<br />is not the same<br />as <Accent>works.</Accent></>} out={o1} />
      <Box t={t} at={w("p04s00", "sounds")} x={80} y={820} w={420} h={380} out={o1}>
        <Bulb x={130} y={90} size={160} color={TEAL} sw={5} />
        <div style={{ position: "absolute", left: 0, top: 300, width: 420, textAlign: "center", fontFamily: FM, fontWeight: 700, fontSize: 44, color: INK }}>sounds new</div>
      </Box>
      <Box t={t} at={w("p04s00", "works")} x={580} y={820} w={420} h={380} dash stroke={TEAL} sw={5} out={o1}>
        <CheckMark x={130} y={70} size={160} p={eo(prog(t, w("p04s00", "works") + 0.2, w("p04s00", "works") + 0.7))} />
        <div style={{ position: "absolute", left: 0, top: 300, width: 420, textAlign: "center", fontFamily: FM, fontWeight: 700, fontSize: 44, color: TEAL }}>works</div>
      </Box>
      {/* chart */}
      <Box t={t} at={w("p04s01", "In")} x={80} y={420} w={920} h={1000} r={40} out={o4}>
        <Label t={t} at={w("p04s01", "In")} x={0} y={40} w={920} text={t > ws("p04s02", "In") - 0.1 ? "after building them" : "on paper"} size={50} color={t > ws("p04s02", "In") - 0.1 ? TEAL : INK} />
      </Box>
      <Svg o={co}>
        {/* legend */}
        <rect x={140} y={565} width={34} height={34} rx={9} fill={INK} /><text x={186} y={594} fontFamily={FM} fontWeight={700} fontSize={36} fill={INK}>human ideas</text>
        <rect x={560} y={565} width={34} height={34} rx={9} fill={TEAL} /><text x={606} y={594} fontFamily={FM} fontWeight={700} fontSize={36} fill={INK}>AI ideas</text>
        <line x1={130} y1={base} x2={950} y2={base} stroke={LINE} strokeWidth={5} strokeLinecap="round" />
        {/* group 1: how new */}
        <rect x={215} y={base - 480 * gNew} width={bw} height={480 * gNew} rx={16} fill={INK} />
        <rect x={355} y={base - aiNew * gNew} width={bw} height={aiNew * gNew} rx={16} fill={TEAL} />
        {/* group 2: how doable */}
        <rect x={605} y={base - 528 * gDo} width={bw} height={528 * gDo} rx={16} fill={INK} />
        <rect x={745} y={base - aiDo * gDo} width={bw} height={aiDo * gDo} rx={16} fill={TEAL} />
        <text x={340} y={base + 60} fontFamily={FM} fontWeight={700} fontSize={40} fill={DIM} textAnchor="middle" opacity={gNew}>how new</text>
        <text x={730} y={base + 60} fontFamily={FM} fontWeight={700} fontSize={40} fill={DIM} textAnchor="middle" opacity={gDo}>how doable</text>
      </Svg>
      <Box t={t} at={ws("p04s01", "100") - 0.1} x={80} y={1470} w={470} h={96} r={48} fill={TEAL_L} stroke={TEAL_L} out={ws("p04s02", "In") - 0.2}>
        <Txt size={38} color={TEAL}>100+ researchers</Txt>
      </Box>
      <Label t={t} at={w("p04s03", "On")} x={80} y={1470} w={920} text={"human ideas did better,\non many measures"} size={44} color={INK} out={o4} />
      {/* AI judging its own ideas */}
      <Big t={t} at={w("p04s04", "The")} y={300} size={84} text={<>AI is not<br />reliable at <Accent>judging</Accent><br />its own ideas.</>} />
      <Box t={t} at={w("p04s04", "judging")} x={140} y={780} w={800} h={330}>
        <Bulb x={60} y={80} size={120} color={DIM} sw={5} rays={false} />
        <svg style={{ position: "absolute", left: 230, top: 60 }} width={540} height={110} viewBox="0 0 540 110">
          {stars.map((i) => <polygon key={i} points={star(55 + i * 108, 55, 48)} fill={TEAL} transform={`translate(${55 + i * 108} 55) scale(${wob(i)}) translate(${-(55 + i * 108)} -55)`} />)}
        </svg>
        <div style={{ position: "absolute", left: 230, top: 200, width: 540, fontFamily: FM, fontWeight: 700, fontSize: 40, color: DIM }}>its own score for its idea</div>
      </Box>
      <Big t={t} at={w("p04s04", "reliable")} y={1130} x={440} w={200} size={150} color={TEAL} align="center" text="?" />
    </Scene>
  );
};

/* ================= S6: FunSearch ================= */
const MiniCards: React.FC<{ t: number; at: number; x: number; y: number; marks?: boolean[]; markAt?: number; best?: number; out?: number }> = ({ t, at, x, y, marks, markAt = 0, best, out }) => (
  <>
    {[0, 1, 2, 3, 4].map((i) => {
      const keep = marks ? marks[i] : false;
      const hot = best !== undefined && t > best && keep;
      return (
        <Box key={i} t={t} at={at + i * 0.08} x={x + i * 84} y={y} w={70} h={96} r={14} fill={hot ? TEAL_L : CARD} stroke={hot ? TEAL : LINE} sw={hot ? 5 : 3} out={out} dy={14}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FM, fontWeight: 700, fontSize: 30, color: hot ? TEAL : DIM }}>{"{ }"}</div>
          {marks && t > markAt + i * 0.12 && (keep ? <CheckMark x={14} y={108} size={42} sw={9} p={eo(prog(t, markAt + i * 0.12, markAt + i * 0.12 + 0.3))} /> : <CrossMark x={14} y={108} size={42} sw={7} p={eo(prog(t, markAt + i * 0.12, markAt + i * 0.12 + 0.3))} />)}
        </Box>
      );
    })}
  </>
);
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p05s00", "p06s00");
  const oNo = ws("p05s01", "Google") - 0.25;
  const oDiag = ws("p05s04", "With") - 0.25;
  const marks = [true, false, true, false, false];
  const back = eo(prog(t, w("p05s03", "best"), w("p05s03", "best") + 0.8));
  const bars = [150, 215, 285, 345, 470];
  const recAt = w("p05s04", "record");
  return (
    <Scene t={t} from={a} to={b}>
      <Big t={t} at={w("p05s00", "So")} y={440} size={120} text={<>Is AI<br />useless here?</>} out={oNo} />
      <Big t={t} at={w("p05s01", "No")} y={960} size={260} color={TEAL} text="No." out={oNo} />
      <Tag t={t} at={w("p05s01", "Google")} text="GOOGLE DEEPMIND" />
      <Big t={t} at={w("p05s01", "FunSearch")} y={300} size={130} text={<Accent>FunSearch</Accent>} />
      {/* loop diagram */}
      <Box t={t} at={w("p05s02", "AI")} x={80} y={560} w={406} h={230} out={oDiag}>
        <Txt size={46}>{"AI writes\nprograms"}</Txt>
      </Box>
      <MiniCards t={t} at={w("p05s02", "programs")} x={80} y={830} out={oDiag} />
      <Box t={t} at={w("p05s02", "checker")} x={594} y={560} w={406} h={230} stroke={TEAL} sw={6} fill={TEAL_L} out={oDiag}>
        <Txt size={46} color={TEAL}>{"checker\ntests each"}</Txt>
      </Box>
      <MiniCards t={t} at={w("p05s02", "every")} x={594} y={830} marks={marks} markAt={w("p05s02", "one")} best={w("p05s03", "best")} out={oDiag} />
      <Svg o={t > w("p05s02", "programs") && t < oDiag + 0.3 ? Math.min(appear(t, w("p05s02", "programs"), 0.3), 1 - prog(t, oDiag, oDiag + 0.2)) : 0}>
        <line x1={496} y1={640} x2={584} y2={640} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <path d="M572 620 L594 640 L572 660" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {back > 0 && <>
          <path d={`M 797 1020 L 797 ${1020 + 140 * back} L ${797 - 514 * back} ${1020 + 140 * back}`} stroke={TEAL} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          {back > 0.95 && <path d="M303 1140 L281 1160 L303 1180" stroke={TEAL} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        </>}
      </Svg>
      <Label t={t} at={w("p05s03", "best")} x={80} y={1215} w={920} align="center" text={"the best ones are kept,\nto make better guesses"} size={46} color={TEAL} out={oDiag} />
      {/* record */}
      <Big t={t} at={recAt} y={460} size={140} text={<>New <Accent>record.</Accent></>} />
      <Label t={t} at={w("p05s04", "open")} x={80} y={640} w={920} align="left" text="for an open math problem" size={50} color={INK} />
      <Svg o={t > w("p05s04", "found") - 0.05 ? 1 : 0}>
        {bars.map((h, i) => {
          const at = w("p05s04", "found") + i * 0.14;
          const p = eo(prog(t, at, at + 0.4));
          const last = i === bars.length - 1;
          return <rect key={i} x={110 + i * 180} y={1500 - h * p} width={130} height={h * p} rx={16} fill={last ? TEAL : LINE} />;
        })}
        <line x1={90} y1={1500 - 345} x2={990} y2={1500 - 345} stroke={DIM} strokeWidth={5} strokeDasharray="4 18" strokeLinecap="round" opacity={eo(prog(t, recAt + 0.6, recAt + 1))} />
        <text x={95} y={1500 - 365} fontFamily={FM} fontWeight={700} fontSize={36} fill={DIM} textAnchor="start" opacity={eo(prog(t, recAt + 0.6, recAt + 1))}>old record</text>
        <line x1={80} y1={1500} x2={1000} y2={1500} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      </Svg>
    </Scene>
  );
};

/* ================= S7: the lesson ================= */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p06s00", "p07s00");
  return (
    <Scene t={t} from={a} to={b}>
      <Tag t={t} at={w("p06s00", "lesson")} text="THE LESSON" />
      <Box t={t} at={w("p06s01", "AI")} x={80} y={560} w={300} h={240}><Txt size={96} font={FB}>AI</Txt></Box>
      <Big t={t} at={w("p06s01", "pair")} x={380} w={120} y={600} size={120} color={TEAL} align="center" text="+" />
      <Box t={t} at={w("p06s01", "way")} x={500} y={560} w={500} h={240} stroke={TEAL} sw={6}>
        <CheckMark x={40} y={90} size={70} sw={9} p={eo(prog(t, w("p06s01", "test"), w("p06s01", "test") + 0.5))} />
        <div style={{ position: "absolute", left: 120, top: 0, width: 360, height: 240, display: "flex", alignItems: "center", fontFamily: FM, fontWeight: 700, fontSize: 48, color: INK, lineHeight: 1.1 }}>a way to test</div>
      </Box>
      <Big t={t} at={w("p06s01", "test")} x={80} w={920} y={850} size={120} color={DIM} align="center" text="=" />
      <Box t={t} at={w("p06s01", "them") - 0.3} x={80} y={1040} w={920} h={290} fill={TEAL} stroke={TEAL}>
        <Txt size={92} color="#fff" font={FB}>{"ideas that\nactually work"}</Txt>
      </Box>
    </Scene>
  );
};

/* ================= S8: how to use it ================= */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p07s00", "p08s00");
  const o1 = ws("p07s02", "Ask") - 0.25;
  const o2 = ws("p07s03", "Then") - 0.25;
  const o3 = ws("p07s04", "Finally") - 0.25;
  const hot = [6, 13];
  const throwAt = w("p07s02", "throw");
  const gridAt = w("p07s02", "twenty");
  const cell = 150, gap = 20, x0 = 210, y0 = 520;
  const chips = [["your city", "city"], ["your skills", "skills"], ["your budget", "budget"]];
  return (
    <Scene t={t} from={a} to={b}>
      <Tag t={t} at={w("p07s00", "You")} text="THE TRICK" />
      {/* just one idea */}
      <Big t={t} at={w("p07s01", "Don't")} y={300} size={96} text={<>Not just <Accent>one.</Accent></>} out={o1} />
      <Box t={t} at={w("p07s01", "ask")} x={290} y={620} w={500} h={420} out={o1}>
        <Bulb x={50} y={110} size={140} color={INK} sw={6} rays={false} />
        <Bars x={250} y={130} w={200} rows={[1, 0.8, 0.55]} hgt={16} gap={22} />
      </Box>
      <div style={{ opacity: t > ws("p07s01", "just") && t < o1 + 0.3 ? 1 - prog(t, o1, o1 + 0.2) : 0 }}>
        <CrossMark x={420} y={710} size={240} color={TEAL} sw={14} p={eo(prog(t, w("p07s01", "one"), w("p07s01", "one") + 0.5))} />
      </div>
      {/* ask for twenty */}
      <Big t={t} at={gridAt - 0.1} y={300} size={96} text={<>Ask for <Accent>twenty.</Accent></>} out={o2} />
      <Svg o={t > gridAt - 0.05 && t < o3 + 0.3 ? Math.min(1, 1 - prog(t, o3, o3 + 0.2)) : 0}>
        {Array.from({ length: 20 }).map((_, i) => {
          const c = i % 4, r = Math.floor(i / 4);
          const x = x0 + c * (cell + gap), y = y0 + r * (cell + gap);
          const at = gridAt + i * 0.045;
          const p = eo(prog(t, at, at + 0.25));
          const isHot = hot.includes(i);
          const away = eo(prog(t, throwAt + (i % 7) * 0.05, throwAt + 0.5 + (i % 7) * 0.05));
          const op = isHot ? p : p * (1 - 0.65 * away);
          return (
            <g key={i} opacity={op} transform={`translate(${x + cell / 2} ${y + cell / 2}) scale(${0.85 + 0.15 * p}) translate(${-(x + cell / 2)} ${-(y + cell / 2)})`}>
              <rect x={x} y={y} width={cell} height={cell} rx={30} fill={isHot && away > 0.3 ? TEAL : CARD} stroke={isHot && away > 0.3 ? TEAL : LINE} strokeWidth={3} />
              {isHot && away > 0.3
                ? <path d={`M${x + 42} ${y + 78} l22 22 l44 -48`} stroke="#fff" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                : <line x1={x + 44} y1={y + cell / 2} x2={x + cell - 44} y2={y + cell / 2} stroke={LINE} strokeWidth={8} strokeLinecap="round" />}
            </g>
          );
        })}
      </Svg>
      <Label t={t} at={throwAt} x={80} y={1400} w={920} text="throw away the obvious ones" size={48} color={INK} out={o2} />
      {/* add what only you know */}
      <Big t={t} at={w("p07s03", "add")} y={300} size={90} text={<>Add what<br /><Accent>only you know.</Accent></>} out={o3} />
      {chips.map(([txt, key], i) => (
        <Box key={key} t={t} at={w("p07s03", key)} x={95 + i * 310} y={1400} w={270} h={96} r={48} fill={TEAL_L} stroke={TEAL} sw={4} out={o3}>
          <Txt size={34} color={TEAL}>{txt}</Txt>
        </Box>
      ))}
      {/* test with real people */}
      <Big t={t} at={w("p07s04", "test")} y={300} size={96} text={<>Test it with<br /><Accent>real people.</Accent></>} />
      <Box t={t} at={w("p07s04", "ideas")} x={290} y={620} w={500} h={420} stroke={TEAL} sw={6} fill={TEAL_L}>
        <Bulb x={50} y={110} size={140} color={TEAL} sw={6} rays={false} />
        <Bars x={250} y={130} w={200} rows={[1, 0.8, 0.55]} hgt={16} gap={22} color="#fff" />
      </Box>
      {[0, 1, 2].map((i) => {
        const at = w("p07s04", "real") + i * 0.15;
        const p = eo(prog(t, at, at + 0.3));
        const ck = eo(prog(t, w("p07s04", "people") + i * 0.12, w("p07s04", "people") + 0.4 + i * 0.12));
        return (
          <React.Fragment key={i}>
            <div style={{ opacity: p }}><Person x={200 + i * 270} y={1210} size={140} /></div>
            <div style={{ opacity: ck }}><CheckMark x={235 + i * 270} y={1140} size={70} sw={10} /></div>
          </React.Fragment>
        );
      })}
    </Scene>
  );
};

/* ================= S9: unique is not the same as a good business ================= */
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p08s00", "p09s00");
  return (
    <Scene t={t} from={a} to={b}>
      <Big t={t} at={w("p08s00", "Because")} y={300} size={92} text={<>A unique idea<br />is not always<br />a <Accent>good business.</Accent></>} />
      <Box t={t} at={w("p08s00", "unique")} x={80} y={800} w={400} h={360}>
        <Bulb x={120} y={90} size={150} color={TEAL} sw={5} />
        <div style={{ position: "absolute", left: 0, top: 285, width: 400, textAlign: "center", fontFamily: FM, fontWeight: 700, fontSize: 42, color: INK }}>unique idea</div>
      </Box>
      <Box t={t} at={w("p08s00", "good")} x={600} y={800} w={400} h={360} dash stroke={DIM} sw={4}>
        <div style={{ position: "absolute", left: 0, top: 50, width: 400, textAlign: "center", fontFamily: FB, fontWeight: 800, fontSize: 200, color: DIM, lineHeight: 1 }}>?</div>
        <div style={{ position: "absolute", left: 0, top: 285, width: 400, textAlign: "center", fontFamily: FM, fontWeight: 700, fontSize: 42, color: DIM }}>good business</div>
      </Box>
      <Svg o={appear(t, w("p08s00", "unique") + 0.4, 0.3)}>
        <line x1={505} y1={980} x2={575} y2={980} stroke={DIM} strokeWidth={7} strokeDasharray="2 16" strokeLinecap="round" />
      </Svg>
      <Big t={t} at={w("p08s01", "whether")} y={1330} size={110} text={<>Do people<br /><Accent>want it?</Accent></>} />
    </Scene>
  );
};

/* ================= S10: closing ================= */
export const S10: React.FC<{ t: number; end: number }> = ({ t, end }) => {
  const [a] = sc("p09s00", null);
  return (
    <Scene t={t} from={a} to={end}>
      <Big t={t} at={w("p09s00", "can")} y={360} size={112} text={<>Can AI give you a <Accent>truly unique</Accent> idea?</>} />
      <Big t={t} at={w("p09s01", "It")} y={960} size={104} text={<>It can help<br />you <Accent>find one.</Accent></>} />
      <Label t={t} at={w("p09s01", "but")} x={80} y={1250} w={920} align="left" text="The real advantage is how you use it." size={48} color={INK} />
      <Box t={t} at={w("p09s01", "Follow")} x={240} y={1390} w={600} h={120} r={60} fill={TEAL} stroke={TEAL}>
        <Txt size={52} color="#fff">Follow for more</Txt>
      </Box>
      <Label t={t} at={w("p09s01", "Follow") + 0.25} x={240} y={1535} w={600} text="Saud Ahmad" size={42} color={DIM} />
    </Scene>
  );
};
