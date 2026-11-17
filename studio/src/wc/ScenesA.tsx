import React from "react";
import { BLUE, Battery, Card, Chip, Dots, FieldArcs, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, Wave, GREEN, DIM, back, cardGeo, clamp, eo, lerp, prog, spiralPt } from "./Parts";
import { L0, SC, w } from "./common";
import { BODY, HEAD } from "./fonts";

/* ---------------- S0: how does wireless charging charge a phone without a cable? ---------------- */
export const S0: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s0;
  const tHow = w("p00s00", "How"), tCharge = w("p00s00", "charge"), tWithout = w("p00s00", "without"), tCable = w("p00s00", "cable");
  const enter = eo(prog(t, 0, 0.8));
  const ry = lerp(-24, -8, enter) + Math.sin(t * 0.9) * 2, rx = lerp(16, 7, enter) + Math.cos(t * 0.7) * 1.5;
  const charge = prog(t, tCharge, tCharge + 2.6);
  const pulse = 0.5 + 0.5 * Math.sin((t - tCharge) * 5);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="hero_pad" x={540} y={1010} w={960} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter}>
        <Ov>
          {t > tCharge && (
            <ellipse cx={470} cy={545} rx={415 + pulse * 14} ry={270 + pulse * 10} fill="none" stroke={ORANGE} strokeWidth={10} opacity={0.35 + 0.5 * pulse} strokeDasharray="30 22" />
          )}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "HOW DOES IT WORK?", from: tHow, to: tWithout - 0.05, top: 130, size: 84 },
        { text: "NO CABLE.", from: tWithout, top: 130, size: 110 },
        { text: "HOW?", from: tCable + 0.1, color: BLUE, top: 262, size: 120 },
      ]} />
      {t > tCharge && (
        <Page>
          <g opacity={prog(t, tCharge, tCharge + 0.3)}>
            <Battery x={540} y={1690} w={300} fill={lerp(0.18, 0.46, charge)} />
          </g>
        </Page>
      )}
      <Chip t={t} at={tCharge + 0.3} x={540} y={1500} text="CHARGING" color={ORANGE} fill />
    </Scene>
  );
};

/* ---------------- S1: copper coil carries current -> magnetic field -> direction keeps changing ---------------- */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s1;
  const tIn = L0("p01s00");
  const tCopper = w("p01s00", "copper"), tCarries = w("p01s00", "carries");
  const tCreates = w("p01s01", "creates"), tMagnetic = w("p01s01", "magnetic");
  const tConst = w("p01s02", "constantly"), tDir = w("p01s02", "direction"), tRapid = w("p01s02", "rapidly");
  const enter = eo(prog(t, a, a + 0.8));
  const ry = lerp(-18, -5, enter) + Math.sin(t * 0.8) * 2.2, rx = lerp(14, 8, enter) + Math.cos(t * 0.6) * 1.5;
  const g = cardGeo(540, 980, 960);

  const fOn = eo(prog(t, tCreates, tCreates + 0.6));
  let phase = (t - tCreates) * 0.4, pol = 1, kk = 1;
  if (t >= tConst) {
    const s = Math.sin(2 * Math.PI * 1.4 * (t - tConst));
    pol = s >= 0 ? 1 : -1;
    phase = (tConst - tCreates) * 0.4 + 0.28 * s;
    kk = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.8 * (t - tConst) + 1.2));
  }
  const curDots = prog(t, tCarries, tCarries + 0.4);
  const spir = (u: number) => spiralPt(512, 462, 70, 255, 0.63, 6, u);
  const dotPh = t < tConst ? (t - tCarries) * 0.3 : (tConst - tCarries) * 0.3 + 0.22 * Math.sin(2 * Math.PI * 1.4 * (t - tConst));
  const wavePh = t * 1.6;
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="pad_cutaway" x={540} y={980} w={960} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter} z={1}>
        <Ov>
          <TagI t={t} at={tCopper} x={250} y={150} tx={330} ty={430} text="COPPER COIL" k={g.k} color={INK} />
          {t > tCarries && (
            <g opacity={curDots}>
              <ellipse cx={512} cy={462} rx={262} ry={165} fill="none" stroke={ORANGE} strokeWidth={9} opacity={0.35} />
              <Dots pts={spir} n={30} phase={dotPh} r={13} />
            </g>
          )}
          {fOn > 0.01 && (
            <g opacity={fOn}>
              <FieldArcs cx={512} cy={440} sx={1.0} sy={1.0} k={kk} phase={phase} pol={pol} w={9} />
            </g>
          )}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "INSIDE THE PAD", from: tIn, to: tCarries - 0.1, top: 130 },
        { text: "THE COIL CARRIES CURRENT", from: tCarries, to: tCreates - 0.1, top: 130, size: 66, color: ORANGE },
        { text: "THAT MAKES A MAGNETIC FIELD", from: tCreates, to: tConst - 0.1, top: 130, size: 62, color: BLUE },
        { text: "THE CURRENT KEEPS CHANGING DIRECTION", from: tConst, top: 130, size: 56 },
      ]} />
      <Chip t={t} at={tCarries} x={290} y={1640} text="CURRENT" color={ORANGE} fill to={tConst} />
      <Chip t={t} at={tCreates} x={800} y={1640} text="MAGNET" color={BLUE} fill to={tConst} />
      {t > tCreates && t < tConst - 0.05 && (
        <Page><line x1={430} y1={1640} x2={660} y2={1640} stroke={INK} strokeWidth={8} strokeLinecap="round" /><path d="M 640 1618 L 668 1640 L 640 1662" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" /></Page>
      )}
      {t >= tConst - 0.05 && (
        <>
          <Page><Wave x={110} y={1600} w={860} amp={72} cycles={6} draw={prog(t, tConst, tConst + 0.6)} shift={wavePh} color={pol >= 0 ? BLUE : "#6A3DFF"} sw={10} /></Page>
          <Chip t={t} at={tDir} x={300} y={1745} text="DIRECTION FLIPS" color={BLUE} fill size={36} />
          <Chip t={t} at={tRapid} x={780} y={1745} text="VERY FAST" color={"#6A3DFF"} fill size={36} />
        </>
      )}
    </Scene>
  );
};
