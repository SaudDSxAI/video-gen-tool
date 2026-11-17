import React from "react";
import { BG, BG2, COPPER, DIM, FIELD, GLOW, INK, NORTH, SOUTH, TOTAL, FPS, clamp, eb, eo, lerp, prog, w, ws } from "./common";
import { Big, CoilBack, CoilFront, Dial, FILL, Lamp, Magnet, Mono, Pic, Pt, Scene, route } from "./Parts";
import { Circuit, GenIcon, Pop, RigView, SpinView, Turbine, integ, makeRig, track } from "./Rig";
import { DEMO_FROM } from "./Demo";
import { JM, SG } from "./fonts";

const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => <svg width={1080} height={1920} style={{ ...FILL, opacity: o }}>{children}</svg>;
const END = TOTAL / FPS;
const TAU = Math.PI * 2;

/* ---- scene windows (seconds) ---- */
export const T = {
  s1: [0, DEMO_FROM + 0.1],
  s7: [ws("p7a", "This") - 0.35, ws("p8a", "The") - 0.3],
  s8: [ws("p8a", "The") - 0.3, ws("p9a", "How") - 0.3],
  s9: [ws("p9a", "How") - 0.3, ws("p10a", "Push") - 0.3],
  s10: [ws("p10a", "Push") - 0.3, ws("p11b", "Some") - 0.3],
  s11: [ws("p11b", "Some") - 0.3, ws("p12a", "So") - 0.3],
  s12: [ws("p12a", "So") - 0.3, ws("p13a", "Falling") - 0.3],
  s13: [ws("p13a", "Falling") - 0.3, ws("p14a", "The") - 0.3],
  s14: [ws("p14a", "The") - 0.3, ws("p15a", "A") - 0.3],
  s15: [ws("p15a", "A") - 0.3, ws("p16a", "Solar") - 0.3],
  s16: [ws("p16a", "Solar") - 0.3, ws("p17a", "A") - 0.3],
  s17: [ws("p17a", "A") - 0.3, END],
} as const;

/* =========================================================================================
   S1  hook: lit city, generator, then the three ingredients
   ========================================================================================= */
