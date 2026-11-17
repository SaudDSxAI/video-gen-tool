import React from "react";
import { Arrow, BLUE, Battery, Card, Chip, GREEN, HeadSeq, INK, ORANGE, Ov, Page, RED, Scene, TagI, DIM, cardGeo, eo, lerp, prog, back, clamp } from "./Parts";
import { END, SC, VOICE_END, w } from "./common";
import { BODY, HEAD } from "./fonts";

/* ---------------- S6: position matters; misaligned = less energy; Qi2 magnets keep alignment ---------------- */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s6;
  const tPos = w("p05s00", "positioning");
  const tMis = w("p05s01", "misaligned"), tLess = w("p05s01", "less");
  const tQi = w("p05s02", "Qi2"), tMagnets = w("p05s02", "magnets"), tKeep = w("p05s02", "keep"), tAligned = w("p05s02", "aligned");
  const enter = eo(prog(t, a, a + 0.7));
  const g = cardGeo(540, 950, 900);
  const ry = lerp(-14, 4, enter) + Math.sin(t * 0.8) * 2, rx = 8 + Math.cos(t * 0.6) * 1.2;
  const inB = eo(prog(t, tQi - 0.2, tQi + 0.4));
  const wob = Math.sin((t - tMis) * 6) * 18 * prog(t, tMis, tMis + 0.4) * (1 - prog(t, tLess + 1.2, tLess + 1.6));
  const snapP = prog(t, tKeep, tKeep + 0.7);
  const bounce = t > tKeep && t < tKeep + 0.5 ? 1 + 0.035 * Math.sin(prog(t, tKeep, tKeep + 0.5) * Math.PI) : 1;
  const qiP = back(prog(t, tQi, tQi + 0.35));
  const weak = prog(t, tLess - 0.1, tLess + 0.3);
  const good = prog(t, tKeep, tKeep + 0.6);
  return (
    <Scene t={t} a={a} b={b}>
      {inB < 0.99 && (
        <Card src="misaligned" x={540} y={950} w={900} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter * (1 - inB)}>
          <Ov>
            <ellipse cx={640} cy={565} rx={170} ry={165} fill="none" stroke={ORANGE} strokeWidth={12} strokeDasharray="26 16" opacity={prog(t, tPos, tPos + 0.3)} />
            <ellipse cx={255 + wob} cy={545} rx={150} ry={150} fill="none" stroke={BLUE} strokeWidth={12} strokeDasharray="26 16" opacity={prog(t, tPos, tPos + 0.3)} />
            {t > tMis && (
              <g opacity={prog(t, tMis, tMis + 0.4)}>
                <line x1={410 + wob} y1={555} x2={470} y2={565} stroke={RED} strokeWidth={10} strokeLinecap="round" />
                <circle cx={440 + wob / 2} cy={560} r={20} fill={RED} />
              </g>
            )}
            <TagI t={t} at={tPos} x={730} y={170} tx={700} ty={450} text="CHARGER COIL" k={g.k} color={ORANGE} />
            <TagI t={t} at={tPos + 0.2} x={250} y={880} tx={255} ty={620} text="PHONE COIL" k={g.k} color={BLUE} />
          </Ov>
        </Card>
      )}
      {inB > 0.01 && (
        <Card src="magnet_snap" x={540} y={950} w={900} rx={rx} ry={-ry} s={bounce * lerp(0.92, 1, inB)} o={inB}>
          <Ov>
            <ellipse cx={520} cy={655} rx={225 + snapP * 40} ry={98 + snapP * 22} fill="none" stroke={ORANGE} strokeWidth={14 * (1 - snapP) + 2} opacity={snapP > 0 ? 1 - snapP : 0} />
            <ellipse cx={520} cy={658} rx={222} ry={94} fill="none" stroke={BLUE} strokeWidth={8} strokeDasharray="22 14" opacity={prog(t, tMagnets, tMagnets + 0.3) * (0.55 + 0.45 * Math.sin(t * 6))} />
            <TagI t={t} at={tMagnets} x={800} y={870} tx={650} ty={720} text="MAGNET RING" k={g.k} color={BLUE} />
          </Ov>
        </Card>
      )}
      <HeadSeq t={t} items={[
        { text: "POSITION MATTERS", from: a + 0.25, to: tMis - 0.1, top: 130, size: 80 },
        { text: "MISALIGNED COILS: LESS ENERGY", from: tMis, to: tQi - 0.05, top: 130, size: 62, color: RED },
        { text: "MAGNETS KEEP IT ALIGNED", from: tMagnets, top: 330, size: 58, color: BLUE },
      ]} />
      {t >= tQi - 0.05 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", transform: `scale(${qiP})`, opacity: clamp(qiP) }}>
          <span style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 150, color: "#fff", background: BLUE, borderRadius: 40, padding: "4px 54px", display: "inline-block", boxShadow: "0 18px 40px rgba(31,93,255,0.35)" }}>Qi2</span>
        </div>
      )}
      <Page>
        <g opacity={weak * (1 - inB)}>
          <Battery x={540} y={1650} w={300} fill={0.12} color={RED} bolt={false} />
        </g>
        <g opacity={good}>
          <Battery x={540} y={1650} w={300} fill={lerp(0.2, 0.92, good)} color={GREEN} />
        </g>
      </Page>
      <Chip t={t} at={tLess} x={540} y={1780} text="LESS ENERGY TRANSFERRED" color={RED} fill size={34} to={tQi} />
      <Chip t={t} at={tAligned} x={540} y={1780} text="ALIGNED. STRONG." color={GREEN} fill size={36} />
    </Scene>
  );
};

