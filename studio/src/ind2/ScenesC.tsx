import React from "react";
import { BLUE, Card, Chip, FieldArcs, GREEN, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, DIM, back, cardGeo, clamp, eo, lerp, prog, Arrow } from "./Parts";
import { END, L0, SC, VOICE_END, w } from "./common";
import { BODY, HEAD } from "./fonts";

const Pan: React.FC<{ x: number; y: number; heat: number; s?: number; lift?: number }> = ({ x, y, heat, s = 1, lift = 0 }) => {
  const col = `rgb(${Math.round(150 + 105 * heat)},${Math.round(160 - 110 * heat)},${Math.round(180 - 150 * heat)})`;
  return (
    <g transform={`translate(${x} ${y - lift}) scale(${s})`}>
      {heat > 0.05 && <ellipse cx={0} cy={0} rx={150 + 30 * heat} ry={110 + 30 * heat} fill={RED} opacity={0.3 * heat} />}
      <path d="M -120 -50 L 120 -50 L 100 40 Q 0 60 -100 40 Z" fill={col} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <rect x={120} y={-38} width={90} height={22} rx={10} fill={col} stroke={INK} strokeWidth={6} />
      <rect x={-125} y={-62} width={250} height={16} rx={8} fill="#fff" stroke={INK} strokeWidth={6} />
    </g>
  );
};
const Water: React.FC<{ x: number; y: number; warm: number }> = ({ x, y, warm }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-95} y={-60} width={190} height={120} rx={26} fill={`rgb(${Math.round(120 + 135 * warm)},${Math.round(180 - 70 * warm)},${Math.round(255 - 200 * warm)})`} stroke={INK} strokeWidth={7} />
    <path d="M -70 -10 q 17 -18 35 0 t 35 0 t 35 0 t 35 0" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.8} />
    <text x={0} y={46} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={28} fill="#fff" opacity={0}>.</text>
  </g>
);
const Hob: React.FC<{ x: number; y: number; heat: number }> = ({ x, y, heat }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-120} y={-34} width={240} height={68} rx={16} fill="#1C2740" stroke={INK} strokeWidth={7} />
    {[-70, -23, 24, 70].map((q, i) => <rect key={i} x={q - 14} y={-14} width={28} height={28} rx={8} fill={`rgb(${Math.round(60 + 195 * heat)},${Math.round(70 - 30 * heat)},${Math.round(90 - 60 * heat)})`} />)}
  </g>
);

