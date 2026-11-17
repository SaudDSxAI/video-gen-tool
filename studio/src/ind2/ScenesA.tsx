import React from "react";
import { BLUE, Card, Chip, Dots, FieldArcs, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, Wave, cardGeo, clamp, eo, lerp, prog, spiralPt } from "./Parts";
import { L0, SC, w } from "./common";
import { BODY, HEAD } from "./fonts";

/* ---------------- A: hook (no flame) + the question ---------------- */
export const SA: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.a;
  const tNo = w("p00s00", "no"), tNo2 = w("p00s00", "No", 1), tYet = w("p00s00", "Yet"), tSteel = w("p00s00", "steel"), tBoil = w("p00s00", "boil");
  const tWhile = w("p00s00", "while"), tGlass = w("p00s00", "glass"), tCooler = w("p00s00", "cooler");
  const tQ = L0("p01s00"), tWhere = w("p01s00", "where"), tHeat = w("p01s00", "heat");
  const enter = eo(prog(t, 0, 0.8));
  const ry = lerp(-22, -7, enter) + Math.sin(t * 0.9) * 2, rx = lerp(14, 7, enter) + Math.cos(t * 0.7) * 1.5;
  const swap = eo(prog(t, tWhile - 0.1, tWhile + 0.5));
  const g = cardGeo(540, 1030, 960);
  const pulse = 0.5 + 0.5 * Math.sin((t - tQ) * 4.5);
  const q = t > tQ;
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="hero_stove" x={540} y={1030} w={960} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter * (1 - swap)} z={1}>
        <Ov>
          <TagI t={t} at={tSteel} x={260} y={190} tx={480} ty={330} text="STEEL PAN" k={g.k} color={INK} />
        </Ov>
      </Card>
      {swap > 0 && (
        <Card src="thermal_hob" x={540} y={1030} w={960} rx={rx} ry={ry} s={1} o={swap} z={2}>
          <Ov>
            <TagI t={t} at={tWhile + 0.2} x={310} y={170} tx={480} ty={400} text="PAN: HOT" k={g.k} color={RED} />
            <TagI t={t} at={tGlass} x={700} y={870} tx={820} ty={720} text="GLASS: COOL" k={g.k} color={BLUE} />
            {q && <circle cx={500} cy={410} r={190 + pulse * 40} fill="none" stroke="#fff" strokeWidth={10} strokeDasharray="26 20" opacity={0.5 + 0.4 * pulse} />}
          </Ov>
        </Card>
      )}
      <HeadSeq t={t} items={[
        { text: "NO FLAME.", from: tNo, to: tNo2 - 0.1, top: 150, size: 120 },
        { text: "NO GLOWING COIL.", from: tNo2, to: tYet - 0.1, top: 150, size: 92 },
        { text: "YET THE PAN BOILS WATER", from: tYet, to: tWhile - 0.1, top: 140, size: 70, color: RED },
        { text: "BUT THE GLASS STAYS COOL", from: tWhile, to: tQ - 0.1, top: 140, size: 70, color: BLUE },
        { text: "WHERE DOES THE HEAT COME FROM?", from: tQ, top: 130, size: 78 },
      ]} />
      <Chip t={t} at={tBoil} x={540} y={1620} text="BOILING" color={ORANGE} fill to={tWhile} />
      <Chip t={t} at={tCooler} x={540} y={1620} text="ONLY THE PAN GETS HOT" color={RED} fill size={44} to={tQ} />
      {q && (
        <Page>
          <g opacity={eo(prog(t, tWhere, tWhere + 0.4))} transform={`translate(540 1640) scale(${1 + pulse * 0.06})`}>
            <text x={0} y={60} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={190} fill={ORANGE} stroke="#fff" strokeWidth={10} paintOrder="stroke">?</text>
          </g>
        </Page>
      )}
      {void tHeat}
    </Scene>
  );
};