const BLD: [number, number, number][] = [[50, 120, 330], [180, 90, 230], [280, 140, 420], [440, 100, 280], [550, 130, 380], [690, 100, 250], [800, 140, 340], [950, 80, 220]];
const WINS = (() => {
  const a: { x: number; y: number; d: number }[] = []; let k = 0;
  BLD.forEach(([x, bw, bh]) => {
    const cols = Math.floor((bw - 24) / 30), rows = Math.floor((bh - 40) / 46);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { a.push({ x: x + 14 + c * 30, y: 1620 - bh + 20 + r * 46, d: ((k * 7919) % 97) / 97 * 1.5 }); k++; }
  });
  return a;
})();
const City: React.FC<{ t: number; at: number }> = ({ t, at }) => (
  <g>
    {BLD.map(([x, bw, bh], i) => <rect key={i} x={x} y={1620 - bh} width={bw} height={bh} fill={BG2} stroke={INK} strokeWidth={4} strokeOpacity={0.7} />)}
    <line x1={0} y1={1620} x2={1080} y2={1620} stroke={INK} strokeWidth={5} strokeOpacity={0.8} />
    {WINS.map((k, i) => { const l = prog(t, at + k.d, at + k.d + 0.2); return <rect key={i} x={k.x} y={k.y} width={18} height={28} rx={3} fill={GLOW} opacity={0.12 + 0.88 * l} />; })}
  </g>
);
const Arrows: React.FC<{ cx: number; cy: number; t: number }> = ({ cx, cy, t }) => {
  const dx = 34 * Math.sin(t * 5);
  return (
    <g transform={`translate(${cx + dx} ${cy})`} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
      <path d="M -130 0 H 130" /><path d="M -92 -38 L -130 0 L -92 38" /><path d="M 92 -38 L 130 0 L 92 38" />
    </g>
  );
};
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const lit = w("p1a", "electricity"), genAt = w("p1a", "generators"), cut = w("p1b", "magnet") - 0.05;
  const gp = t >= genAt ? eb(prog(t, genAt, genAt + 0.4)) : 0;
  const ic = [w("p1b", "magnet"), w("p1b", "coil"), w("p1b", "motion")];
  return (
    <Scene t={t} from={T.s1[0]} to={T.s1[1]}>
      <Svg o={1 - prog(t, cut, cut + 0.25)}>
        <City t={t} at={lit} />
        {gp > 0 && <g opacity={clamp(gp)} transform={`translate(540 790) scale(${0.85 + 0.15 * gp}) translate(-540 -790)`}><GenIcon cx={540} cy={790} r={230} ang={t * 240} glow={1} /></g>}
      </Svg>
      <Svg>
        <Pop t={t} at={ic[0]}><Magnet cx={300} cy={700} w={300} h={110} showField={false} /></Pop>
        <Pop t={t} at={ic[1]}><CoilBack cx={300} cy={1010} len={260} ry={90} n={7} /><CoilFront cx={300} cy={1010} len={260} ry={90} n={7} /></Pop>
        <Pop t={t} at={ic[2]}><Arrows cx={300} cy={1320} t={t} /></Pop>
      </Svg>
      <Big t={t} at={0.1} y={170} text={"HOW IS\nELECTRICITY\nMADE?"} size={108} out={w("p1b", "And") - 0.2} />
      <Big t={t} at={w("p1b", "simple")} y={170} text={"ONE SIMPLE\nTRICK"} size={112} color={GLOW} />
      <Big t={t} at={ic[0]} x={500} w={540} align="left" y={645} text="MAGNET" size={96} />
      <Big t={t} at={ic[1]} x={500} w={540} align="left" y={955} text="COIL" size={96} />
      <Big t={t} at={ic[2]} x={500} w={540} align="left" y={1265} text="MOTION" size={96} color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S7  Faraday, 1831, and the law
   ========================================================================================= */
const rig7 = makeRig({ m: (t) => 540 + 320 * Math.sin(TAU * 0.5 * t), gain: () => 0.28, from: T.s7[0], to: T.s7[1] });
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const law = w("p7b", "induction");
  const rows: [number, string, string, string][] = [
    [w("p7c", "magnetic"), "Φ", FIELD, "field through the coil"],
    [w("p7c", "changes"), "ΔΦ/Δt", GLOW, "how fast it changes"],
    [w("p7c", "voltage"), "ε", COPPER, "voltage in the wire"],
    [w("p7c", "wire"), "N", INK, "turns of wire"],
  ];
  const fHi = prog(t, w("p7c", "voltage"), w("p7c", "voltage") + 0.3);
  return (
    <Scene t={t} from={T.s7[0]} to={T.s7[1]}>
      <RigView rig={rig7} t={t} x={205} y={598} s={0.62} dialLabel="meter" />
      <Mono t={t} at={ws("p7a", "This") - 0.1} x={0} y={210} w={1080} size={44} text="discovered by" out={ws("p7b", "It") - 0.15} />
      <Big t={t} at={w("p7a", "Michael")} y={290} text="MICHAEL FARADAY" size={96} out={ws("p7b", "It") - 0.15} />
      <Big t={t} at={w("p7a", "1831")} y={420} text="1831" size={270} color={GLOW} out={ws("p7b", "It") - 0.15} />
      <Big t={t} at={w("p7b", "Faraday's")} y={170} text={"FARADAY'S LAW\nOF INDUCTION"} size={92} />
      {t >= law && (
        <div style={{ position: "absolute", left: 0, top: 430, width: 1080, textAlign: "center", fontFamily: JM, fontWeight: 700, fontSize: 112, color: INK, opacity: eo(prog(t, law, law + 0.3)), transform: `translateY(${(1 - eo(prog(t, law, law + 0.3))) * 26}px)` }}>
          <span style={{ color: lerpCol(fHi) }}>ε</span> = -N·<span style={{ color: prog(t, rows[1][0], rows[1][0] + 0.3) > 0 ? GLOW : INK }}>ΔΦ/Δt</span>
        </div>
      )}
      {rows.map(([at, sym, col, txt], i) => (
        <div key={i} style={{ position: "absolute", left: 90, top: 600 + i * 66, width: 900, opacity: eo(prog(t, at, at + 0.3)), fontFamily: JM, fontWeight: 700, fontSize: 40, color: DIM, whiteSpace: "pre" }}>
          <span style={{ color: col, display: "inline-block", width: 190, fontSize: 52 }}>{sym}</span>{txt}
        </div>
      ))}
    </Scene>
  );
};
const lerpCol = (p: number) => (p > 0.01 ? COPPER : INK);

/* =========================================================================================
   S8  tiny (hand) vs far more (big generator)
   ========================================================================================= */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const tiny = w("p8a", "tiny"), sens = w("p8a", "sensitive"), big = w("p8b", "Big"), far = w("p8b", "far");
  const hand = 0.1 * Math.sin(TAU * 0.9 * t);
  const gen = 0.92 * Math.sin(TAU * 0.7 * t);
  const mx = 250 + 70 * Math.sin(TAU * 0.9 * t);
  const zoom = prog(t, sens, sens + 0.3);
  return (
    <Scene t={t} from={T.s8[0]} to={T.s8[1]}>
      <Svg>
        <Pop t={t} at={T.s8[0] + 0.2}>
          <CoilBack cx={250} cy={560} len={200} ry={72} n={6} />
          <Magnet cx={mx} cy={560} w={170} h={64} showField={false} label={false} />
          <CoilFront cx={250} cy={560} len={200} ry={72} n={6} />
          <Dial cx={770} cy={560} r={150} v={hand} />
          {zoom > 0 && <circle cx={770} cy={560} r={190} fill="none" stroke={GLOW} strokeWidth={8} strokeDasharray="22 14" opacity={zoom} />}
        </Pop>
        <Pop t={t} at={big}>
          <GenIcon cx={250} cy={1230} r={150} ang={t * 250} glow={1} />
          <Dial cx={770} cy={1230} r={190} v={gen} label="meter" />
        </Pop>
      </Svg>
      <Big t={t} at={tiny} y={190} text="TINY" size={130} color={GLOW} />
      <Mono t={t} at={T.s8[0] + 0.3} x={60} y={680} w={400} text="hand-moved magnet" size={32} />
      <Mono t={t} at={sens} x={560} y={780} w={420} size={32} text="sensitive meter" color={GLOW} />
      <Big t={t} at={far} y={790} text="FAR MORE" size={140} color={GLOW} />
      <Mono t={t} at={big} x={30} y={1410} w={440} text="big generator" size={32} />
    </Scene>
  );
};

