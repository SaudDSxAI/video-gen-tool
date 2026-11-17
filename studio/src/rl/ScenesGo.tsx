import React from "react";
import { BLUE, Card, Chip, DIM, GREEN, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, back, cardGeo, clamp, eo, lerp, prog } from "./Parts";
import { SC, w } from "./common";
import { BODY, HEAD } from "./fonts";
import { Badge, GOLD, Robot } from "./Draw";

const STONE = { x: 560, y: 420 };

export const SGo: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.go;
  const tFamous = w("p05s00", "famous"), tAlpha = w("p05s00", "AlphaGo"), tGo = w("p05s00", "Go"), tLearned = w("p05s00", "learned"), tExpert = w("p05s00", "expert"), tThen = w("p05s00", "then"), tItself = w("p05s00", "itself");
  const t2016 = w("p06s00", "2016"), tFaced = w("p06s00", "faced"), tSedol = w("p06s00", "Sedol"), tStrong = w("p06s00", "strongest"), tFour = w("p06s00", "four"), tOne = w("p06s00", "one", 1);
  const tGame = w("p07s00", "game"), tMove = w("p07s00", "Move"), tUnusual = w("p07s00", "unusual"), tExperts = w("p07s00", "experts"), tTurned = w("p07s00", "turned"), tBrill = w("p07s00", "brilliant");
  const tp5 = a, tp6 = SC.go[0] + 0, tP6 = w("p06s00", "In") ;
  const enter = eo(prog(t, a, a + 0.7));
  const swapSelf = eo(prog(t, tThen - 0.15, tThen + 0.35));
  const cardOff1 = prog(t, tP6 - 0.35, tP6 - 0.05);
  const cardOn2 = eo(prog(t, tGame - 0.3, tGame + 0.3));
  const ryC = lerp(-16, -5, enter) + Math.sin(t * 0.8) * 2, rxC = lerp(12, 6, enter) + Math.cos(t * 0.6) * 1.2;
  const g = cardGeo(540, 1050, 900);
  const sb = prog(t, tP6 - 0.1, tP6 + 0.5) * (1 - prog(t, tGame - 0.45, tGame - 0.1));
  const wins = [0, 1, 2, 4].map((i, k) => prog(t, tFour + k * 0.14, tFour + k * 0.14 + 0.25));
  const loss = prog(t, tOne - 0.05, tOne + 0.3);
  const score = prog(t, tOne + 0.2, tOne + 0.6);
  const ring = prog(t, tMove - 0.1, tMove + 0.3);
  const ringGold = prog(t, tBrill - 0.1, tBrill + 0.3);
  const pu = 0.5 + 0.5 * Math.sin(t * 6);
  const qm = prog(t, tExperts - 0.1, tExperts + 0.3) * (1 - prog(t, tTurned - 0.1, tTurned + 0.2));
  return (
    <Scene t={t} a={a} b={b}>
      {/* go board card */}
      <Card src="go_board" x={540} y={1050} w={900} rx={rxC} ry={ryC} s={lerp(0.82, 1, enter)} o={enter * (1 - cardOff1) * (1 - swapSelf) + 0} z={1} r={50}>
        <Ov>
          <TagI t={t} at={tGo} x={780} y={190} tx={640} ty={420} text="THE GAME OF GO" k={g.k} color={INK} />
        </Ov>
      </Card>
      <Card src="robot_vs_self" x={540} y={1050} w={900} rx={rxC} ry={-ryC} s={1} o={swapSelf * (1 - cardOff1)} z={2} r={50} />
      {/* scoreboard */}
      {sb > 0 && (
        <Page>
          <g opacity={sb}>
            <rect x={110} y={540} width={380} height={420} rx={44} fill="#fff" stroke={BLUE} strokeWidth={8} />
            <rect x={590} y={540} width={380} height={420} rx={44} fill="#fff" stroke={INK} strokeWidth={8} />
            <Robot x={300} y={730} s={1.25} mood={wins[3] > 0.5 ? "happy" : "normal"} />
            <circle cx={780} cy={700} r={54} fill={INK} /><circle cx={780} cy={690} r={24} fill="#fff" /><path d="M 735 745 Q 780 700 825 745" fill="#fff" />
            <text x={300} y={925} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={44} fill={BLUE}>ALPHAGO</text>
            <text x={780} y={925} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={40} fill={INK}>LEE SEDOL</text>
            <text x={540} y={770} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={56} fill={ORANGE}>VS</text>
          </g>
          <Badge x={540} y={470} text="2016" color={INK} p={prog(t, t2016, t2016 + 0.35)} size={60} />
          {[0, 1, 2, 3, 4].map((i) => {
            const p = i === 3 ? loss : wins[i < 3 ? i : 3];
            const x = 150 + i * 195, y = 1190;
            const won = i !== 3;
            if (p <= 0 || sb <= 0) return null;
            return (
              <g key={i} opacity={sb} transform={`translate(${x} ${y}) scale(${back(clamp(p))})`}>
                <circle r={74} fill={won ? BLUE : INK} stroke="#fff" strokeWidth={6} />
                <text y={30} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={80} fill="#fff">{won ? "✓" : "×"}</text>
              </g>
            );
          })}
          {sb > 0 && score > 0 && (
            <g opacity={sb} transform={`translate(540 1470) scale(${0.7 + 0.3 * back(clamp(score))})`}>
              <text textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={190} fill={BLUE}>4 <tspan fill={INK}>–</tspan> <tspan fill={INK}>1</tspan></text>
            </g>
          )}
        </Page>
      )}
      {/* move 37 */}
      <Card src="go_board" x={540} y={1050} w={900} rx={rxC} ry={ryC} s={1} o={cardOn2} z={3} r={50}>
        <Ov>
          {ring > 0 && (
            <g opacity={ring}>
              <circle cx={STONE.x} cy={STONE.y} r={70 + 18 * pu} fill="none" stroke={ringGold > 0.5 ? GOLD : RED} strokeWidth={16} />
              <circle cx={STONE.x} cy={STONE.y} r={36} fill={ringGold > 0.5 ? GOLD : ORANGE} opacity={0.55} />
              <TagI t={t} at={tMove} x={STONE.x - 170} y={STONE.y - 230} tx={STONE.x - 25} ty={STONE.y - 30} text="MOVE 37" k={g.k} color={RED} />
            </g>
          )}
          {qm > 0 && [0, 1, 2].map((i) => (
            <text key={i} x={230 + i * 280} y={780 - 14 * Math.sin(t * 6 + i)} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={150} fill={ORANGE} stroke="#fff" strokeWidth={14} paintOrder="stroke" opacity={qm}>?</text>
          ))}
          {ringGold > 0 && [0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + t, r = 130 + 40 * ringGold;
            return <path key={i} transform={`translate(${STONE.x + Math.cos(ang) * r} ${STONE.y + Math.sin(ang) * r}) scale(${0.9 * ringGold})`} d="M 0 -26 L 8 -8 L 28 -8 L 12 4 L 18 24 L 0 12 L -18 24 L -12 4 L -28 -8 L -8 -8 Z" fill={GOLD} stroke={INK} strokeWidth={4} />;
          })}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "A FAMOUS EXAMPLE", from: tFamous, to: tAlpha - 0.1, top: 140, size: 76 },
        { text: "ALPHAGO", from: tAlpha, to: tLearned - 0.1, top: 140, size: 110, color: BLUE },
        { text: "FIRST: EXPERT HUMAN GAMES", from: tLearned, to: tThen - 0.1, top: 140, size: 62 },
        { text: "THEN: PLAYS ITSELF", from: tThen, to: tP6 - 0.1, top: 140, size: 76, color: ORANGE },
        { text: "BEATS A WORLD-CLASS PLAYER", from: tFaced, to: tFour - 0.1, top: 140, size: 56, color: INK },
        { text: "WON FOUR GAMES TO ONE", from: tFour - 0.05, to: tGame - 0.1, top: 140, size: 62, color: BLUE },
        { text: "GAME 2: MOVE 37", from: tGame, to: tUnusual - 0.1, top: 140, size: 78, color: RED },
        { text: "SO UNUSUAL, EXPERTS WERE PUZZLED", from: tUnusual, to: tTurned - 0.1, top: 140, size: 54, color: ORANGE },
        { text: "BRILLIANT", from: tTurned, top: 140, size: 100, color: GREEN },
      ]} />
      <Chip t={t} at={tAlpha + 0.3} x={540} y={1680} text="A GO-PLAYING AI" color={BLUE} fill size={44} to={tLearned - 0.1} />
      <Chip t={t} at={tExpert - 0.1} x={540} y={1680} text="1  LEARNS FROM HUMAN GAMES" color={INK} fill size={40} to={tThen - 0.1} />
      <Chip t={t} at={tThen + 0.2} x={540} y={1680} text="2  LEARNS FROM ITSELF" color={ORANGE} fill size={44} to={tP6 - 0.2} />
      <Chip t={t} at={tStrong} x={540} y={1680} text="ONE OF THE BEST GO PLAYERS" color={DIM} size={40} to={tFour - 0.2} />
      {void tp5}{void tp6}
    </Scene>
  );
};
