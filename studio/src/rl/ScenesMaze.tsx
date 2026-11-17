import React from "react";
import { BLUE, Card, Chip, DIM, GREEN, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, back, cardGeo, clamp, eo, lerp, prog } from "./Parts";
import { SC, w } from "./common";
import { BODY, HEAD } from "./fonts";
import { Badge, Coin, GOLD, Maze, MX, MY, CS, Robot, cxy, pathD, pathPoint } from "./Draw";
import { MZ } from "./mazeData";

const SOL = MZ.sol;
const START = cxy(0, 0), GOAL = cxy(MZ.C - 1, MZ.R - 1);
const trailLen = (c: readonly (readonly number[])[]) => c.length - 1;

/* serpentine "far away" road for the credit-assignment part */
const ROAD: [number, number][] = (() => {
  const pts: [number, number][] = [];
  const rows = [{ y: 760, from: 190, to: 890, n: 7 }, { y: 1010, from: 890, to: 190, n: 6 }, { y: 1260, from: 190, to: 890, n: 7 }];
  rows.forEach((r) => { for (let i = 0; i < r.n; i++) pts.push([lerp(r.from, r.to, i / (r.n - 1)), r.y]); });
  return pts;
})();
const GOOD = [2, 6, 11, 17];

export const SMaze: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.maze;
  // ---- p01
  const tImagine = w("p01s00", "Imagine"), tRobot = w("p01s00", "robot"), tMaze = w("p01s00", "maze"), tCoinW = w("p01s00", "coin");
  const tDoesnt = w("p01s00", "doesn’t"), tTries = w("p01s00", "tries"), tFinds = w("p01s00", "finds"), tCoin2 = w("p01s00", "coin", 1), tReward = w("p01s00", "reward");
  const tHits = w("p01s00", "hits"), tWall = w("p01s00", "wall"), tPenalty = w("p01s00", "penalty");
  // ---- p02
  const tFour = w("p02s00", "four"), tAgent = w("p02s00", "agent"), tEnv = w("p02s00", "environment"), tAction = w("p02s00", "action"), tTurning = w("p02s00", "turning");
  const tRew2 = w("p02s00", "reward"), tPlus = w("p02s00", "plus"), tMinus = w("p02s00", "minus"), tWallW = w("p02s00", "wall");
  // ---- p03
  const tFirst = w("p03s00", "At"), tNoStrat = w("p03s00", "strategy"), tTriesW = w("p03s00", "tries"), tMany = w("p03s00", "many"), tBest = w("p03s00", "best"), tPath = w("p03s00", "path");
  // ---- p04
  const tBut = w("p04s00", "But"), tFar = w("p04s00", "far"), tTwenty = w("p04s00", "twenty"), tFinding = w("p04s00", "finding"), tWhich = w("p04s00", "Which"), tHelped = w("p04s00", "helped");
  const tFigure = w("p04s00", "figure"), tExp = w("p04s00", "experience"), tOver = w("p04s00", "over"), tThousands = w("p04s00", "thousands");
  const tMaze1 = SC.maze[0];
  const tRoadIn = tBut - 0.1, tEnd = SC.maze[1];

  // picture intro
  const picOn = 1 - prog(t, tDoesnt - 0.3, tDoesnt + 0.2);
  const enter = eo(prog(t, tMaze1, tMaze1 + 0.7));
  const g = cardGeo(540, 1050, 940);
  const ryC = lerp(-18, -5, enter) + Math.sin(t * 0.8) * 2, rxC = lerp(14, 7, enter) + Math.cos(t * 0.6) * 1.2;

  // drawn maze visible from tDoesnt until tRoadIn
  const mazeOn = prog(t, tDoesnt - 0.2, tDoesnt + 0.4) * (1 - prog(t, tRoadIn, tRoadIn + 0.4));

  // robot position / state
  let rp: [number, number] = START, rrot = 0, mood: "normal" | "happy" | "sad" | "think" = "normal", robotO = 1;
  const tA0 = tTries, tA1 = tCoin2 + 0.1;       // trial A: solution path
  const tB0 = tHits - 0.35, tBhit = tWall;       // trial B: bump
  let hotP = 0, flashG = 0, flashR = 0, coinO = 1, pathLayer: React.ReactNode = null;
  if (t < tA0) { mood = t > tDoesnt + 0.3 ? "think" : "normal"; }
  else if (t < tA1) {
    const u = eo(prog(t, tA0, tA1)) * 0.0 + prog(t, tA0, tA1);
    const pp = pathPoint(SOL, u); rp = [pp[0], pp[1]];
    pathLayer = <path d={pathD(SOL, u)} fill="none" stroke={BLUE} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 22" opacity={0.7} />;
  } else if (t < tB0) {
    rp = GOAL; mood = "happy"; coinO = 0; flashG = 1 - prog(t, tReward, tReward + 1.0);
    robotO = 1 - prog(t, tB0 - 0.35, tB0);
  } else if (t < tBhit + 0.5) {
    const bp = MZ.bump.path;
    const u = prog(t, tB0, tBhit - 0.15);
    const pp = pathPoint(bp, u);
    rp = [pp[0], pp[1]];
    if (t > tBhit - 0.15) {
      const k = prog(t, tBhit - 0.15, tBhit + 0.05) - prog(t, tBhit + 0.05, tBhit + 0.35);
      const end = cxy(bp[bp.length - 1][0], bp[bp.length - 1][1]);
      rp = [end[0], end[1] - 62 * k];
      hotP = prog(t, tBhit - 0.05, tBhit + 0.1) * (1 - prog(t, tBhit + 0.8, tBhit + 1.6)) + 0.35 * prog(t, tBhit + 0.1, tBhit + 0.2) * 0;
      mood = "sad";
    }
    robotO = prog(t, tB0, tB0 + 0.15);
  } else {
    const bp = MZ.bump.path; const end = cxy(bp[bp.length - 1][0], bp[bp.length - 1][1]);
    rp = end; mood = "sad";
    const back0 = tFour - 0.5;
    hotP = (1 - prog(t, tBhit + 0.8, tBhit + 1.6));
    if (t > back0) { rp = START; mood = "normal"; robotO = prog(t, back0 + 0.15, back0 + 0.45); }
    if (t > back0 - 0.0 && t < back0 + 0.15) robotO = 1 - prog(t, back0 - 0.15, back0);
  }
  // p02 behaviours (after tFour)
  let showAgentRing = 0, envGlow = 0, actionArrow = 0, turnLeft = 0;
  if (t > tFour) {
    showAgentRing = prog(t, tAgent - 0.1, tAgent + 0.3) * (1 - prog(t, tEnv, tEnv + 0.3));
    envGlow = (0.5 + 0.5 * Math.sin((t - tEnv) * 5)) * prog(t, tEnv - 0.1, tEnv + 0.3) * (1 - prog(t, tAction - 0.1, tAction + 0.3));
    // action demo: robot moves along first 4 cells, then "turn left" glyph
    const a0 = tAction + 0.2, a1 = tTurning - 0.1;
    if (t >= a0 && t <= tRew2 - 0.4) {
      const pp = pathPoint(SOL.slice(0, 4), eo(prog(t, a0, a1)));
      rp = [pp[0], pp[1]];
      actionArrow = prog(t, a0, a0 + 0.3) * (1 - prog(t, tTurning + 1.2, tTurning + 1.6));
      turnLeft = prog(t, tTurning - 0.1, tTurning + 0.3) * (1 - prog(t, tTurning + 1.3, tTurning + 1.7));
    } else if (t > tRew2 - 0.4) {
      const e = cxy(SOL[3][0], SOL[3][1]);
      rp = [e[0], e[1]];
    }
  }
  // robot placement in p03 learning phase
  const trails = MZ.trails;
  const slots = [
    { a: tFirst + 0.4, b: tTriesW - 0.1 + 1.6 },
    { a: tTriesW + 1.7, b: tTriesW + 4.0 },
    { a: tTriesW + 4.1, b: tMany + 0.5 },
    { a: tMany + 0.6, b: tMany + 1.6 },
  ];
  const slotsB = [{ a: slots[0].a, b: tTriesW + 1.5 }, { a: tTriesW + 1.6, b: tTriesW + 3.6 }, { a: tTriesW + 3.7, b: tMany - 0.2 }, { a: tMany - 0.1, b: tMany + 1.1 }];
  const tBestRun0 = tBest - 0.4, tBestRun1 = tBestRun0 + 2.4;
  const learnOn = prog(t, tFirst - 0.1, tFirst + 0.3) * (1 - prog(t, tRoadIn, tRoadIn + 0.4));
  const learning = t >= tFirst - 0.1 && t < tRoadIn + 0.3;
  let attemptNo = 0;
  let learnPath: React.ReactNode[] = [];
  if (learning) {
    rp = START; mood = "normal"; robotO = 1; coinO = 1; flashG = 0; hotP = 0; pathLayer = null;
    slotsB.forEach((s, i) => {
      const u = prog(t, s.a, s.b);
      if (u > 0) {
        const fade = i === 3 ? 1 : 1;
        learnPath.push(<path key={i} d={pathD(trails[i], u)} fill="none" stroke={i === 0 ? RED : i === 1 ? ORANGE : BLUE} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" opacity={(0.26 + 0.1 * i) * fade} />);
        if (t >= s.a && t <= s.b) { const pp = pathPoint(trails[i], u); rp = [pp[0], pp[1]]; mood = "think"; attemptNo = i + 1; }
      }
      if (t > s.b) { const e = cxy(trails[i][trails[i].length - 1][0], trails[i][trails[i].length - 1][1]); rp = e; }
    });
    if (t > tBestRun0) {
      const u = prog(t, tBestRun0, tBestRun1);
      const pp = pathPoint(SOL, eo(u));
      rp = [pp[0], pp[1]];
      mood = u >= 1 ? "happy" : "normal";
      learnPath.push(<path key="best" d={pathD(SOL, eo(u))} fill="none" stroke={GREEN} strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" opacity={0.95} />);
      if (u >= 1) coinO = 0;
    }
  }
  const count = t >= tFirst + 0.4 ? Math.floor(Math.exp(clamp((t - (tFirst + 0.4)) / (tBest - tFirst - 0.4)) * Math.log(1000))) : 0;
  // bars (steps to coin)
  const steps = [trailLen(trails[0]), trailLen(trails[1]), trailLen(trails[2]), trailLen(trails[3]), SOL.length - 1];
  const barT = [slotsB[0].b, slotsB[1].b, slotsB[2].b, slotsB[3].b, tBestRun1];
  // ---- road scene (p04)
  const roadOn = prog(t, tRoadIn + 0.1, tRoadIn + 0.6);
  const nDots = Math.floor(clamp((t - (tTwenty - 0.1)) / (tFinding + 0.2 - (tTwenty - 0.1))) * 20);
  const runU = prog(t, tTwenty + 0.4, tFinding + 0.3);
  const rd = ROAD;
  const roadRobot = (() => { const f = runU * (rd.length - 1.9), i = Math.min(rd.length - 2, Math.floor(f)), k = f - i; return [lerp(rd[i][0], rd[i + 1][0], k), lerp(rd[i][1], rd[i + 1][1], k)] as [number, number]; })();
  const val = prog(t, tFigure, tOver + 1.2);
  const tries = Math.floor(lerp(0, 5000, eo(prog(t, tOver - 0.2, tOver + 1.8))));
  const q = prog(t, tWhich - 0.1, tWhich + 0.3) * (1 - prog(t, tFigure - 0.1, tFigure + 0.2));
  const reachedRoad = t > tFinding + 0.3;

  return (
    <Scene t={t} a={a} b={b}>
      {/* picture intro */}
      {picOn > 0.01 && (
        <div style={{ opacity: picOn }}>
          <Card src="robot_maze" x={540} y={1050} w={940} rx={rxC} ry={ryC} s={lerp(0.82, 1, enter)} o={enter} r={50}>
            <Ov>
              <TagI t={t} at={tRobot} x={250} y={880} tx={225} ty={620} text="ROBOT" k={g.k} color={BLUE} />
              <TagI t={t} at={tMaze} x={560} y={900} tx={560} ty={640} text="MAZE" k={g.k} color={INK} />
              <TagI t={t} at={tCoinW} x={800} y={160} tx={830} ty={330} text="COIN" k={g.k} color={ORANGE} />
            </Ov>
          </Card>
        </div>
      )}
      {/* drawn maze */}
      <Page>
        <g opacity={mazeOn}>
          <Maze glow={envGlow} flash={Math.max(flashG, flashR)} flashColor={GREEN} hotWall={[MX, MY + CS, MX + CS, MY + CS]} hotP={hotP} />
          {coinO > 0 && <Coin x={GOAL[0]} y={GOAL[1]} r={46} pulse={t > tRew2 - 0.1 && t < tPlus + 1.5 ? 0.5 + 0.5 * Math.sin(t * 7) : 0} o={coinO} />}
          {pathLayer}
          {learnPath}
          {showAgentRing > 0 && <circle cx={rp[0]} cy={rp[1]} r={92 + 8 * Math.sin(t * 6)} fill="none" stroke={BLUE} strokeWidth={9} opacity={showAgentRing} strokeDasharray="22 14" />}
          {t > tDoesnt + 0.3 && t < tTries && (
            <g transform={`translate(${START[0] + 70} ${START[1] - 95})`} opacity={prog(t, tDoesnt + 0.3, tDoesnt + 0.6)}>
              <text x={0} y={0} fontFamily={HEAD} fontWeight={800} fontSize={90} fill={ORANGE} stroke="#fff" strokeWidth={9} paintOrder="stroke">?</text>
            </g>
          )}
          <Robot x={rp[0]} y={rp[1] - 6} s={0.92} mood={mood} o={robotO} />
          {actionArrow > 0 && (
            <g opacity={actionArrow}>
              <path d={pathD(SOL.slice(0, 4), 1)} fill="none" stroke={ORANGE} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 22" />
            </g>
          )}
          {turnLeft > 0 && (
            <g opacity={turnLeft} transform={`translate(${rp[0]} ${rp[1] - 150})`}>
              <circle r={64} fill={ORANGE} stroke="#fff" strokeWidth={6} />
              <path d="M 22 24 L 22 -8 Q 22 -26 4 -26 L -26 -26 M -12 -42 L -28 -26 L -12 -10" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>
        {/* reward / penalty / +1 -1 badges */}
        <Badge x={540} y={1650} text="+1  REWARD" color={GREEN} p={prog(t, tReward, tReward + 0.35) * (1 - prog(t, tHits - 0.5, tHits - 0.2))} size={60} />
        <Badge x={540} y={1650} text="-1  PENALTY" color={RED} p={prog(t, tPenalty, tPenalty + 0.35) * (1 - prog(t, tFour - 0.7, tFour - 0.4))} size={60} />
        {t > tPlus - 0.15 && t < tFirst - 0.3 && <Badge x={GOAL[0]} y={GOAL[1] - 110} text="+1" color={GREEN} p={prog(t, tPlus - 0.1, tPlus + 0.3)} size={50} />}
        {t > tMinus - 0.15 && t < tFirst - 0.3 && <Badge x={MX + CS * 0.5} y={MY + CS - 40} text="-1" color={RED} p={prog(t, tMinus - 0.1, tMinus + 0.3)} size={46} />}
        {/* learning bars */}
        {learnOn > 0 && (
          <g opacity={learnOn}>
            <text x={540} y={1610} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={36} fill={DIM} letterSpacing={3}>STEPS TO REACH THE COIN</text>
            {steps.map((st, i) => {
              const p = back(prog(t, barT[i] - 0.4, barT[i]));
              const hh = (st / 32) * 190 * Math.min(1, p);
              const x = 190 + i * 175;
              return (
                <g key={i} opacity={clamp(p * 2)}>
                  <rect x={x} y={1850 - hh} width={110} height={hh} rx={16} fill={i === 4 ? GREEN : i === 0 ? RED : i === 1 ? ORANGE : BLUE} opacity={0.9} />
                  <text x={x + 55} y={1850 - hh - 12} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={44} fill={INK}>{st}</text>
                </g>
              );
            })}
          </g>
        )}
        {learnOn > 0 && attemptNo > 0 && t < tBest + 1.5 && (
          <Badge x={820} y={470} text={`TRY ${count.toLocaleString("en-US")}`} color={INK} p={1} size={44} />
        )}
        {/* far-away road */}
        {roadOn > 0 && (
          <g opacity={roadOn}>
            <text x={540} y={560} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={38} fill={DIM} letterSpacing={3}>THE COIN IS FAR AWAY</text>
            <path d={rd.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ")} fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" opacity={0.15} />
            {rd.slice(0, 20).map((p, i) => {
              const on = i < nDots;
              const isGood = GOOD.includes(i);
              const vv = clamp(val * 1.2);
              const col = reachedRoad && val > 0 ? (isGood ? GREEN : DIM) : BLUE;
              const r = reachedRoad && val > 0 ? lerp(30, isGood ? 46 : 18, vv) : 30;
              const oo = reachedRoad && val > 0 ? lerp(1, isGood ? 1 : 0.45, vv) : 1;
              if (i === 19) return null;
              return on ? (
                <g key={i} opacity={oo}>
                  <circle cx={p[0]} cy={p[1]} r={r} fill={col} stroke="#fff" strokeWidth={5} />
                  {!(reachedRoad && val > 0) && <text x={p[0]} y={p[1] + 9} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={28} fill="#fff">{i + 1}</text>}
                  {reachedRoad && val > 0.5 && isGood && <text x={p[0]} y={p[1] + 11} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={38} fill="#fff">✓</text>}
                  {q > 0 && !isGood && <text x={p[0]} y={p[1] - 36 - 4 * Math.sin(t * 8 + i)} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={44} fill={ORANGE} opacity={q}>?</text>}
                  {q > 0 && isGood && <text x={p[0]} y={p[1] - 38 - 4 * Math.sin(t * 8 + i)} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={44} fill={ORANGE} opacity={q}>?</text>}
                </g>
              ) : null;
            })}
            {reachedRoad && t < tWhich - 0.2 && <Badge x={rd[19][0]} y={rd[19][1] - 110} text="+1" color={GREEN} p={prog(t, tFinding + 0.3, tFinding + 0.6)} size={50} />}
            <Coin x={rd[19][0]} y={rd[19][1]} r={46} pulse={reachedRoad ? 0.5 + 0.5 * Math.sin(t * 6) : 0} o={nDots > 18 ? 1 : 0.4} />
            <Robot x={runU > 0 ? roadRobot[0] : rd[0][0]} y={(runU > 0 ? roadRobot[1] : rd[0][1]) - 6} s={0.74} mood={reachedRoad ? "happy" : "normal"} />
            {t > tOver - 0.2 && (
              <g>
                <Badge x={540} y={1560} text={`TRIES  ${tries.toLocaleString("en-US")}+`} color={BLUE} p={prog(t, tOver - 0.2, tOver + 0.3)} size={56} />
              </g>
            )}
          </g>
        )}
      </Page>
      <HeadSeq t={t} items={[
        { text: "A ROBOT IN A MAZE", from: tImagine, to: tDoesnt - 0.1, top: 130, size: 84 },
        { text: "NO MAP. JUST TRIES.", from: tDoesnt, to: tFinds - 0.1, top: 140, size: 84, color: BLUE },
        { text: "FIND THE COIN: REWARD", from: tFinds, to: tHits - 0.1, top: 140, size: 68, color: GREEN },
        { text: "HIT A WALL: PENALTY", from: tHits, to: tFour - 0.1, top: 140, size: 68, color: RED },
        { text: "4 BASIC PARTS", from: tFour, to: tAgent - 0.1, top: 140, size: 84 },
        { text: "AGENT = THE LEARNER", from: tAgent, to: tEnv - 0.1, top: 140, size: 72, color: BLUE },
        { text: "ENVIRONMENT = THE MAZE", from: tEnv, to: tAction - 0.1, top: 140, size: 64 },
        { text: "ACTION = A MOVE", from: tAction, to: tRew2 - 0.1, top: 140, size: 76, color: ORANGE },
        { text: "REWARD = A SCORE", from: tRew2, to: tFirst - 0.2, top: 140, size: 76, color: GREEN },
        { text: "AT FIRST: NO STRATEGY", from: tFirst - 0.1, to: tTriesW + 0.5, top: 140, size: 66 },
        { text: "IT LEARNS WHICH MOVES WORK", from: tTriesW + 0.6, to: tMany - 0.1, top: 140, size: 60, color: BLUE },
        { text: "MANY TRIES → BEST PATH", from: tMany, to: tBut - 0.15, top: 140, size: 66, color: GREEN },
        { text: "WHAT IF THE COIN IS FAR AWAY?", from: tBut, to: tTwenty - 0.1, top: 130, size: 64 },
        { text: "20 MOVES BEFORE THE REWARD", from: tTwenty, to: tWhich - 0.1, top: 130, size: 60, color: BLUE },
        { text: "WHICH MOVE HELPED?", from: tWhich, to: tFigure - 0.1, top: 130, size: 78, color: ORANGE },
        { text: "IT LEARNS FROM EXPERIENCE", from: tFigure, to: tOver - 0.1, top: 130, size: 62, color: GREEN },
        { text: "OVER THOUSANDS OF TRIES", from: tOver, top: 130, size: 62, color: BLUE },
      ]} />
      <Chip t={t} at={tAgent} x={START[0] + 10} y={MY - 70} text="AGENT" color={BLUE} fill size={40} to={tAction} />
      <Chip t={t} at={tEnv} x={540} y={MY + MZ.R * CS + 85} text="ENVIRONMENT" color={INK} fill size={44} to={tAction - 0.1} />
      <Chip t={t} at={tAction} x={540} y={MY + MZ.R * CS + 85} text="ACTION" color={ORANGE} fill size={44} to={tRew2 - 0.1} />
      <Chip t={t} at={tRew2} x={540} y={MY + MZ.R * CS + 85} text="REWARD = SCORE" color={GREEN} fill size={44} to={tFirst - 0.3} />
      {void tNoStrat}{void tPath}{void tWallW}{void tPlus}
    </Scene>
  );
};