/* =========================================================================================
   S9  four ways to a bigger voltage
   ========================================================================================= */
const F9 = {
  spd: [ws("p9b", "Move"), ws("p9b", "and"), ws("p9c", "Use")],
  str: [ws("p9c", "stronger"), ws("p9c", "and"), ws("p9d", "Add")],
};
const freq9 = (t: number) => track(t, 0.5, [{ a: F9.spd[0], b: F9.spd[1], to: 1.4 }, { a: F9.spd[2] - 0.3, b: F9.spd[2], to: 0.5 }]);
const str9 = (t: number) => track(t, 1, [{ a: F9.str[0], b: F9.str[1], to: 2.0 }, { a: F9.str[2] - 0.3, b: F9.str[2], to: 1 }]);
const loops9 = (t: number) => track(t, 6, [{ a: ws("p9d", "more"), b: ws("p9d", "wire") + 0.2, to: 13 }, { a: ws("p9e", "A") - 0.3, b: ws("p9e", "A"), to: 6 }]);
const ry9 = (t: number) => track(t, 112, [{ a: ws("p9e", "bigger"), b: ws("p9e", "coil") + 0.3, to: 175 }]);
const phi9 = integ((t) => TAU * freq9(t), T.s9[0] - 0.2, T.s9[1] + 0.5);
const rig9 = makeRig({
  m: (t) => 540 - 250 * Math.cos(phi9(t)),
  gain: (t) => 0.09 * str9(t) * (loops9(t) / 6) * Math.pow(ry9(t) / 112, 2),
  from: T.s9[0], to: T.s9[1],
});
export const S9: React.FC<{ t: number }> = ({ t }) => {
  const up = (a: number) => <Big t={t} at={a} y={290} text="= BIGGER" size={110} color={GLOW} out={undefined} />;
  void up;
  const ks: [number, number, string, number][] = [
    [w("p9a", "How"), ws("p9b", "Move") - 0.2, "VOLTAGE?", 0],
    [w("p9b", "Move"), F9.spd[2] - 0.3, "MOVE FASTER", 0],
    [w("p9c", "Use"), ws("p9d", "Add") - 0.3, "STRONGER\nMAGNET", 0],
    [w("p9d", "Add"), ws("p9e", "A") - 0.3, "MORE TURNS\nOF WIRE", 0],
    [w("p9e", "A"), T.s9[1], "BIGGER COIL", 0],
  ];
  const bigger = [w("p9b", "bigger"), w("p9c", "bigger"), w("p9d", "bigger"), w("p9e", "helps")];
  const outs = [ks[2][0] - 0.05, ks[3][0] - 0.05, ks[4][0] - 0.05, T.s9[1]];
  return (
    <Scene t={t} from={T.s9[0]} to={T.s9[1]}>
      <RigView rig={rig9} t={t} loops={loops9(t)} ry={ry9(t)} strength={str9(t)} mh={100 + 28 * (str9(t) - 1)} dialLabel="voltage" />
      {ks.map(([a, o, txt], i) => <Big key={i} t={t} at={a} y={i === 2 || i === 3 ? 90 : 150} text={txt} size={i === 0 ? 130 : 104} color={i === 0 ? GLOW : INK} out={o} />)}
      {bigger.map((a, i) => <Big key={"b" + i} t={t} at={a} y={i === 1 || i === 2 ? 330 : 300} text="BIGGER" size={110} color={GLOW} out={outs[i]} />)}
    </Scene>
  );
};

/* =========================================================================================
   S10  push in/out flips the direction; back-and-forth is slow; so spin it; that is a generator
   ========================================================================================= */
const m10 = (t: number) =>
  track(t, 150, [
    { a: ws("p10a", "Push") + 0.1, b: ws("p10a", "in,") + 0.1, to: 540 },
    { a: ws("p10a", "then") - 0.1, b: ws("p10a", "and") + 0.0, to: 150 },
    { a: ws("p10a", "the", 1) + 0.0, b: ws("p10a", "changes") + 0.4, to: 540 },
    { a: ws("p10a", "each") - 0.1, b: ws("p10a", "time") + 0.7, to: 150 },
    { a: ws("p10b", "Going") + 0.2, b: ws("p10b", "slow") + 0.0, to: 540 },
    { a: ws("p10b", "slow") + 0.2, b: ws("p10c", "So") + 0.1, to: 150 },
  ]);
