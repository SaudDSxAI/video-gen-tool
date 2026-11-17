import React from "react";
import { BLUE, Chip, DIM, GREEN, HeadSeq, Head, INK, ORANGE, Page, RED, Scene, back, clamp, eo, lerp, prog, Arrow } from "./Parts";
import { END, L0, SC, VOICE_END, w } from "./common";
import { BODY, HEAD } from "./fonts";
import { Badge, Coin, GOLD, Robot } from "./Draw";

/* ---------------- title ---------------- */
export const STitle: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.title;
  const tR = w("p00s00", "Reinforcement"), tL = w("p00s00", "learning"), tLearns = w("p00s00", "learns"), tTrial = w("p00s00", "trial"), tErr = w("p00s00", "error");
  const enter = eo(prog(t, 0, 0.6));
  // robot makes 3 tries toward the coin
  const tries = [
    { a: tLearns - 0.2, b: tLearns + 0.7, to: 0.35 },
    { a: tLearns + 0.8, b: tTrial + 0.2, to: 0.6 },
    { a: tTrial + 0.9, b: tErr + 0.25, to: 1 },
  ];
  let u = 0;
  tries.forEach((tr, i) => {
    const p = eo(prog(t, tr.a, tr.b));
    const prev = i ? tries[i - 1].to : 0;
    const startU = i ? Math.max(0, prev - 0.25) : 0;
    if (t >= tr.a) u = lerp(startU, tr.to, p);
  });
  const x = lerp(250, 730, u), y = 1110 - 90 * Math.sin(u * Math.PI * 3) * (u < 1 ? 0.5 : 0) - (u >= 0.99 ? 24 * Math.abs(Math.sin((t - tErr) * 9)) : 0);
  const got = prog(t, tErr + 0.1, tErr + 0.4);
  return (
    <Scene t={t} a={a} b={b}>
      <Head t={t} top={150} size={92} words={[{ w: "REINFORCEMENT", at: tR, color: INK }]} />
      <Head t={t} top={268} size={118} words={[{ w: "LEARNING", at: tL, color: BLUE }]} />
      <Page>
        <g opacity={enter}>
          <path d="M 250 1290 Q 540 1190 800 1290" stroke={INK} strokeWidth={8} fill="none" strokeDasharray="3 20" strokeLinecap="round" opacity={0.4} />
          <Coin x={830} y={1180} r={74} pulse={got * (0.5 + 0.5 * Math.sin(t * 8))} o={1 - got * 0.0} />
          <Robot x={x} y={y + 40} s={2.2} mood={got > 0.5 ? "happy" : t > tLearns ? "think" : "normal"} />
        </g>
      </Page>
      <Chip t={t} at={tTrial} x={540} y={780} text="TRIAL AND ERROR" color={ORANGE} fill size={56} />
      {void tLearns}{void DIM}{void GREEN}{void RED}{void ORANGE}{void clamp}{void back}{void END}{void L0}{void Arrow}{void HEAD}{void BODY}{void VOICE_END}{void Badge}{void GOLD}{void HeadSeq}
    </Scene>
  );
};

