import React from "react";
import { BLUE, Battery, Card, Chip, Dots, FieldArcs, GREEN, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, Wave, cardGeo, eo, lerp, prog, spiralPt, DIM } from "./Parts";
import { SC, w } from "./common";
import { BODY, HEAD } from "./fonts";

/* ---------------- S3: your phone has another coil; the changing field reaches it; current is generated ---------------- */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s3;
  const tYour = w("p02s00", "Your"), tPhone = w("p02s00", "phone"), tCoil = w("p02s00", "coil");
  const tChanging = w("p02s01", "changing"), tReaches = w("p02s01", "reaches"), tGen = w("p02s01", "generates"), tCur = w("p02s01", "current");
  const enter = eo(prog(t, a, a + 0.6));
  const phoneIn = eo(prog(t, tPhone - 0.1, tPhone + 0.7));
  const gp = cardGeo(540, lerp(430, 700, phoneIn), 700);
  const ryP = -6 + Math.sin(t * 0.8) * 2, rxP = 10 + Math.cos(t * 0.6) * 1.2;
  const s = Math.sin(2 * Math.PI * 1.4 * t);
  const pol = s >= 0 ? 1 : -1;
  const reach = eo(prog(t, tReaches - 0.3, tReaches + 0.8));
  const spirP = (u: number) => spiralPt(510, 500, 55, 172, 1, 5, u);
  const spirD = (u: number) => spiralPt(512, 462, 70, 255, 0.63, 6, u);
  const curOn = prog(t, tGen, tGen + 0.4);
  const crossOn = prog(t, tReaches, tReaches + 0.4);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="pad_cutaway" x={540} y={1440} w={640} rx={rxP} ry={-ryP} s={lerp(0.8, 1, enter)} o={enter} z={1}>
        <Ov>
          <ellipse cx={512} cy={462} rx={262} ry={165} fill="none" stroke={ORANGE} strokeWidth={9} opacity={0.3} />
          <Dots pts={spirD} n={22} phase={0.25 * s} r={13} />
        </Ov>
      </Card>
      <Page>
        <g opacity={enter}>
          <FieldArcs cx={540} cy={1370} sx={lerp(1.25, 1.1, reach)} sy={lerp(1.0, 2.1, reach)} k={1} phase={0.28 * s} pol={pol} w={10} />
        </g>
      </Page>
      {phoneIn > 0 && (
        <Card src="phone_inside" x={540} y={lerp(430, 700, phoneIn)} w={700} rx={rxP} ry={ryP} s={lerp(0.8, 1, phoneIn)} o={phoneIn} z={2}>
          <Ov>
            <TagI t={t} at={tCoil} x={170} y={120} tx={400} ty={470} text="PHONE COIL" k={gp.k} color={INK} />
            {curOn > 0 && (
              <g opacity={curOn}>
                <circle cx={510} cy={500} r={176} fill="none" stroke={ORANGE} strokeWidth={9} opacity={0.35} />
                <Dots pts={spirP} n={26} phase={0.18 * Math.sin(2 * Math.PI * 1.4 * t)} r={13} />
              </g>
            )}
          </Ov>
        </Card>
      )}
      <HeadSeq t={t} items={[
        { text: "YOUR PHONE HAS A COIL TOO", from: tYour, to: tChanging - 0.1, top: 120, size: 62 },
        { text: "THE FIELD REACHES THE COIL", from: tChanging, to: tGen - 0.1, top: 120, size: 62, color: BLUE },
        { text: "IT GENERATES CURRENT", from: tGen, top: 120, size: 70, color: ORANGE },
      ]} />
      {t > tReaches && (
        <Page>
          <g opacity={crossOn}>
            {[0, 1, 2, 3].map((i) => {
              const u = ((t - tReaches) * 0.7 + i / 4) % 1;
              return <circle key={i} cx={540 + Math.sin(u * 6) * 30} cy={lerp(1260, 930, u)} r={18} fill={ORANGE} stroke="#fff" strokeWidth={4} opacity={Math.sin(u * Math.PI)} />;
            })}
          </g>
        </Page>
      )}
      <Chip t={t} at={tCur} x={850} y={1100} text="ELECTRIC CURRENT" color={ORANGE} fill size={34} />
    </Scene>
  );
};

