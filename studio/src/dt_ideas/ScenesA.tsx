import React from "react";
import { DIM, INK, LINE, LS, TEAL, TEAL_L, CARD, appear, eio, eo, lerp, prog, w, ws } from "./common";
import { Accent, Bars, Big, Box, Bulb, Dot, Label, Person, Scene, Strike, Svg, Tag } from "./Parts";
import { FB, FM } from "./fonts";

const sc = (a: string, b: string): [number, number] => [Math.max(0, LS(a) - 0.25), LS(b) - 0.02];
/** a small idea card (bulb + two text bars) used again and again */
const IdeaCard: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; hot?: boolean; out?: number; dim?: boolean }> = ({ t, at, x, y, w: ww, h, hot, out, dim }) => (
  <Box t={t} at={at} x={x} y={y} w={ww} h={h} stroke={hot ? TEAL : LINE} sw={hot ? 6 : 3} fill={hot ? TEAL_L : CARD} out={out}>
    <Bulb x={ww * 0.1} y={h * 0.2} size={ww * 0.26} color={hot ? TEAL : dim ? DIM : INK} sw={6} rays={false} />
    <Bars x={ww * 0.46} y={h * 0.3} w={ww * 0.42} rows={[1, 0.8, 0.55]} hgt={14} gap={18} color={hot ? "#fff" : LINE} />
  </Box>
);

/* ================= S1: hook ================= */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p00s00", "p01s00");
  const outChat = ws("p00s02", "Is") - 0.22;
  const yourAt = w("p00s02", "your"), sameAt = w("p00s02", "similar");
  const cols = [85, 395, 705];
  const pos = (i: number): [number, number] => [cols[i % 3], 720 + Math.floor(i / 3) * 290];
  return (
    <Scene t={t} from={0} to={b}>
      <Tag t={t} at={0.1} text="AI EXPLAINED" />
      {/* chat */}
      <Box t={t} at={w("p00s00", "Ask")} x={330} y={430} w={670} h={140} r={36} fill={INK} stroke={INK} out={outChat}>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FM, fontWeight: 700, fontSize: 42, color: "#fff" }}>Give me a business idea</div>
      </Box>
      <Box t={t} at={w("p00s00", "answer")} x={80} y={640} w={820} h={330} out={outChat}>
        <Bulb x={60} y={80} size={120} color={TEAL} sw={5} />
        <Bars x={240} y={90} w={500} rows={[1, 0.86, 0.62]} hgt={20} gap={30} />
      </Box>
      <Box t={t} at={w("p00s00", "two")} x={80} y={1010} w={330} h={92} r={46} fill={TEAL_L} stroke={TEAL_L} out={outChat}>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FM, fontWeight: 700, fontSize: 40, color: TEAL }}>2 seconds</div>
      </Box>
      <Big t={t} at={w("p00s01", "real")} y={1290} size={100} text={<>The real<br />question.</>} out={outChat} />
      {/* same idea for everyone */}
      <Big t={t} at={yourAt} y={330} size={108} text="Your idea," />
      <Big t={t} at={sameAt} y={450} size={108} text={<Accent>or a similar one?</Accent>} />
      <IdeaCard t={t} at={yourAt} x={cols[0]} y={720} w={290} h={260} hot />
      {[1, 2, 3, 4, 5].map((i) => <IdeaCard key={i} t={t} at={sameAt + (i - 1) * 0.13} x={pos(i)[0]} y={pos(i)[1]} w={290} h={260} />)}
      <Label t={t} at={yourAt + 0.2} x={cols[0]} y={662} w={290} text="you" color={TEAL} size={40} />
      <Label t={t} at={w("p00s02", "many")} x={80} y={1330} w={920} text="many others" size={46} />
    </Scene>
  );
};