/* ---------------- B: coil under the glass -> changing field -> passes through glass -> reaches pan base ---------------- */
export const SB: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.b;
  const tUnder = w("p02s00", "Under"), tCopper = w("p02s00", "copper"), tElec = w("p02s00", "electricity"), tCreates = w("p02s00", "creates");
  const tRapid = w("p02s00", "rapidly"), tMag = w("p02s00", "magnetic");
  const tField = w("p02s01", "field"), tGlass = w("p02s01", "glass"), tReaches = w("p02s01", "reaches"), tMetal = w("p02s01", "metal"), tPan = w("p02s01", "pan");
  const enter = eo(prog(t, a, a + 0.7));
  const ry = lerp(-14, -4, enter) + Math.sin(t * 0.8) * 1.8, rx = lerp(12, 6, enter) + Math.cos(t * 0.6) * 1.2;
  const g = cardGeo(540, 1000, 960);
  const s = Math.sin(2 * Math.PI * 1.3 * Math.max(0, t - tRapid));
  const pol = t >= tRapid ? (s >= 0 ? 1 : -1) : 1;
  const fOn = eo(prog(t, tCreates, tCreates + 0.6));
  const ph = t < tRapid ? (t - tCreates) * 0.35 : (tRapid - tCreates) * 0.35 + 0.28 * s;
  const kk = t >= tRapid ? 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.8 * (t - tRapid) + 1.2)) : 1;
  const curOn = prog(t, tElec, tElec + 0.4);
  const dotPh = t < tRapid ? (t - tElec) * 0.3 : (tRapid - tElec) * 0.3 + 0.22 * s;
  const spir = (u: number) => spiralPt(493, 548, 70, 322, 0.19, 6, u);
  const thr = prog(t, tGlass - 0.2, tGlass + 0.5), rea = prog(t, tReaches - 0.2, tReaches + 0.5), metal = prog(t, tMetal - 0.1, tMetal + 0.4);
  const wavePh = t * 1.8;
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="cutaway_hob" x={540} y={1000} w={960} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter} z={1}>
        <Ov>
          <TagI t={t} at={tUnder + 0.3} x={800} y={725} tx={850} ty={462} text="GLASS TOP" k={g.k} color={INK} />
          <TagI t={t} at={tCopper} x={270} y={720} tx={330} ty={560} text="COPPER COIL" k={g.k} color={ORANGE} />
          {curOn > 0 && (
            <g opacity={curOn}>
              <Dots pts={spir} n={26} phase={dotPh} r={9} />
            </g>
          )}
          {fOn > 0.01 && (
            <g opacity={fOn}>
              <FieldArcs cx={493} cy={500} sx={1.25} sy={1.25} k={kk} phase={ph} pol={pol} w={9} />
            </g>
          )}
          {thr > 0 && (
            <g opacity={thr * (1 - 0.4 * rea)}>
              <rect x={90} y={446} width={850} height={46} rx={14} fill={BLUE} opacity={0.22 + 0.12 * Math.sin(t * 6)} />
              {[0, 1, 2, 3, 4].map((i) => {
                const u = ((t - tGlass) * 0.9 + i / 5) % 1;
                return <path key={i} d={`M ${250 + i * 130} ${lerp(520, 400, u) + 24} l 0 -34 m -16 20 l 16 -20 l 16 20`} fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={Math.sin(u * Math.PI)} />;
              })}
              {[0, 1, 2, 3, 4].map((i) => {
                const u = ((t - tGlass) * 0.9 + i / 5) % 1;
                return <path key={i} d={`M ${250 + i * 130} ${lerp(520, 400, u) + 24} l 0 -34 m -16 20 l 16 -20 l 16 20`} fill="none" stroke={BLUE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={Math.sin(u * Math.PI)} />;
              })}
            </g>
          )}
          {metal > 0 && (
            <g opacity={metal}>
              <ellipse cx={500} cy={420} rx={300} ry={26} fill="none" stroke={RED} strokeWidth={12} opacity={0.6 + 0.4 * Math.sin(t * 7)} />
              <TagI t={t} at={tMetal} x={720} y={175} tx={650} ty={410} text="METAL BASE" k={g.k} color={RED} />
            </g>
          )}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "UNDER THE GLASS: A COPPER COIL", from: tUnder, to: tElec - 0.1, top: 130, size: 60 },
        { text: "ELECTRICITY FLOWS THROUGH IT", from: tElec, to: tCreates - 0.1, top: 130, size: 62, color: ORANGE },
        { text: "IT MAKES A CHANGING MAGNETIC FIELD", from: tCreates, to: tField - 0.1, top: 130, size: 56, color: BLUE },
        { text: "THE FIELD GOES THROUGH THE GLASS", from: tField, to: tReaches - 0.1, top: 130, size: 56, color: BLUE },
        { text: "AND REACHES THE METAL OF THE PAN", from: tReaches, top: 130, size: 56, color: RED },
      ]} />
      {t >= tRapid - 0.05 && t < tField - 0.1 && (
        <>
          <Page><Wave x={110} y={1640} w={860} amp={62} cycles={7} draw={prog(t, tRapid, tRapid + 0.6)} shift={wavePh} color={pol >= 0 ? BLUE : "#6A3DFF"} sw={10} /></Page>
          <Chip t={t} at={tRapid} x={540} y={1770} text="20,000–100,000 CYCLES PER SECOND" color={BLUE} fill size={34} to={tField - 0.1} />
        </>
      )}
      <Chip t={t} at={tElec} x={300} y={1640} text="ELECTRIC CURRENT" color={ORANGE} fill size={42} to={tRapid} />
      <Chip t={t} at={tMag} x={780} y={1640} text="MAGNETIC FIELD" color={BLUE} fill size={42} to={tRapid} />
      <Chip t={t} at={tPan + 0.1} x={540} y={1700} text="STEEL PAN BASE" color={INK} fill size={40} />
      {void clamp}
    </Scene>
  );
};