/* ---------------- C: heat made inside the pan, not in the stove ---------------- */
export const SComp: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.c;
  const tInstead = w("p05s00", "instead"), tHeating = w("p05s00", "heating"), tStove = w("p05s00", "stove"), tThen = w("p05s00", "then");
  const tInd = w("p05s00", "induction"), tGen = w("p05s00", "generates"), tDirect = w("p05s00", "directly"), tInside = w("p05s00", "inside");
  const eA = eo(prog(t, a, a + 0.5));
  const yA = 780, yB = 1350;
  const hobHeat = prog(t, tHeating, tHeating + 0.8) * (1 - 0.3 * prog(t, tInd, tInd + 0.5));
  const panA = prog(t, tThen, tThen + 1.2) * (1 - 0.0);
  const waterA = prog(t, tThen + 1.0, tThen + 2.4);
  const dimA = 1 - 0.55 * prog(t, tInd - 0.1, tInd + 0.5);
  const fieldOn = prog(t, tInd, tInd + 0.6);
  const panB = eo(prog(t, tDirect, tDirect + 0.9));
  const waterB = prog(t, tInside + 0.5, tInside + 2.5);
  const sp = (t * 3) % 1;
  return (
    <Scene t={t} a={a} b={b}>
      <Page>
        <g opacity={eA * dimA}>
          <Hob x={190} y={yA + 40} heat={hobHeat} />
          <Arrow x1={330} y1={yA + 20} x2={420} y2={yA + 20} p={prog(t, tThen - 0.2, tThen + 0.3)} color={INK} />
          <Pan x={570} y={yA} heat={panA * 0.8} s={1.0} />
          <Arrow x1={790} y1={yA + 20} x2={835} y2={yA + 20} p={prog(t, tThen + 0.5, tThen + 0.8)} color={INK} w={7} />
          <g transform="translate(915 0) scale(0.7) translate(-915 0)"><Water x={915} y={(yA + 20) / 0.7} warm={waterA} /></g>
        </g>
        <g opacity={eA}>
          <g transform={`translate(190 ${yB + 40})`}>
            <rect x={-120} y={-34} width={240} height={68} rx={16} fill="#1C2740" stroke={INK} strokeWidth={7} />
            <g opacity={fieldOn}>
              <FieldArcs cx={0} cy={-34} sx={0.5} sy={0.55} k={1} phase={t * 0.35} pol={Math.sin(t * 8) >= 0 ? 1 : -1} w={7} n={5} />
            </g>
            {[-70, -23, 24, 70].map((q, i) => <rect key={i} x={q - 14} y={-14} width={28} height={28} rx={8} fill="#2B5CFF" opacity={0.5 + 0.5 * fieldOn} />)}
          </g>
          <Arrow x1={330} y1={yB + 20} x2={420} y2={yB + 20} p={prog(t, tGen - 0.2, tGen + 0.3)} color={INK} />
          <Pan x={570} y={yB} heat={panB} s={1.0} />
          {panB > 0.3 && [0, 1, 2, 3, 4, 5].map((i) => {
            const u = (sp + i / 6) % 1;
            return <circle key={i} cx={600 - 100 + i * 40} cy={yB - 20 + Math.sin(u * 6.28 + i) * 26} r={9} fill="#FFD27A" stroke="#fff" strokeWidth={3} opacity={panB * 0.9} />;
          })}
          <Arrow x1={790} y1={yB + 20} x2={835} y2={yB + 20} p={prog(t, tInside + 0.3, tInside + 0.6)} color={INK} w={7} />
          <g transform="translate(915 0) scale(0.7) translate(-915 0)"><Water x={915} y={(yB + 20) / 0.7} warm={waterB} /></g>
        </g>
      </Page>
      <Chip t={t} at={tInstead} x={540} y={590} text="HEAT THE STOVE… THEN THE PAN" color={DIM} size={40} to={tInd + 0.4} />
      <Chip t={t} at={tInd} x={540} y={1150} text="HEAT MADE INSIDE THE PAN" color={RED} fill size={46} />
      <HeadSeq t={t} items={[
        { text: "NOT STOVE FIRST, THEN PAN", from: tInstead, to: tInd - 0.1, top: 140, size: 66 },
        { text: "THE PAN ITSELF MAKES THE HEAT", from: tInd, top: 140, size: 66, color: RED },
      ]} />
      {void tStove}{void clamp}{void lerp}
    </Scene>
  );
};

/* ---------------- D: efficiency bars ---------------- */
export const SEff: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.d;
  const tEff = w("p05s01", "efficient"), tOne = w("p05s01", "One"), tStudy = w("p05s01", "study"), tIndW = w("p05s01", "transferred"), tNum = w("p05s01", "about", 0);
  const tCompared = w("p05s01", "compared"), tForty = w("p05s01", "forty"), tGas = w("p05s01", "gas");
  const BW = 760, X0 = 160;
  const pI = eo(prog(t, tIndW - 0.2, tIndW + 1.5)), pG = eo(prog(t, tCompared, tCompared + 1.4));
  const nI = Math.round(84 * pI), nG = Math.round(40 * pG);
  const src = eo(prog(t, tOne, tOne + 0.4));
  const Bar: React.FC<{ y: number; p: number; val: number; color: string; label: string; at: number }> = ({ y, p, val, color, label, at }) => {
    const e = back(prog(t, at - 0.2, at + 0.3));
    return (
      <g opacity={clamp(prog(t, at - 0.2, at))} transform={`translate(0 ${(1 - e) * 30})`}>
        <text x={X0} y={y - 90} fontFamily={HEAD} fontWeight={800} fontSize={48} fill={INK}>{label}</text>
        <rect x={X0} y={y - 50} width={BW} height={110} rx={30} fill="#fff" stroke={INK} strokeWidth={7} />
        <rect x={X0 + 10} y={y - 40} width={Math.max(0, (BW - 20) * (val / 100) * p)} height={90} rx={22} fill={color} />
        <text x={X0 + BW} y={y - 88} textAnchor="end" fontFamily={HEAD} fontWeight={800} fontSize={72} fill={color}>{Math.round(val * p)}%</text>
      </g>
    );
  };
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="hero_stove" x={540} y={900} w={700} rx={8} ry={-8 + Math.sin(t * 0.8) * 2} s={0.9 + 0.1 * eo(prog(t, a, a + 0.6))} o={eo(prog(t, a, a + 0.5)) * (1 - prog(t, tIndW - 0.3, tIndW + 0.2))} />
      <Page>
        <Bar y={880} p={pI} val={84} color={BLUE} label="INDUCTION" at={tIndW} />
        <Bar y={1260} p={pG} val={40} color={ORANGE} label="GAS" at={tCompared} />
        <g opacity={src}>
          <rect x={90} y={1500} width={900} height={190} rx={34} fill="#fff" stroke={DIM} strokeWidth={5} />
          <text x={540} y={1568} textAnchor="middle" fontFamily={BODY} fontWeight={700} fontSize={36} fill={INK}>SHARE OF ENERGY THAT REACHES THE COOKWARE</text>
          <text x={540} y={1626} textAnchor="middle" fontFamily={BODY} fontWeight={500} fontSize={30} fill={DIM}>US Dept. of Energy study (Berkeley Lab)</text>
          <text x={540} y={1666} textAnchor="middle" fontFamily={BODY} fontWeight={500} fontSize={26} fill={DIM}>energy used at the stove · about-values</text>
        </g>
      </Page>
      <HeadSeq t={t} items={[
        { text: "SO IT'S VERY EFFICIENT", from: a + 0.1, to: tOne - 0.1, top: 150, size: 76 },
        { text: "ONE US GOVERNMENT STUDY", from: tOne, to: tIndW - 0.1, top: 150, size: 70, color: BLUE },
        { text: "84% VS 40%", from: tIndW + 0.3, top: 150, size: 110 },
      ]} />
      {void nI}{void nG}{void tStudy}{void tNum}{void tForty}{void tGas}
    </Scene>
  );
};