const rig10 = makeRig({ m: m10, from: T.s10[0], to: ws("p10c", "So") + 0.6 });
const SP = { a: ws("p10c", "spinning") - 0.8, b: ws("p10c", "instead") + 0.6 };
const omega10 = (t: number) => track(t, 0, [{ a: SP.a, b: SP.b, to: 1.1 }]);
const ang10 = integ((t) => 360 * omega10(t), T.s10[0], T.s10[1] + 0.5);
const need10 = (t: number) => 0.92 * (omega10(t) / 1.1) * Math.sin((ang10(t) * Math.PI) / 180);
const cum10 = integ(need10, T.s10[0], T.s10[1] + 0.5);
export const S10: React.FC<{ t: number }> = ({ t }) => {
  const swap = prog(t, SP.a - 0.2, SP.a + 0.3);
  const hp = prog(t, ws("p11a", "machine") - 0.1, ws("p11a", "machine") + 0.3);
  return (
    <Scene t={t} from={T.s10[0]} to={T.s10[1]}>
      {swap < 1 && <RigView rig={rig10} t={t} opacity={1 - swap} />}
      {swap > 0 && <SpinView t={t} ang={ang10(t)} nd={need10(t)} cum={cum10(t)} opacity={swap} />}
      {hp > 0 && (
        <Svg o={hp}><rect x={250} y={470} width={580} height={480} rx={44} fill="none" stroke={INK} strokeWidth={7} strokeDasharray="26 16" strokeOpacity={0.9} /></Svg>
      )}
      <Big t={t} at={w("p10a", "Push")} y={150} text="IN" size={150} out={ws("p10a", "then") - 0.2} />
      <Big t={t} at={w("p10a", "then")} y={150} text="OUT" size={150} out={w("p10a", "direction") - 0.05} color={NORTH} />
      <Big t={t} at={w("p10a", "direction")} y={110} text={"DIRECTION\nCHANGES"} size={110} color={GLOW} out={ws("p10b", "Going") - 0.2} />
      <Big t={t} at={w("p10b", "Going")} y={110} text={"BACK AND\nFORTH"} size={110} out={w("p10b", "slow") - 0.05} />
      <Big t={t} at={w("p10b", "slow")} y={110} text="SLOW" size={170} color={NORTH} out={w("p10c", "So") - 0.05} />
      <Big t={t} at={w("p10c", "keep")} y={150} text="KEEP IT" size={120} out={w("p10c", "spinning") - 0.05} />
      <Big t={t} at={w("p10c", "spinning")} y={150} text="SPINNING" size={140} color={GLOW} out={w("p11a", "machine") - 0.05} />
      <Big t={t} at={w("p11a", "generator")} y={290} text="GENERATOR" size={140} color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S11  two kinds of generator
   ========================================================================================= */
const A0 = w("p11b", "Some"), B0 = w("p11c", "Many");
const phiA = (t: number) => TAU * 0.75 * (t - A0);
const phiB = (t: number) => TAU * 0.75 * (t - B0);
const needA = (t: number) => 0.9 * Math.sin(phiA(t));
const needB = (t: number) => 0.9 * Math.sin(phiB(t));
const cumA = integ(needA, T.s11[0], T.s11[1] + 0.5);
const cumB = integ(needB, T.s11[0], T.s11[1] + 0.5);
const Flow: React.FC<{ a: Pt; b: Pt; cum: number; nd: number }> = ({ a, b, cum, nd }) => {
  const r = route([a, b]);
  const o = clamp(Math.abs(nd) * 7);
  return (
    <g>
      <path d={r.d} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />
      <g opacity={o}>{Array.from({ length: Math.floor(r.total / 56) }).map((_, i) => { const p = r.at(i * 56 + cum * 380); return <g key={i}><circle cx={p[0]} cy={p[1]} r={18} fill={GLOW} opacity={0.28} /><circle cx={p[0]} cy={p[1]} r={9} fill={GLOW} /></g>; })}</g>
    </g>
  );
};
export const S11: React.FC<{ t: number }> = ({ t }) => {
  const ycA = 560, ycB = 1260;
  const phi = phiA(t), hw = 120 * Math.abs(Math.sin(phi));
  const ndA = needA(t), ndB = needB(t);
  const ang = (phiB(t) * 180) / Math.PI;
  const pa = clamp(prog(t, A0, A0 + 0.35)), pb = clamp(prog(t, B0, B0 + 0.35));
  return (
    <Scene t={t} from={T.s11[0]} to={T.s11[1]}>
      <Svg o={pa}>
        {/* A: coil spins inside a fixed magnetic field */}
        <rect x={120} y={ycA - 150} width={80} height={300} rx={8} fill={NORTH} /><text x={160} y={ycA + 18} textAnchor="middle" fontFamily={SG} fontWeight={700} fontSize={56} fill="#fff">N</text>
        <rect x={460} y={ycA - 150} width={80} height={300} rx={8} fill={SOUTH} /><text x={500} y={ycA + 18} textAnchor="middle" fontFamily={SG} fontWeight={700} fontSize={56} fill="#fff">S</text>
        {[-100, -50, 0, 50, 100].map((d) => <line key={d} x1={206} y1={ycA + d} x2={454} y2={ycA + d} stroke={FIELD} strokeWidth={4} strokeDasharray="14 12" strokeOpacity={0.55} />)}
        <line x1={330} y1={ycA - 150} x2={330} y2={ycA + 150} stroke={DIM} strokeWidth={6} />
        <rect x={330 - hw} y={ycA - 105} width={hw * 2} height={210} fill="none" stroke={COPPER} strokeWidth={13} strokeLinejoin="round" />
        <circle cx={330} cy={ycA - 105} r={10} fill={INK} /><circle cx={330} cy={ycA + 105} r={10} fill={INK} />
        <Flow a={[545, ycA]} b={[650, ycA]} cum={cumA(t)} nd={ndA} />
        <Dial cx={780} cy={ycA} r={125} v={ndA} label="" />
      </Svg>
      <Svg o={pb}>
        {/* B: coils stay still, the magnet spins */}
        <GenIcon cx={330} cy={ycB} r={170} ang={ang} glow={clamp(Math.abs(ndB))} />
        <Flow a={[505, ycB]} b={[650, ycB]} cum={cumB(t)} nd={ndB} />
        <Dial cx={780} cy={ycB} r={125} v={ndB} label="" />
      </Svg>
      <Big t={t} at={A0} y={150} text="SPIN THE COIL" size={92} out={w("p11d", "Either") - 0.05} />
      <Big t={t} at={B0} y={850} text={"COIL STILL,\nSPIN THE MAGNET"} size={70} out={w("p11d", "Either") - 0.05} />
      <Big t={t} at={w("p11d", "Either")} y={150} text="EITHER WAY" size={110} color={GLOW} />
      <Big t={t} at={w("p11d", "field")} y={850} text={"THE FIELD KEEPS\nCHANGING"} size={92} />
    </Scene>
  );
};

/* =========================================================================================
   S12  the big idea: anything that spins a generator
   ========================================================================================= */
const om12 = (t: number) => track(t, 0.15, [{ a: ws("p12b", "Anything"), b: ws("p12b", "spin") + 0.5, to: 1.0 }]);
const ang12 = integ((t) => 360 * om12(t), T.s12[0], T.s12[1] + 0.5);
export const S12: React.FC<{ t: number }> = ({ t }) => {
  const lampAt = w("p12b", "electricity"), glow = clamp(prog(t, lampAt, lampAt + 0.5)) * 0.9;
  const cum = integ(() => 1, 0, 1)(0);
  void cum;
  const r = route([[540, 1010], [540, 1190]]);
  const ph = (t - lampAt) * 260;
  return (
    <Scene t={t} from={T.s12[0]} to={T.s12[1]}>
      <Svg>
        <Pop t={t} at={w("p12b", "Anything")}>
          <GenIcon cx={540} cy={760} r={230} ang={ang12(t)} glow={glow} />
          {(() => {
            const pt = (a: number, r = 290): [number, number] => [540 + r * Math.cos((a * Math.PI) / 180), 760 + r * Math.sin((a * Math.PI) / 180)];
            const a0 = 190, a1 = 262, p0 = pt(a0), p1 = pt(a1);
            const o = prog(t, w("p12b", "spin"), w("p12b", "spin") + 0.3);
            const tg = [-Math.sin((a1 * Math.PI) / 180), Math.cos((a1 * Math.PI) / 180)];
            const nr = [Math.cos((a1 * Math.PI) / 180), Math.sin((a1 * Math.PI) / 180)];
            const h1 = [p1[0] - tg[0] * 34 + nr[0] * 22, p1[1] - tg[1] * 34 + nr[1] * 22], h2 = [p1[0] - tg[0] * 34 - nr[0] * 22, p1[1] - tg[1] * 34 - nr[1] * 22];
            return (
              <g opacity={o} fill="none" stroke={GLOW} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
                <path d={`M ${p0[0]} ${p0[1]} A 290 290 0 0 1 ${p1[0]} ${p1[1]}`} />
                <path d={`M ${h1[0]} ${h1[1]} L ${p1[0]} ${p1[1]} L ${h2[0]} ${h2[1]}`} />
              </g>
            );
          })()}
        </Pop>
        {glow > 0 && (
          <g>
            <path d={r.d} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />
            {Array.from({ length: 4 }).map((_, i) => { const p = r.at(i * 46 + ph); return <circle key={i} cx={p[0]} cy={p[1]} r={10} fill={GLOW} />; })}
          </g>
        )}
        {t >= lampAt - 0.3 && <Pop t={t} at={lampAt - 0.3}><Lamp cx={540} cy={1330} b={glow} s={1} /></Pop>}
      </Svg>
      <Big t={t} at={w("p12a", "big")} y={190} text={"THE BIG\nIDEA"} size={130} color={GLOW} out={ws("p12b", "Anything") - 0.2} />
      <Big t={t} at={w("p12b", "Anything")} y={150} text={"ANYTHING THAT\nSPINS IT"} size={92} />
    </Scene>
  );
};

/* =========================================================================================
   S13  water, wind, steam -> turbine -> generator -> lamp
   ========================================================================================= */
const Tag: React.FC<{ t: number; at: number; out?: number; x: number; y: number; text: string }> = ({ t, at, out, x, y, text }) => {
  if (t < at || (out !== undefined && t > out + 0.25)) return null;
  const p = eo(prog(t, at, at + 0.3)), o = out !== undefined ? 1 - prog(t, out, out + 0.2) : 1;
  return <div style={{ position: "absolute", left: x, top: y, padding: "6px 22px", background: "rgba(18,54,95,0.86)", borderRadius: 12, fontFamily: SG, fontWeight: 700, fontSize: 70, color: INK, opacity: p * o, whiteSpace: "pre" }}>{text}</div>;
};
const TB = { push: w("p13d", "push"), all: w("p13d", "all"), gen: w("p13d", "turbine", 1), lamp: w("p13d", "generator") };
const omT = (t: number) => track(t, 0, [{ a: TB.push, b: TB.push + 1.4, to: 1.0 }]);
const angT = integ((t) => 360 * omT(t), T.s13[0], T.s13[1] + 0.5);
export const S13: React.FC<{ t: number }> = ({ t }) => {
  const cardsOut = w("p13d", "They") + 0.1;
  const cards: [number, string, string, number, number, string][] = [
    [w("p13a", "Falling"), "dam", "FALLING WATER", 60, 230, "-1.2"],
    [w("p13b", "Wind"), "wind", "WIND", 320, 640, "1"],
    [w("p13c", "Steam,"), "steam", "STEAM", 60, 1050, "-0.8"],
  ];
  const b = 0.9 * omT(t);
  const wire = route([[820, 910], [820, 1180]]);
  const ph = (t - TB.lamp) * 300;
  return (
    <Scene t={t} from={T.s13[0]} to={T.s13[1]}>
      {cards.map(([at, img, label, x, y, rot]) => (
        <React.Fragment key={img}>
          <Pic t={t} at={at} img={img} x={x} y={y} w={700} h={467} rot={Number(rot)} out={cardsOut} />
          <Tag t={t} at={at + 0.1} out={cardsOut} x={x + 24} y={y + 22} text={label} />
        </React.Fragment>
      ))}
      <Mono t={t} at={w("p13c", "burning")} x={60} y={1535} w={700} size={34} text="burning fuel  or  nuclear heat" color={GLOW} out={cardsOut} />
      <Svg>
        <Pop t={t} at={TB.all}><Turbine cx={330} cy={760} r={190} ang={angT(t)} /></Pop>
        {t >= TB.push && (
          <g opacity={clamp(prog(t, TB.push, TB.push + 0.3))} fill="none" stroke={SOUTH} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
            {[0, 1, 2].map((i) => { const x = 30 + ((i * 36 + t * 90) % 108) * 0.8; return <path key={i} d={`M ${x} 700 l 26 60 l -26 60`} opacity={0.85 - i * 0.2} />; })}
          </g>
        )}
        {t >= TB.gen && (
          <g>
            <Pop t={t} at={TB.gen}>
              <line x1={520} y1={760} x2={690} y2={760} stroke={DIM} strokeWidth={14} strokeLinecap="round" />
              <GenIcon cx={820} cy={760} r={140} ang={angT(t)} glow={b} />
            </Pop>
          </g>
        )}
        {t >= TB.lamp && (
          <g>
            <path d={wire.d} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />
            <g opacity={clamp(b * 2)}>{Array.from({ length: 5 }).map((_, i) => { const p = wire.at(i * 54 + ph); return <circle key={i} cx={p[0]} cy={p[1]} r={10} fill={GLOW} />; })}</g>
            <Pop t={t} at={TB.lamp}><Lamp cx={820} cy={1270} b={b} s={0.8} /></Pop>
          </g>
        )}
      </Svg>
      <Mono t={t} at={w("p13d", "turbine")} x={130} y={1000} w={400} size={40} text="TURBINE" />
      <Mono t={t} at={TB.gen} x={620} y={555} w={400} size={40} text="GENERATOR" />
      <Big t={t} at={TB.push} y={200} text="PUSH THE BLADES" size={92} out={w("p13d", "spins") - 0.05} />
      <Big t={t} at={w("p13d", "spins")} y={170} text={"THE TURBINE SPINS\nTHE GENERATOR"} size={80} color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S14  electricity does not come from nowhere (the harder you pull, the harder it turns)
   ========================================================================================= */
const L14 = [w("p14b", "pull"), w("p14b", "current"), w("p14b", "generator,")];
const effort14 = (t: number) => track(t, 0.15, [{ a: L14[0], b: L14[0] + 0.5, to: 0.4 }, { a: L14[1], b: L14[1] + 0.5, to: 0.65 }, { a: L14[2], b: L14[2] + 0.5, to: 0.92 }]);
const ang14 = integ((t) => 360 * (1.2 - 0.9 * effort14(t)), T.s14[0], T.s14[1] + 0.5);
export const S14: React.FC<{ t: number }> = ({ t }) => {
  const ef = effort14(t), a = (ang14(t) * Math.PI) / 180;
  const lamps = [640, 790, 940].map((x, i) => ({ x, b: 0.85 * clamp(prog(t, L14[i], L14[i] + 0.35)) }));
  const kx = 330 + 168 * Math.cos(a), ky = 790 + 168 * Math.sin(a);
  const barCol = ef > 0.7 ? NORTH : ef > 0.45 ? COPPER : SOUTH;
  return (
    <Scene t={t} from={T.s14[0]} to={T.s14[1]}>
      <Svg>
        <GenIcon cx={330} cy={790} r={190} ang={(ang14(t))} glow={ef} />
        <line x1={330} y1={790} x2={kx} y2={ky} stroke={COPPER} strokeWidth={16} strokeLinecap="round" />
        <circle cx={kx} cy={ky} r={30} fill={NORTH} stroke={INK} strokeWidth={6} />
        <path d="M 470 900 V 930 H 940" fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        {lamps.map((l, i) => (
          <g key={i}>
            <path d={`M ${l.x} 930 V 790`} fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />
            <Lamp cx={l.x} cy={700} b={l.b} s={0.52} />
          </g>
        ))}
        <rect x={90} y={1230} width={900} height={64} rx={14} fill="none" stroke={INK} strokeWidth={6} />
        <rect x={98} y={1238} width={884 * ef} height={48} rx={9} fill={barCol} />
      </Svg>
      <Mono t={t} at={L14[0] - 0.2} x={90} y={1170} w={900} size={38} text="effort to turn the generator" align="left" />
      <Big t={t} at={w("p14a", "does")} y={170} text={"NOT FROM\nNOWHERE"} size={120} color={GLOW} out={ws("p14b", "The") - 0.15} />
      <Big t={t} at={w("p14b", "harder")} y={170} text={"HARDER PULL\nHARDER TURN"} size={96} out={ws("p14c", "The") - 0.15} />
      <Big t={t} at={w("p14c", "motion")} y={170} text={"MOTION IN\nELECTRICITY OUT"} size={90} color={GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S15  high voltage is not the same as more electricity
   ========================================================================================= */
const SW = w("p15b", "connected");
export const S15: React.FC<{ t: number }> = ({ t }) => {
  const closed = clamp(prog(t, SW, SW + 0.3)), b = 0.8 * closed;
  const ph = (t - SW) * 300;
  const loop = route([[250, 780], [830, 780], [830, 1240], [250, 1240], [250, 780]]);
  const lev = lerp(-34, 0, eo(closed));
  const bar = 0.88;
  return (
    <Scene t={t} from={T.s15[0]} to={T.s15[1]}>
      <Svg>
        {/* voltage bar */}
        <rect x={70} y={560} width={80} height={680} rx={14} fill="none" stroke={INK} strokeWidth={6} />
        <rect x={78} y={568 + 664 * (1 - bar)} width={64} height={664 * bar} rx={9} fill={GLOW} />
        {/* circuit */}
        <path d="M 250 1240 V 1090 M 250 930 V 780 H 480 M 600 780 H 830 V 960 M 830 1100 V 1240 H 250" fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        {closed > 0.5 && <path d="M 480 780 H 600" fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />}
        <g opacity={clamp(closed * 2)}>{Array.from({ length: Math.floor(loop.total / 60) }).map((_, i) => { const p = loop.at(i * 60 + ph); const gap = (p[0] === 250 && p[1] > 930 && p[1] < 1090) || (p[0] === 830 && p[1] > 960 && p[1] < 1100); return gap ? null : <circle key={i} cx={p[0]} cy={p[1]} r={10} fill={GLOW} />; })}</g>
        {/* source */}
        <circle cx={250} cy={1010} r={80} fill={BG} stroke={INK} strokeWidth={8} />
        <path d="M 205 1010 q 22 -44 45 0 t 45 0" fill="none" stroke={GLOW} strokeWidth={9} strokeLinecap="round" />
        {/* switch */}
        <circle cx={480} cy={780} r={12} fill={INK} /><circle cx={600} cy={780} r={12} fill={INK} />
        <line x1={480} y1={780} x2={480 + 120 * Math.cos((lev * Math.PI) / 180)} y2={780 + 120 * Math.sin((lev * Math.PI) / 180)} stroke={INK} strokeWidth={11} strokeLinecap="round" />
        {/* lamp */}
        <Lamp cx={830} cy={1030} b={b} s={0.6} />
      </Svg>
      <Big t={t} at={w("p15a", "bigger")} y={170} text={"HIGH VOLTAGE"} size={104} color={GLOW} out={w("p15a", "automatically") - 0.05} />
      <Big t={t} at={w("p15a", "automatically")} y={170} text={"NOT AUTOMATICALLY\nMORE ELECTRICITY"} size={78} out={ws("p15b", "How") - 0.15} />
      <Big t={t} at={w("p15b", "depends")} y={170} text={"DEPENDS ON\nWHAT IS CONNECTED"} size={78} out={w("p15b", "motion") - 0.1} />
      <Big t={t} at={w("p15b", "motion")} y={170} text={"ALL FROM THE\nMOTION YOU PUT IN"} size={78} color={GLOW} />
      <Mono t={t} at={T.s15[0] + 0.5} x={30} y={1280} w={240} size={30} text="voltage" />
      <Mono t={t} at={w("p15b", "depends")} x={370} y={830} w={340} size={32} text={t < SW ? "switch open" : "switch closed"} color={t < SW ? NORTH : GLOW} />
    </Scene>
  );
};

/* =========================================================================================
   S16  solar: the exception
   ========================================================================================= */
export const S16: React.FC<{ t: number }> = ({ t }) => {
  const dir = w("p16b", "directly"), lampAt = w("p16b", "electricity");
  const b = 0.9 * clamp(prog(t, lampAt, lampAt + 0.5));
  const flow = route([[330, 1230], [750, 1230]]);
  const ph = (t - w("p16b", "sunlight")) * 220;
  return (
    <Scene t={t} from={T.s16[0]} to={T.s16[1]}>
      <Pic t={t} at={w("p16a", "Solar")} img="solar" x={150} y={250} w={780} h={520} rot={-1} />
      <Svg>
        {t >= w("p16b", "sunlight") && (
          <g>
            <Pop t={t} at={w("p16b", "sunlight")}>
              <circle cx={190} cy={1230} r={62} fill={GLOW} />
              {Array.from({ length: 8 }).map((_, i) => { const a = (i * Math.PI) / 4; return <line key={i} x1={190 + Math.cos(a) * 86} y1={1230 + Math.sin(a) * 86} x2={190 + Math.cos(a) * 118} y2={1230 + Math.sin(a) * 118} stroke={GLOW} strokeWidth={10} strokeLinecap="round" />; })}
            </Pop>
            <Pop t={t} at={w("p16b", "sunlight") + 0.2}>
              <path d="M 400 1290 L 450 1170 H 690 L 740 1290 Z" fill={SOUTH} fillOpacity={0.5} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
              <path d="M 425 1230 H 715 M 520 1170 L 500 1290 M 620 1170 L 640 1290" stroke={INK} strokeWidth={4} strokeOpacity={0.8} fill="none" />
            </Pop>
          </g>
        )}
        {t >= lampAt - 0.2 && (
          <g>
            <path d="M 740 1230 H 880" fill="none" stroke={COPPER} strokeWidth={9} strokeLinecap="round" />
            <g opacity={clamp(b * 2)}>{Array.from({ length: 3 }).map((_, i) => { const p = route([[740, 1230], [880, 1230]]).at(i * 46 + ph); return <circle key={i} cx={p[0]} cy={p[1]} r={10} fill={GLOW} />; })}</g>
            <Pop t={t} at={lampAt - 0.2}><Lamp cx={950} cy={1240} b={b} s={0.55} /></Pop>
          </g>
        )}
        {void flow}
      </Svg>
      <Big t={t} at={w("p16a", "big")} y={820} text="THE BIG EXCEPTION" size={72} color={GLOW} out={ws("p16b", "They") - 0.1} />
      <Big t={t} at={dir} y={820} text="NO SPINNING" size={110} color={GLOW} />
      <Mono t={t} at={w("p16b", "sunlight")} x={0} y={1370} w={1080} size={40} text="sunlight  to  electricity" />
    </Scene>
  );
};

/* =========================================================================================
   S17  recap
   ========================================================================================= */
export const S17: React.FC<{ t: number }> = ({ t }) => {
  const ic = [w("p17a", "magnet,"), w("p17a", "coil,"), w("p17a", "motion")];
  const lampAt = w("p17b", "electricity"), b = 0.9 * clamp(prog(t, lampAt, lampAt + 0.5));
  const flw = prog(t, END - 1.2, END - 0.2);
  void flw;
  return (
    <Scene t={t} from={T.s17[0]} to={END}>
      <Svg>
        <Pop t={t} at={ic[0]}><Magnet cx={260} cy={330} w={280} h={104} showField={false} /></Pop>
        <Pop t={t} at={ic[1]}><CoilBack cx={260} cy={620} len={250} ry={86} n={7} /><CoilFront cx={260} cy={620} len={250} ry={86} n={7} /></Pop>
        <Pop t={t} at={ic[2]}><Arrows cx={260} cy={910} t={t} /></Pop>
        <Pop t={t} at={lampAt - 0.25}><Lamp cx={540} cy={1230} b={b} s={1.05} /></Pop>
      </Svg>
      <Big t={t} at={ic[0]} x={450} w={580} align="left" y={275} text="MAGNET" size={92} />
      <Big t={t} at={ic[1]} x={450} w={580} align="left" y={565} text="COIL" size={92} />
      <Big t={t} at={ic[2]} x={450} w={580} align="left" y={855} text="MOTION" size={92} color={GLOW} />
      <Big t={t} at={w("p17c", "Follow")} y={1450} text="FOLLOW FOR MORE" size={92} color={GLOW} />
    </Scene>
  );
};
void BG; void COPPER; void Mono; void Circuit; void lerp;
export const SIG = { rig7, rig9, rig10, omega10, om12, omT, effort14, L14, TB, SW, A0, B0, SP };