/* ---------------- S4: the current goes through a circuit that converts it for the battery ---------------- */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s4;
  const tCurrent = w("p03s00", "current"), tCirc = w("p03s00", "circuit"), tConv = w("p03s00", "converts");
  const tNeeded = w("p03s00", "needed"), tCharge = w("p03s00", "charge"), tBat = w("p03s00", "battery");
  const enter = eo(prog(t, a, a + 0.7));
  const g = cardGeo(540, 600, 640);
  const ry = Math.sin(t * 0.8) * 3, rx = 8 + Math.cos(t * 0.6) * 1.2;
  const bat = prog(t, tCharge, tCharge + 3.5);
  const boxOn = eo(prog(t, tCirc, tCirc + 0.4));
  const acDraw = prog(t, a + 0.1, a + 0.7);
  const dcDraw = prog(t, tConv, tConv + 0.5);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="phone_inside" x={540} y={600} w={640} rx={rx} ry={ry} s={lerp(0.8, 1, enter)} o={enter} z={1}>
        <Ov>
          <circle cx={510} cy={500} r={176} fill="none" stroke={ORANGE} strokeWidth={9} opacity={0.3} />
          <Dots pts={(u) => spiralPt(510, 500, 55, 172, 1, 5, u)} n={22} phase={0.2 * Math.sin(2 * Math.PI * 1.4 * t)} r={13} />
          <TagI t={t} at={tCirc} x={730} y={90} tx={600} ty={185} text="CIRCUIT" k={g.k} color={BLUE} />
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "THE CURRENT GOES TO A CIRCUIT", from: a + 0.2, to: tConv - 0.1, top: 120, size: 62 },
        { text: "CONVERTED FOR THE BATTERY", from: tConv, top: 120, size: 66, color: BLUE },
      ]} />
      <Page>
        <Wave x={70} y={1230} w={330} amp={80} cycles={3} draw={acDraw} shift={t * 1.2} color={BLUE} sw={11} />
        {boxOn > 0.01 && (
          <g opacity={boxOn} transform={`translate(540 1230) scale(${0.85 + 0.15 * boxOn})`}>
            <rect x={-100} y={-90} width={200} height={180} rx={26} fill="#fff" stroke={BLUE} strokeWidth={9} />
            <path d="M -50 0 L 10 -40 L 10 40 Z" fill={BLUE} />
            <line x1={18} y1={-44} x2={18} y2={44} stroke={BLUE} strokeWidth={12} strokeLinecap="round" />
            <line x1={-78} y1={0} x2={-50} y2={0} stroke={BLUE} strokeWidth={9} strokeLinecap="round" />
            <line x1={18} y1={0} x2={78} y2={0} stroke={BLUE} strokeWidth={9} strokeLinecap="round" />
          </g>
        )}
        <Wave x={680} y={1230} w={330} amp={80} cycles={3} draw={dcDraw} flat={prog(t, tConv, tConv + 0.3) + prog(t, tNeeded - 0.3, tNeeded + 0.5)} shift={t * 1.2} color={GREEN} sw={11} />
        <g opacity={prog(t, tCharge - 0.1, tCharge + 0.3)}>
          <Battery x={540} y={1640} w={380} fill={0.12 + 0.8 * bat} />
        </g>
      </Page>
      <Chip t={t} at={a + 0.5} x={235} y={1360} text="CHANGING CURRENT" color={BLUE} fill size={28} />
      <Chip t={t} at={tCirc} x={540} y={1360} text="CONVERTER" color={BLUE} size={32} />
      <Chip t={t} at={tNeeded} x={845} y={1360} text="STEADY DC" color={GREEN} fill size={32} />
      {tBat < 0 && null}
    </Scene>
  );
};

/* ---------------- S5: similar to a transformer; wireless has a small gap between the coils ---------------- */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s5;
  const tPrin = w("p04s00", "principle"), tOne = w("p04s00", "one"), tTransfers = w("p04s00", "transfers"), tAnother = w("p04s00", "another");
  const tWireless = w("p04s01", "Wireless"), tSame = w("p04s01", "same"), tGap = w("p04s01", "gap"), tWire = w("p04s01", "wire");
  const enter = eo(prog(t, a, a + 0.7));
  const g = cardGeo(540, 960, 880);
  const ry = lerp(14, -6, enter) + Math.sin(t * 0.8) * 2, rx = 7 + Math.cos(t * 0.6) * 1.2;
  const xOn = eo(prog(t, tGap - 0.1, tGap + 0.35));
  const hop = prog(t, tTransfers, tTransfers + 0.3);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="transformer" x={540} y={960} w={880} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter}>
        <Ov>
          <TagI t={t} at={tOne} x={230} y={190} tx={390} ty={520} text="COIL 1" k={g.k} color={ORANGE} />
          <TagI t={t} at={tAnother} x={850} y={170} tx={800} ty={430} text="COIL 2" k={g.k} color={ORANGE} />
          {hop > 0 && (
            <g opacity={hop}>
              {[0, 1, 2, 3].map((i) => {
                const u = ((t - tTransfers) * 0.8 + i / 4) % 1;
                return <circle key={i} cx={lerp(520, 700, u)} cy={lerp(610, 500, u) - Math.sin(u * Math.PI) * 60} r={14} fill={ORANGE} stroke="#fff" strokeWidth={4} opacity={Math.sin(u * Math.PI)} />;
              })}
            </g>
          )}
          {xOn > 0.01 && (
            <g opacity={xOn}>
              <rect x={555} y={290} width={110} height={520} rx={20} fill={RED} opacity={0.22} />
              <line x1={540} y1={380} x2={680} y2={640} stroke={RED} strokeWidth={22} strokeLinecap="round" />
              <line x1={680} y1={380} x2={540} y2={640} stroke={RED} strokeWidth={22} strokeLinecap="round" />
            </g>
          )}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "SIMILAR TO A TRANSFORMER", from: tPrin, to: tOne - 0.1, top: 130, size: 70, color: BLUE },
        { text: "ONE COIL FEEDS ANOTHER", from: tOne, to: tWireless - 0.1, top: 130, size: 66, color: ORANGE },
        { text: "WIRELESS: THE SAME IDEA", from: tWireless, to: tGap - 0.1, top: 130, size: 66 },
        { text: "BUT WITH A SMALL GAP", from: tGap, top: 130, size: 70, color: RED },
      ]} />
      <Chip t={t} at={tTransfers} x={540} y={1560} text="ENERGY HOPS THROUGH A CHANGING FIELD" color={ORANGE} size={30} to={tWireless} />
      <Chip t={t} at={tSame} x={540} y={1560} text="SAME IDEA, NO WIRE BETWEEN COILS" color={BLUE} size={30} />
      <Chip t={t} at={tWire} x={540} y={1690} text="JUST A GAP" color={RED} fill size={44} />
    </Scene>
  );
};
