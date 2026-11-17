import React from "react";
import { BLUE, Card, Chip, DIM, GREEN, HeadSeq, INK, ORANGE, Page, RED, Scene, back, clamp, eo, lerp, prog } from "./Parts";
import { SC, w } from "./common";
import { BODY, HEAD } from "./fonts";
import { Badge, GOLD, Robot } from "./Draw";

const Doc: React.FC<{ x: number; y: number; rot?: number; o?: number; s?: number; hl?: boolean }> = ({ x, y, rot = 0, o = 1, s = 1, hl = false }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    <rect x={-70} y={-85} width={140} height={170} rx={18} fill="#fff" stroke={hl ? GREEN : INK} strokeWidth={6} style={{ filter: "drop-shadow(0 8px 14px rgba(26,34,80,0.18))" }} />
    {[-50, -26, -2, 22, 46].map((yy, i) => <rect key={i} x={-48} y={yy} width={i === 4 ? 50 : 96} height={10} rx={5} fill={i === 0 ? BLUE : DIM} opacity={0.45} />)}
  </g>
);

export const SChat: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.chat;
  const tAlso = w("p08s00", "also"), tChatbots = w("p08s00", "chatbots"), tFirst = w("p08s00", "First"), tLang = w("p08s00", "language"), tText = w("p08s00", "text");
  const tThen = w("p08s00", "Then"), tHumans = w("p08s00", "humans"), tRank = w("p08s00", "rank"), tSep = w("p08s00", "separate"), tPrefer = w("p08s00", "prefer"), tGives = w("p08s00", "gives"), tScore = w("p08s00", "score");
  const tThis = w("p08s00", "This"), tRLHF = w("p08s00", "RLHF"), tR = w("p08s00", "Reinforcement", 1), tL = w("p08s00", "Learning"), tH = w("p08s00", "Human"), tF = w("p08s00", "Feedback");
  const enter = eo(prog(t, a, a + 0.7));
  const ry = lerp(-14, -4, enter) + Math.sin(t * 0.8) * 2, rx = lerp(12, 6, enter) + Math.cos(t * 0.6) * 1.2;
  const A = enter * (1 - prog(t, tFirst - 0.3, tFirst - 0.05));
  const B = prog(t, tFirst - 0.2, tFirst + 0.3) * (1 - prog(t, tThen - 0.3, tThen - 0.05));
  const C = eo(prog(t, tThen - 0.2, tThen + 0.35)) * (1 - prog(t, tSep - 0.35, tSep - 0.05));
  const D = prog(t, tSep - 0.2, tSep + 0.3) * (1 - prog(t, tThis - 0.4, tThis - 0.1));
  const E = prog(t, tThis - 0.2, tThis + 0.3);
  // B: text flowing into robot
  const flow = (i: number) => ((t * 0.55 + i / 7) % 1);
  // D: score bars
  const sc = [0.92, 0.55, 0.22];
  const barP = eo(prog(t, tGives, tScore + 0.5));
  const best = prog(t, tScore + 0.4, tScore + 0.8);
  const pu = 0.5 + 0.5 * Math.sin(t * 6);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="chatbot_reward" x={540} y={1060} w={860} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={A} z={1} r={50} />
      <Card src="ranking_answers" x={540} y={1060} w={860} rx={rx} ry={-ry} s={1} o={C} z={1} r={50} />
      <Page>
        {B > 0.01 && (
          <g opacity={B}>
            <rect x={80} y={620} width={920} height={780} rx={50} fill="#fff" stroke={BLUE} strokeWidth={6} opacity={0.65} />
            {Array.from({ length: 7 }, (_, i) => {
              const u = flow(i);
              const x = lerp(170, 620, u), y = 760 + (i % 4) * 150 - 40;
              return <Doc key={i} x={x} y={y} rot={(i - 3) * 4} s={0.62} o={Math.sin(u * Math.PI)} />;
            })}
            <Robot x={800} y={1010} s={1.9} mood="think" />
            <text x={790} y={1250} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={34} fill={BLUE}>LANGUAGE MODEL</text>
            <text x={360} y={1340} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={30} fill={DIM}>HUGE AMOUNTS OF TEXT</text>
          </g>
        )}
        {D > 0.01 && (
          <g opacity={D}>
            {[0, 1, 2].map((i) => {
              const y = 700 + i * 310;
              return (
                <g key={i}>
                  <g transform={`translate(190 ${y})`}>
                    <rect x={-110} y={-95} width={220} height={190} rx={26} fill="#fff" stroke={INK} strokeWidth={6} />
                    {[-50, -22, 6, 34].map((yy, k) => <rect key={k} x={-80} y={yy} width={k === 3 ? 70 : 160} height={12} rx={6} fill={DIM} opacity={0.4} />)}
                    <text x={-86} y={-60} fontFamily={HEAD} fontWeight={800} fontSize={34} fill={BLUE}>{["A", "B", "C"][i]}</text>
                  </g>
                  <line x1={310} y1={y} x2={420} y2={y} stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={0.5} />
                  <g opacity={clamp(barP * 2)}>
                    <rect x={620} y={y - 34} width={330} height={68} rx={34} fill="#fff" stroke={INK} strokeWidth={5} />
                    <rect x={628} y={y - 26} width={Math.max(0, 314 * sc[i] * barP)} height={52} rx={26} fill={i === 0 ? GREEN : i === 1 ? ORANGE : RED} />
                    {i === 0 && best > 0 && <path transform={`translate(985 ${y}) scale(${back(best)})`} d="M 0 -30 L 9 -9 L 32 -9 L 14 5 L 21 28 L 0 14 L -21 28 L -14 5 L -32 -9 L -9 -9 Z" fill={GOLD} stroke={INK} strokeWidth={5} />}
                  </g>
                </g>
              );
            })}
            <g transform="translate(520 1010)">
              <rect x={-100} y={-170} width={200} height={340} rx={40} fill={ORANGE} stroke="#fff" strokeWidth={8} style={{ filter: "drop-shadow(0 12px 22px rgba(26,34,80,0.25))" }} />
              <text y={-30} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={34} fill="#fff">REWARD</text>
              <text y={12} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={34} fill="#fff">MODEL</text>
              <circle cy={90} r={30} fill="#fff" /><path d="M -14 100 Q 0 70 14 100" fill="none" stroke={ORANGE} strokeWidth={8} strokeLinecap="round" />
            </g>
          </g>
        )}
      </Page>
      {E > 0.01 && (
        <Page>
          <g opacity={E}>
            <g transform={`translate(540 760) scale(${0.7 + 0.3 * back(prog(t, tRLHF - 0.05, tRLHF + 0.4))})`}>
              <rect x={-330} y={-130} width={660} height={260} rx={70} fill={BLUE} stroke="#fff" strokeWidth={10} style={{ filter: "drop-shadow(0 20px 40px rgba(107,77,255,0.45))" }} />
              <text y={62} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={190} fill="#fff" letterSpacing={6}>RLHF</text>
            </g>
            {[
              { l: "R", rest: "einforcement", at: tR },
              { l: "L", rest: "earning", at: tL },
              { l: "H", rest: "uman", at: tH },
              { l: "F", rest: "eedback", at: tF },
            ].map((it, i) => {
              const p = back(prog(t, it.at - 0.05, it.at + 0.3));
              return (
                <g key={i} transform={`translate(540 ${1040 + i * 112})`} opacity={clamp(p * 2)}>
                  <text textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={74} fill={INK} transform={`scale(${0.85 + 0.15 * p})`}>
                    <tspan fill={BLUE} fontSize={92}>{it.l}</tspan>{it.rest}
                  </text>
                </g>
              );
            })}
          </g>
        </Page>
      )}
      <HeadSeq t={t} items={[
        { text: "IT ALSO TRAINS CHATBOTS", from: tAlso - 0.3, to: tFirst - 0.1, top: 140, size: 76, color: BLUE },
        { text: "STEP 1: READ HUGE TEXT", from: tFirst, to: tThen - 0.1, top: 140, size: 70 },
        { text: "STEP 2: HUMANS RANK ANSWERS", from: tThen, to: tSep - 0.1, top: 140, size: 60, color: ORANGE },
        { text: "STEP 3: A REWARD MODEL GIVES SCORES", from: tSep, to: tThis - 0.1, top: 130, size: 56, color: GREEN },
        { text: "THE CHATBOT CHASES THE REWARD", from: tThis, top: 140, size: 54, color: INK },
      ]} />
      <Chip t={t} at={tPrefer} x={540} y={1690} text="LEARNS WHAT PEOPLE PREFER" color={ORANGE} fill size={40} to={tScore} />
      <Chip t={t} at={tScore} x={540} y={1690} text="REWARD SCORE" color={GREEN} fill size={46} to={tThis - 0.1} />
      {void tChatbots}{void tLang}{void tText}{void tHumans}{void tRank}{void pu}{void RED}
    </Scene>
  );
};