/* ---------------- key idea: goal + reward, not steps ---------------- */
export const SKey: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.key;
  const tKey = w("p09s00", "key"), tInstead = w("p09s00", "instead"), tEvery = w("p09s00", "every"), tGoal = w("p09s00", "goal"), tLet = w("p09s00", "let"), tResults = w("p09s00", "results");
  const steps = ["1  TURN LEFT", "2  GO FORWARD", "3  TURN RIGHT", "4  GO FORWARD"];
  const sOn = prog(t, tInstead - 0.1, tInstead + 0.4) * (1 - prog(t, tGoal - 0.25, tGoal + 0.05));
  const cross = prog(t, tEvery, tEvery + 0.4);
  const loopOn = eo(prog(t, tGoal + 0.1, tGoal + 0.6));
  const pu = 0.5 + 0.5 * Math.sin(t * 6);
  const flow = (i: number, n: number) => ((t * 0.5 + i / n) % 1);
  const flowOn = prog(t, tLet - 0.1, tLet + 0.3);
  return (
    <Scene t={t} a={a} b={b}>
      <Page>
        {sOn > 0 && (
          <g opacity={sOn}>
            {steps.map((s, i) => (
              <g key={i} transform={`translate(540 ${650 + i * 150})`}>
                <rect x={-330} y={-52} width={660} height={104} rx={36} fill="#fff" stroke={INK} strokeWidth={6} />
                <text textAnchor="middle" y={16} fontFamily={HEAD} fontWeight={800} fontSize={48} fill={INK}>{s}</text>
              </g>
            ))}
            {cross > 0 && (
              <g opacity={cross}>
                <line x1={200} y1={560} x2={880 * cross + 200 * (1 - cross)} y2={560 + 600 * cross} stroke={RED} strokeWidth={26} strokeLinecap="round" />
                <line x1={880} y1={560} x2={880 - 680 * cross} y2={560 + 600 * cross} stroke={RED} strokeWidth={26} strokeLinecap="round" />
              </g>
            )}
          </g>
        )}
        {loopOn > 0 && (
          <g opacity={loopOn}>
            {/* goal */}
            <g transform={`translate(540 640) scale(${0.8 + 0.2 * back(prog(t, tGoal, tGoal + 0.4))})`}>
              <Coin x={0} y={0} r={74} pulse={pu * 0.6} />
              <text y={140} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={54} fill={ORANGE}>THE GOAL</text>
            </g>
            {/* agent / environment loop */}
            <rect x={90} y={940} width={330} height={400} rx={50} fill="#fff" stroke={BLUE} strokeWidth={8} />
            <Robot x={255} y={1110} s={1.5} mood={flowOn > 0.5 ? "happy" : "normal"} />
            <text x={255} y={1300} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={40} fill={BLUE}>AGENT</text>
            <rect x={660} y={940} width={330} height={400} rx={50} fill="#fff" stroke={INK} strokeWidth={8} />
            <g transform="translate(825 1100)">
              {[[-70, -70], [0, -70], [70, -70], [-70, 0], [70, 0], [-70, 70], [0, 70], [70, 70]].map(([qx, qy], i) => <rect key={i} x={qx - 28} y={qy - 28} width={56} height={56} rx={12} fill={INK} opacity={0.82} />)}
              <circle r={20} fill={GOLD} stroke={INK} strokeWidth={4} />
            </g>
            <text x={825} y={1300} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={36} fill={INK}>ENVIRONMENT</text>
            <Arrow x1={430} y1={1060} x2={650} y2={1060} p={1} color={ORANGE} w={12} />
            <text x={540} y={1020} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={34} fill={ORANGE}>ACTION</text>
            <Arrow x1={650} y1={1230} x2={430} y2={1230} p={1} color={GREEN} w={12} />
            <text x={540} y={1300} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={34} fill={GREEN}>REWARD</text>
            {flowOn > 0 && Array.from({ length: 3 }, (_, i) => {
              const u = flow(i, 3);
              return (
                <g key={i} opacity={flowOn}>
                  <circle cx={lerp(450, 640, u)} cy={1060} r={14} fill={ORANGE} stroke="#fff" strokeWidth={4} opacity={Math.sin(u * Math.PI)} />
                  <circle cx={lerp(640, 450, u)} cy={1230} r={14} fill={GREEN} stroke="#fff" strokeWidth={4} opacity={Math.sin(u * Math.PI)} />
                </g>
              );
            })}
          </g>
        )}
      </Page>
      <HeadSeq t={t} items={[
        { text: "THE KEY IDEA", from: tKey - 0.2, to: tInstead - 0.1, top: 140, size: 96 },
        { text: "NOT STEP-BY-STEP ORDERS", from: tInstead, to: tGoal - 0.1, top: 140, size: 66, color: RED },
        { text: "GIVE A GOAL", from: tGoal, to: tLet - 0.1, top: 140, size: 96, color: ORANGE },
        { text: "LET IT LEARN FROM RESULTS", from: tLet, top: 140, size: 62, color: GREEN },
      ]} />
      <Chip t={t} at={tResults} x={540} y={1560} text="ACTION → RESULT → LEARN" color={BLUE} fill size={46} />
    </Scene>
  );
};

/* ---------------- ending ---------------- */
export const SEnd: React.FC<{ t: number }> = ({ t }) => {
  const [a] = SC.end;
  const tThats = a + 0.15, tFollow = w("p11s00", "Follow"), tMore = w("p11s00", "more"), tSimply = w("p11s00", "simply");
  const tEnd = VOICE_END + 0.25;
  const fade = eo(prog(t, tEnd, tEnd + 0.5));
  const jump = 26 * Math.abs(Math.sin((t - a) * 5)) * (1 - prog(t, tFollow, tFollow + 0.5) * 0.6);
  return (
    <Scene t={t} a={a} b={END}>
      <div style={{ opacity: 1 - fade, transform: `scale(${1 - 0.1 * fade})`, transformOrigin: "50% 45%" }}>
        <Page>
          <Coin x={760} y={1160} r={70} pulse={0.5 + 0.5 * Math.sin(t * 7)} />
          <Robot x={420} y={1180 - jump} s={2.3} mood="happy" />
        </Page>
        <HeadSeq t={t} items={[{ text: "THAT'S REINFORCEMENT LEARNING", from: tThats, to: tEnd - 0.1, top: 150, size: 80 }]} />
        <Chip t={t} at={tFollow} x={540} y={1600} text="FOLLOW FOR MORE" color={BLUE} fill size={56} />
        <Chip t={t} at={tMore + 0.3} x={540} y={1730} text="AI EXPLAINED SIMPLY" color={ORANGE} fill size={50} />
      </div>
      {t >= tEnd - 0.1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 740, textAlign: "center", opacity: fade, transform: `scale(${0.85 + 0.15 * back(prog(t, tEnd, tEnd + 0.4))})` }}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 112, color: INK, lineHeight: 1.05 }}>FOLLOW<br />FOR MORE</div>
          <div style={{ marginTop: 50, display: "inline-block", fontFamily: HEAD, fontWeight: 800, fontSize: 76, color: "#fff", background: BLUE, borderRadius: 36, padding: "12px 56px", boxShadow: "0 18px 40px rgba(107,77,255,0.35)" }}>Saud Ahmad</div>
        </div>
      )}
      {void tSimply}{void DIM}{void GREEN}{void RED}{void lerp}{void clamp}{void Badge}{void GOLD}
    </Scene>
  );
};