/* ---------------- S7: some energy is lost as heat; warmer than a cable ---------------- */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = SC.s7;
  const tSome = w("p06s00", "Some"), tLost = w("p06s00", "lost"), tHeat = w("p06s00", "heat"), tWarmer = w("p06s00", "warmer"), tCable = w("p06s00", "cable");
  const enter = eo(prog(t, a, a + 0.7));
  const toB = eo(prog(t, tWarmer - 0.3, tWarmer + 0.3));
  const ry = lerp(14, -4, enter) + Math.sin(t * 0.8) * 2, rx = 6 + Math.cos(t * 0.6) * 1.2;
  const pulse = 0.5 + 0.5 * Math.sin((t - tLost) * 4);
  const bars = eo(prog(t, tWarmer, tWarmer + 0.9));
  const wob = (i: number) => Math.sin(t * 3 + i) * 12;
  return (
    <Scene t={t} a={a} b={b}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: prog(t, tLost - 0.2, tLost + 0.6) * (1 - toB) * (0.35 + 0.25 * pulse), background: "radial-gradient(ellipse 60% 30% at 50% 52%, rgba(255,70,30,0.55) 0%, rgba(255,70,30,0) 70%)" }} />
      <Card src="thermal" x={540} y={960} w={900} rx={rx} ry={ry} s={lerp(0.82, 1, enter)} o={enter * (1 - toB)}>
        <Ov>
          {[0, 1, 2, 3, 4].map((i) => {
            const u = (((t - tLost) * 0.5 + i / 5) % 1);
            const x0 = 130 + i * 190;
            return t > tLost ? <path key={i} d={`M ${x0 + wob(i)} ${180 - u * 130} q 22 -34 0 -68 q -22 -34 0 -68`} stroke={RED} strokeWidth={12} fill="none" strokeLinecap="round" opacity={Math.sin(u * Math.PI) * 0.9} /> : null;
          })}
          <TagI t={t} at={tLost} x={260} y={900} tx={310} ty={560} text="LOST ENERGY" k={0.8789} color={RED} />
        </Ov>
      </Card>
      {toB > 0.01 && (
        <div style={{ opacity: toB }}>
          <Card src="cable_phone" x={290} y={700} w={440} rx={4} ry={8} o={1} r={36} />
          <Card src="hero_pad" x={790} y={700} w={440} rx={4} ry={-8} o={1} r={36} />
          <Page>
            <text x={290} y={975} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={46} fill={INK}>CABLE</text>
            <text x={790} y={975} textAnchor="middle" fontFamily={HEAD} fontWeight={800} fontSize={46} fill={INK}>WIRELESS</text>
            <text x={90} y={1130} fontFamily={BODY} fontWeight={700} fontSize={42} fill={DIM}>PHONE WARMTH</text>
            <rect x={90} y={1165} width={900} height={70} rx={35} fill="#fff" stroke={INK} strokeWidth={5} />
            <rect x={96} y={1171} width={880 * 0.3 * bars} height={58} rx={29} fill={GREEN} />
            <rect x={90} y={1265} width={900} height={70} rx={35} fill="#fff" stroke={INK} strokeWidth={5} />
            <rect x={96} y={1271} width={880 * 0.72 * bars} height={58} rx={29} fill={RED} />
          </Page>
          <Chip t={t} at={tWarmer + 0.3} x={820} y={1300} text="WARMER" color={RED} fill size={32} />
          <Chip t={t} at={tCable} x={300} y={1520} text="CABLE: COOLER" color={GREEN} fill size={34} />
        </div>
      )}
      <HeadSeq t={t} items={[
        { text: "SOME ENERGY IS LOST", from: tSome, to: tHeat - 0.1, top: 130, size: 74 },
        { text: "LOST AS HEAT", from: tHeat, to: tWarmer - 0.2, top: 130, size: 90, color: RED },
        { text: "WARMER THAN A CABLE", from: tWarmer, top: 130, size: 70, color: RED },
      ]} />
    </Scene>
  );
};