/* ---------------- E: magnet test ---------------- */
const Magnet: React.FC<{ x: number; y: number; rot: number; k: number }> = ({ x, y, rot, k }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k})`}>
    <rect x={-52} y={-20} width={52} height={40} rx={8} fill={RED} stroke="#fff" strokeWidth={5} />
    <rect x={0} y={-20} width={52} height={40} rx={8} fill={BLUE} stroke="#fff" strokeWidth={5} />
  </g>
);
export const SMag: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.e;
  const tIron = w("p06s00", "Iron"), tResp = w("p06s00", "strongly"), tAl = w("p06s00", "Aluminium"), tCop = w("p06s00", "copper"), tSpec = w("p06s00", "special");
  const enter = eo(prog(t, a, a + 0.7));
  const g = cardGeo(540, 1010, 960);
  const ry = lerp(-12, -3, enter) + Math.sin(t * 0.8) * 1.6, rx = lerp(10, 5, enter) + Math.cos(t * 0.6) * 1.2;
  const snap = prog(t, tIron + 0.2, tIron + 0.7);
  const fall = prog(t, tAl + 0.3, tAl + 1.3);
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="magnet_pan" x={540} y={1010} w={960} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter}>
        <Ov>
          {snap > 0 && (
            <g opacity={snap}>
              <Magnet x={290} y={lerp(300, 610, eo(snap))} rot={0} k={1.4} />
              <TagI t={t} at={tIron + 0.7} x={290} y={820} tx={290} ty={650} text="MAGNET STICKS" k={g.k} color={GREEN} />
              <circle cx={290} cy={610} r={120 + 12 * Math.sin(t * 6)} fill="none" stroke={GREEN} strokeWidth={10} opacity={0.5} />
            </g>
          )}
          {prog(t, tAl - 0.1, tAl + 0.3) > 0 && (
            <g opacity={prog(t, tAl - 0.1, tAl + 0.3)}>
              <Magnet x={760 + fall * 40} y={lerp(560, 960, fall * fall)} rot={fall * 50} k={1.4} />
              <TagI t={t} at={tAl + 1.0} x={760} y={310} tx={760} ty={440} text="NO PULL" k={g.k} color={RED} />
            </g>
          )}
        </Ov>
      </Card>
      <HeadSeq t={t} items={[
        { text: "IRON AND STEEL: STRONG RESPONSE", from: tIron, to: tAl - 0.1, top: 130, size: 62, color: GREEN },
        { text: "ALUMINIUM AND COPPER: SPECIAL COOKWARE", from: tAl, top: 130, size: 58, color: RED },
      ]} />
      <Chip t={t} at={tResp} x={540} y={1640} text="MAGNETIC PANS WORK BEST" color={GREEN} fill size={40} to={tAl} />
      <Chip t={t} at={tSpec} x={540} y={1640} text="MADE FOR INDUCTION" color={BLUE} fill size={44} />
    </Scene>
  );
};

/* ---------------- F: lift the pan, heating stops ---------------- */
export const SLift: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.f;
  const tLift = w("p07s00", "Lift"), tStops = w("p07s00", "stops"), tNo = w("p07s00", "no"), tHeat = w("p07s00", "heat");
  const enter = eo(prog(t, a, a + 0.6));
  const lift = eo(prog(t, tLift, tLift + 1.2)) * 340;
  const heat = prog(t, a, a + 0.8) * (1 - prog(t, tLift + 0.2, tLift + 1.6));
  const pol = Math.sin(t * 7) >= 0 ? 1 : -1;
  const fieldK = 1 - 0.0 * prog(t, tLift, tLift + 1);
  const hy = 1470;
  return (
    <Scene t={t} a={a} b={b}>
      <Page>
        <g opacity={enter}>
          {/* hob */}
          <rect x={150} y={hy - 40} width={780} height={46} rx={14} fill="#1C2740" stroke={INK} strokeWidth={7} />
          <rect x={170} y={hy + 8} width={740} height={130} rx={18} fill="#2A3350" stroke={INK} strokeWidth={7} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <ellipse key={i} cx={540} cy={hy + 70} rx={80 + i * 42} ry={14 + i * 7} fill="none" stroke="#D97A33" strokeWidth={7} />)}
          <FieldArcs cx={540} cy={hy - 40} sx={1.0} sy={1.5} k={fieldK} phase={t * 0.35} pol={pol} w={8} n={5} />
          <Pan x={540} y={1130} heat={heat} s={1.3} lift={lift} />
          {/* heat meter */}
          <g transform="translate(130 760)">
            <rect x={-26} y={-150} width={52} height={300} rx={26} fill="#fff" stroke={INK} strokeWidth={7} />
            <rect x={-16} y={150 - 290 * heat} width={32} height={Math.max(0, 290 * heat)} rx={16} fill={RED} />
          </g>
        </g>
      </Page>
      <HeadSeq t={t} items={[
        { text: "LIFT THE PAN AWAY", from: tLift, to: tStops - 0.1, top: 140, size: 84 },
        { text: "THE HEATING STOPS", from: tStops, top: 140, size: 84, color: RED },
      ]} />
      <Chip t={t} at={a + 0.3} x={540} y={540} text="PAN HOT" color={RED} fill size={44} to={tLift + 0.6} />
      <Chip t={t} at={tHeat} x={540} y={540} text="NO PAN → NO HEAT" color={BLUE} fill size={44} />
      {void tNo}
    </Scene>
  );
};

/* ---------------- G: factories + foil seals ---------------- */
export const SFact: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.g;
  const tFact = w("p08s00", "factories"), tMelt = w("p08s00", "melt"), tSeal = w("p08s00", "seal"), tFoil = w("p08s00", "foil"), tCaps = w("p08s00", "caps");
  const enter = eo(prog(t, a, a + 0.6));
  const sw = eo(prog(t, tSeal - 0.2, tSeal + 0.5));
  const g = cardGeo(540, 1010, 900);
  const ry = lerp(14, 4, enter) + Math.sin(t * 0.8) * 1.6, rx = 7 + Math.cos(t * 0.6) * 1.2;
  return (
    <Scene t={t} a={a} b={b}>
      <Card src="furnace" x={540} y={1010} w={900} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter * (1 - sw)} z={1}>
        <Ov>
          <TagI t={t} at={tFact} x={250} y={150} tx={330} ty={470} text="INDUCTION FURNACE" k={g.k} color={INK} />
          <TagI t={t} at={tMelt} x={760} y={150} tx={560} ty={250} text="MELTING METAL" k={g.k} color={RED} />
          {[0, 1, 2, 3, 4].map((i) => {
            const u = ((t * 0.5) + i / 5) % 1;
            return <path key={i} d={`M ${400 + i * 55} ${230 - u * 120} q 14 -24 0 -48 t 0 -48`} fill="none" stroke={ORANGE} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(u * Math.PI) * 0.8} />;
          })}
        </Ov>
      </Card>
      {sw > 0 && (
        <Card src="bottle_seal" x={540} y={1010} w={900} rx={7} ry={-6 + Math.sin(t * 0.8)} s={lerp(0.9, 1, sw)} o={sw} z={2}>
          <Ov>
            <circle cx={330} cy={680} r={150 + 12 * Math.sin(t * 5)} fill="none" stroke={ORANGE} strokeWidth={14} opacity={0.7} />
            <circle cx={330} cy={680} r={130} fill={ORANGE} opacity={0.18 + 0.1 * Math.sin(t * 5)} />
            <TagI t={t} at={tFoil} x={400} y={380} tx={330} ty={640} text="FOIL SEAL" k={g.k} color={ORANGE} />
          </Ov>
        </Card>
      )}
      <HeadSeq t={t} items={[
        { text: "SAME PRINCIPLE IN FACTORIES", from: a + 0.1, to: tMelt - 0.1, top: 130, size: 62 },
        { text: "TO MELT METAL", from: tMelt, to: tSeal - 0.1, top: 130, size: 84, color: RED },
        { text: "AND SEAL FOIL ON BOTTLE CAPS", from: tSeal, top: 130, size: 62, color: ORANGE },
      ]} />
      {void tCaps}
    </Scene>
  );
};

/* ---------------- H: recap + follow card ---------------- */
export const SRecap: React.FC<{ t: number }> = ({ t }) => {
  const [a] = SC.h;
  const tCoil = w("p09s00", "coil"), tDrives = w("p09s00", "drives"), tTurn = w("p09s00", "turn");
  const tEnd = VOICE_END + 0.25, tThat = L0("p09s01");
  const fade = eo(prog(t, tEnd, tEnd + 0.5));
  const tiles = [
    { src: "coil_hob", x: 270, y: 720, at: tCoil, label: "COIL → FIELD", color: BLUE, n: "1", w: 460 },
    { src: "pan_base", x: 810, y: 720, at: tDrives, label: "FIELD → CURRENTS", color: ORANGE, n: "2", w: 460 },
    { src: "thermal_hob", x: 540, y: 1290, at: tTurn, label: "CURRENTS → HEAT", color: RED, n: "3", w: 560 },
  ];
  return (
    <Scene t={t} a={a} b={END}>
      <div style={{ opacity: 1 - fade, transform: `scale(${1 - 0.1 * fade})`, transformOrigin: "50% 40%" }}>
        {tiles.map((q, i) => {
          const p = back(prog(t, q.at, q.at + 0.4));
          return (
            <div key={i} style={{ opacity: clamp(prog(t, q.at, q.at + 0.15)) }}>
              <Card src={q.src} x={q.x} y={q.y} w={q.w} rx={5} ry={i === 1 ? -7 : 7} s={0.7 + 0.3 * p} r={36} />
              <div style={{ position: "absolute", left: q.x - q.w / 2, top: q.y + q.w / 2 - 30, width: q.w, textAlign: "center", transform: `scale(${p})`, fontFamily: HEAD, fontWeight: 800, fontSize: i < 2 ? 30 : 34, color: "#fff", background: q.color, borderRadius: 18, padding: "10px 0" }}>{q.label}</div>
              <div style={{ position: "absolute", left: q.x - q.w / 2 + 12, top: q.y - q.w / 2 + 12, width: 62, height: 62, borderRadius: 31, background: INK, color: "#fff", fontFamily: HEAD, fontWeight: 800, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${p})` }}>{q.n}</div>
            </div>
          );
        })}
        <Page>
          <g opacity={prog(t, tDrives, tDrives + 0.3)}><Arrow x1={510} y1={720} x2={570} y2={720} p={prog(t, tDrives - 0.1, tDrives + 0.3)} color={INK} /></g>
          <g opacity={prog(t, tTurn, tTurn + 0.3)}><Arrow x1={780} y1={980} x2={700} y2={1040} p={prog(t, tTurn - 0.1, tTurn + 0.3)} color={INK} /></g>
        </Page>
      </div>
      <HeadSeq t={t} items={[
        { text: "THE WHOLE IDEA", from: a + 0.2, to: tThat - 0.1, top: 130, size: 84 },
        { text: "THAT'S INDUCTION COOKING", from: tThat, to: tEnd - 0.1, top: 130, size: 66, color: RED },
      ]} />
      {t >= tEnd - 0.1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 740, textAlign: "center", opacity: fade, transform: `scale(${0.85 + 0.15 * back(prog(t, tEnd, tEnd + 0.4))})` }}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 112, color: INK, lineHeight: 1.05 }}>FOLLOW<br />FOR MORE</div>
          <div style={{ marginTop: 50, display: "inline-block", fontFamily: HEAD, fontWeight: 800, fontSize: 80, color: "#fff", background: BLUE, borderRadius: 36, padding: "10px 56px", boxShadow: "0 18px 40px rgba(31,93,255,0.35)" }}>Easy Go</div>
        </div>
      )}
    </Scene>
  );
};