/* ================= S2: short answer ================= */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p01s00", "p02s00");
  return (
    <Scene t={t} from={a} to={b}>
      <Big t={t} at={w("p01s00", "can")} y={440} size={118} text={<>Can AI give you a <Accent>truly unique idea?</Accent></>} out={ws("p01s00", "Short") - 0.25} />
      <Tag t={t} at={w("p01s00", "Short")} text="SHORT ANSWER" />
      <Big t={t} at={w("p01s00", "not")} y={470} size={230} text={<><Accent>Not by</Accent><br />itself.</>} />
      <Label t={t} at={w("p01s01", "reason")} x={80} y={1090} w={920} align="left" size={58} color={INK} text="The reason is more interesting" />
      <Box t={t} at={w("p01s01", "simple")} x={80} y={1250} w={360} h={130} r={65}>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FM, fontWeight: 700, fontSize: 52, color: DIM }}>a simple no</div>
      </Box>
      <Strike t={t} at={ws("p01s01", "no") + 0.05} x={110} y={1318} w={300} />
    </Scene>
  );
};

/* ================= S3: reason 1 (a friend who has read a lot) ================= */
const BOOKS = [
  { w: 380, c: TEAL_L }, { w: 330, c: CARD }, { w: 400, c: LINE }, { w: 350, c: TEAL_L },
  { w: 390, c: CARD }, { w: 340, c: LINE }, { w: 370, c: TEAL_L }, { w: 320, c: CARD },
];
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p02s00", "p03s00");
  const t1 = ws("p02s01", "It's") - 0.25;       // end of "friend" picture
  const t2 = ws("p02s02", "But") - 0.25;        // end of "remix" picture
  // remix
  const mix = eio(prog(t, w("p02s01", "new", 0), w("p02s01", "new", 0) + 0.9));
  const sx = [190, 540, 890];
  // histogram
  const heights = [1, 2, 4, 7, 10, 7, 4, 2, 1];
  const start = w("p02s02", "lean");
  const commonAt = w("p02s02", "common");
  return (
    <Scene t={t} from={a} to={b}>
      <Tag t={t} at={w("p02s00", "First")} text="REASON 1" />
      {/* friend who has read a lot */}
      <Big t={t} at={w("p02s00", "friend")} y={300} size={86} text={<>A friend who<br />has read a <Accent>huge</Accent><br />amount.</>} out={t1} />
      <PersonAt t={t} at={w("p02s00", "friend")} x={130} y={940} size={170} out={t1} />
      {BOOKS.map((bk, i) => {
        const at = w("p02s00", "huge") + i * ((ws("p02s00", "amount") - ws("p02s00", "huge") + 0.5) / BOOKS.length);
        return <Box key={i} t={t} at={at} x={430 + (i % 2) * 14} y={1450 - i * 62} w={bk.w} h={54} r={14} fill={bk.c} sw={3} out={t1} dy={30} />;
      })}
      {/* mixing familiar ideas */}
      <Big t={t} at={w("p02s01", "combining")} y={300} size={86} text={<>Great at<br />mixing <Accent>familiar</Accent><br />ideas.</>} out={t2} />
      <Svg o={t > w("p02s01", "combining") - 0.1 && t < t2 + 0.3 ? Math.min(appear(t, w("p02s01", "combining")), 1 - prog(t, t2, t2 + 0.2)) : 0}>
        {[0, 1, 2].map((i) => {
          const x = lerp(sx[i], 540, mix), y = 1050;
          const o = 1 - eo(prog(mix, 0.75, 1));
          return (
            <g key={i} opacity={o} stroke={INK} strokeWidth={7} fill={CARD} strokeLinejoin="round">
              {i === 0 && <circle cx={x} cy={y} r={85} />}
              {i === 1 && <rect x={x - 80} y={y - 80} width={160} height={160} rx={18} />}
              {i === 2 && <path d={`M ${x} ${y - 90} L ${x + 90} ${y + 75} L ${x - 90} ${y + 75} Z`} />}
            </g>
          );
        })}
      </Svg>
      {mix > 0.7 && t < t2 + 0.3 && <Bulb x={540 - 130} y={1050 - 130} size={260} color={TEAL} sw={5} fill={TEAL_L} o={eo(prog(mix, 0.7, 1)) * (1 - prog(t, t2, t2 + 0.2))} />}
      <Label t={t} at={w("p02s01", "really")} x={80} y={1330} w={920} text="and sometimes, truly new." color={TEAL} size={52} out={t2} />
      {/* leans toward common */}
      <Big t={t} at={start} y={300} size={86} text={<>But it leans<br />toward the <Accent>common</Accent>.</>} />
      <Svg o={t > start - 0.1 ? appear(t, start, 0.2) : 0}>
        {heights.map((h, c) =>
          Array.from({ length: h }).map((_, k) => {
            const at = start + 0.1 + (4 - Math.abs(c - 4)) * 0.06 + k * 0.03;
            const x = 540 + (c - 4) * 96, y = 1520 - k * 62;
            const mid = Math.abs(c - 4) <= 1;
            const p = eo(prog(t, at, at + 0.25));
            const col = mid && t > commonAt ? TEAL : DIM;
            return <circle key={`${c}-${k}`} cx={x} cy={y - (1 - p) * 30} r={26 * p} fill={col} opacity={mid ? 1 : 0.7} />;
          })
        )}
      </Svg>
      <Label t={t} at={commonAt} x={340} y={800} w={400} text="common ideas" color={TEAL} size={48} />
      <Label t={t} at={start + 0.5} x={80} y={1570} w={200} text="rare" size={38} />
    </Scene>
  );
};