/* ---------------- S8: recap + follow card after the voice ends ---------------- */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const [a] = SC.s8;
  const tElec = w("p07s00", "electricity"), tMag = w("p07s00", "magnetic"), tBack = w("p07s00", "back");
  const tEnd = VOICE_END + 0.25;
  const fade = eo(prog(t, tEnd, tEnd + 0.5));
  const tiles: { src: string; x: number; y: number; at: number; label: string; color: string; n: string; w: number }[] = [
    { src: "hero_pad", x: 285, y: 700, at: tElec, label: "ELECTRICITY", color: ORANGE, n: "1", w: 400 },
    { src: "pad_cutaway", x: 795, y: 700, at: tMag, label: "MAGNETIC FIELD", color: BLUE, n: "2", w: 400 },
    { src: "phone_inside", x: 540, y: 1250, at: tBack, label: "BACK TO ELECTRICITY", color: GREEN, n: "3", w: 520 },
  ];
  return (
    <Scene t={t} a={a} b={END}>
      <div style={{ opacity: 1 - fade, transform: `scale(${1 - 0.1 * fade})`, transformOrigin: "50% 40%" }}>
        {tiles.map((q, i) => {
          const p = back(prog(t, q.at, q.at + 0.4));
          return (
            <div key={i} style={{ opacity: clamp(prog(t, q.at, q.at + 0.15)) }}>
              <Card src={q.src} x={q.x} y={q.y} w={q.w} rx={5} ry={i === 1 ? -7 : 7} s={0.7 + 0.3 * p} r={36} />
              <div style={{ position: "absolute", left: q.x - q.w / 2, top: q.y + q.w / 2 - 30, width: q.w, textAlign: "center", transform: `scale(${p})`, fontFamily: HEAD, fontWeight: 800, fontSize: 31, color: "#fff", background: q.color, borderRadius: 18, padding: "10px 0" }}>{q.label}</div>
              <div style={{ position: "absolute", left: q.x - q.w / 2 + 12, top: q.y - q.w / 2 + 12, width: 62, height: 62, borderRadius: 31, background: INK, color: "#fff", fontFamily: HEAD, fontWeight: 800, fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${p})` }}>{q.n}</div>
            </div>
          );
        })}
        <Page>
          <g opacity={prog(t, tMag, tMag + 0.3)}><Arrow x1={505} y1={700} x2={575} y2={700} p={prog(t, tMag - 0.1, tMag + 0.3)} color={INK} /></g>
          <g opacity={prog(t, tBack, tBack + 0.3)}><Arrow x1={760} y1={930} x2={680} y2={1010} p={prog(t, tBack - 0.1, tBack + 0.3)} color={INK} /></g>
        </Page>
      </div>
      <HeadSeq t={t} items={[{ text: "THE WHOLE TRICK", from: a + 0.2, to: tEnd - 0.1, top: 130, size: 84 }]} />
      {t >= tEnd - 0.1 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 740, textAlign: "center", opacity: fade, transform: `scale(${0.85 + 0.15 * back(prog(t, tEnd, tEnd + 0.4))})` }}>
          <div style={{ fontFamily: HEAD, fontWeight: 800, fontSize: 112, color: INK, lineHeight: 1.05 }}>FOLLOW<br />FOR MORE</div>
          <div style={{ marginTop: 50, display: "inline-block", fontFamily: HEAD, fontWeight: 800, fontSize: 80, color: "#fff", background: BLUE, borderRadius: 36, padding: "10px 56px", boxShadow: "0 18px 40px rgba(31,93,255,0.35)" }}>Easy Go</div>
        </div>
      )}
    </Scene>
  );
};