/* ================= S4: reason 2 (similar answers for everyone) ================= */
const seed = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SPREAD: [number, number][] = Array.from({ length: 16 }, (_, i) => [seed(i + 1), seed(i + 31)]);
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = sc("p03s00", "p04s00");
  const o1 = ws("p03s01", "Researchers") - 0.25;
  const o2 = ws("p03s02", "And") - 0.25;
  const o3 = ws("p03s03", "If") - 0.25;
  // scatter plots
  const up = eio(prog(t, w("p03s02", "creative"), w("p03s02", "creative") + 0.9));
  const tight = eio(prog(t, w("p03s02", "alike"), w("p03s02", "alike") + 0.9));
  const panel = { y: 640, h: 680, wd: 440 };
  const pt = (i: number, right: boolean): [number, number] => {
    const base: [number, number] = [seed(i + 1) * (panel.wd - 80) + 40, seed(i + 31) * (panel.h - 200) + 120];
    if (!right) return base;
    const cx = panel.wd / 2, cy = panel.h / 2 - 20;
    const yy = base[1] - 110 * up;
    return [lerp(base[0], cx, 0.82 * tight) + 0, lerp(yy, cy - 110 * up, 0.82 * tight)];
  };
  const standAt = w("p03s03", "stand");
  return (
    <Scene t={t} from={a} to={b}>
      <Tag t={t} at={w("p03s00", "Second")} text="REASON 2" />
      {/* people get similar ideas */}
      <Big t={t} at={w("p03s00", "different")} y={300} size={86} text={<>Different people,<br /><Accent>similar</Accent> ideas.</>} out={o1} />
      {[0, 1, 2].map((i) => (
        <React.Fragment key={i}>
          <IdeaCard t={t} at={w("p03s00", "similar") + i * 0.15} x={85 + i * 310} y={760} w={290} h={250} out={o1} />
          <PersonAt t={t} at={w("p03s00", "similar") + 0.1 + i * 0.15} x={85 + i * 310 + 100} y={1060} out={o1} />
        </React.Fragment>
      ))}
      {/* AI models agree */}
      <Big t={t} at={w("p03s01", "different")} y={300} size={86} text={<>Different AI models,<br /><Accent>same</Accent> kind of answer.</>} out={o2} />
      {["A", "B", "C"].map((m, i) => (
        <React.Fragment key={m}>
          <Box t={t} at={w("p03s01", "models") + i * 0.2} x={80} y={760 + i * 190} w={260} h={140} r={30} out={o2}>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FM, fontWeight: 700, fontSize: 44, color: INK }}>AI {m}</div>
          </Box>
          <Box t={t} at={w("p03s01", "often") + i * 0.2} x={420} y={760 + i * 190} w={580} h={140} r={30} stroke={TEAL} sw={5} fill={TEAL_L} out={o2}>
            <Bars x={50} y={42} w={480} rows={[1, 0.7]} hgt={16} gap={20} color="#fff" />
          </Box>
        </React.Fragment>
      ))}
      <Label t={t} at={w("p03s01", "strikingly")} x={80} y={1360} w={920} text="almost the same answer" color={TEAL} size={52} out={o2} />
      {/* story study */}
      <Big t={t} at={w("p03s02", "writers")} y={300} size={80} text={<>With AI: <Accent>more creative</Accent>,<br />but more alike.</>} out={o3} />
      <Box t={t} at={w("p03s02", "writers")} x={80} y={panel.y} w={panel.wd} h={panel.h} out={o3}>
        {SPREAD.map((_, i) => { const [x, y] = pt(i, false); return <Dot key={i} x={x} y={y} r={17} color={INK} o={0.85} />; })}
        <Label t={t} at={w("p03s02", "writers")} x={0} y={panel.h - 80} w={panel.wd} text="without AI" size={38} />
      </Box>
      <Box t={t} at={w("p03s02", "used")} x={560} y={panel.y} w={panel.wd} h={panel.h} stroke={TEAL} sw={5} out={o3}>
        {SPREAD.map((_, i) => { const [x, y] = pt(i, true); return <Dot key={i} x={x} y={y} r={17} color={TEAL} o={0.95} />; })}
        <Label t={t} at={w("p03s02", "used")} x={0} y={panel.h - 80} w={panel.wd} text="with AI" size={38} color={TEAL} />
      </Box>
      <Label t={t} at={w("p03s02", "creative")} x={80} y={1360} w={440} align="center" text="higher up = more creative" size={34} out={o3} />
      <Label t={t} at={w("p03s02", "alike")} x={560} y={1360} w={440} align="center" text="closer together = more alike" size={34} color={TEAL} out={o3} />
      {/* hard to stand out */}
      <Big t={t} at={w("p03s03", "harder")} y={300} size={86} text={<>Hard to<br /><Accent>stand out.</Accent></>} />
      {Array.from({ length: 24 }).map((_, i) => {
        const c = i % 6, r = Math.floor(i / 6);
        const x = 540 + (c - 2.5) * 118, y = 900 + r * 118;
        const you = i === 8;
        const at = w("p03s03", "everybody") + i * 0.03;
        const p = eo(prog(t, at, at + 0.25));
        if (you) return null;
        return <Dot key={i} x={x} y={y} r={40 * p} color={DIM} o={0.8} />;
      })}
      {(() => {
        const x = 540 + (2 - 2.5) * 118, y = 900 + 1 * 118;
        const p = eo(prog(t, standAt, standAt + 0.3));
        return <>
          <Dot x={x} y={y} r={40} color={TEAL} o={eo(prog(t, w("p03s03", "everybody"), w("p03s03", "everybody") + 0.25))} />
          <div style={{ position: "absolute", left: x - 70, top: y - 135, width: 140, textAlign: "center", opacity: p, fontFamily: FM, fontWeight: 700, fontSize: 44, color: TEAL }}>you</div>
        </>;
      })()}
    </Scene>
  );
};
const PersonAt: React.FC<{ t: number; at: number; x: number; y: number; size?: number; out?: number }> = ({ t, at, x, y, size = 90, out }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + 0.3));
  const o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return <div style={{ opacity: p * o }}><Person x={x} y={y} size={size} /></div>;
};
