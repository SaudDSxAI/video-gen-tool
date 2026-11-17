import React from "react";
import { BAD, BG, DIM, GOOD, INK, POWER, SIG, T, clamp, eio, lerp, prog, w, we, LV, END } from "./common";
import { Check, Cross, PhotoCard, Pill, RT, RelayCut, Say, Scene, SigArcs, Svg, Tag, Wire, cutPorts, type Pt } from "./Parts";

const Lbl: React.FC<{ t: number; at: number; x: number; y: number; text: string; c?: string; anchor?: "start" | "middle" | "end"; out?: number; s?: number }> = ({ t, at, x, y, text, c = DIM, anchor = "middle", out, s = 34 }) => (
  <RT t={t} at={at} x={x} y={y} s={s} c={c} wt={600} ls={3} anchor={anchor} out={out} rise={10}>{text}</RT>
);
const OFF = (on: number) => `grayscale(${(1 - on) * 0.95}) brightness(${0.62 + 0.38 * on}) contrast(${0.92 + 0.08 * on})`;

/* ======================= S1: the problem (heater + small switch) ======================= */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s1;
  const tHeater = w("p00s00", "Imagine"), tSock = w("p00s01", "connect"), tSw = w("p00s01", "small");
  const tOn = w("p00s02", "on"), tStart = w("p00s02", "starts"), tHotA = w("p00s03", "gets"), tFail = w("p00s03", "fails");
  const tWhy = w("p00s04", "Why"), tSmall = w("p00s04", "small"), tSo = w("p00s04", "so"), tAll = w("p00s05", "All");
  const shift = eio(prog(t, tWhy, tWhy + 0.6));
  const cx = lerp(540, 300, shift);
  const heaterOn = t < tFail ? prog(t, w("p00s02", "heater"), tStart + 0.1) : LV(t, [[tFail, 1], [tFail + 0.5, 0]]);
  const hot = prog(t, tHotA, tFail) * (t < tFail ? 1 : 0);
  const flowA = t < tFail ? prog(t, tOn, tOn + 0.4) * (1 - prog(t, tFail - 0.2, tFail)) : prog(t, tAll, tAll + 0.4);
  const swShake = hot * 5;
  const wirePts: Pt[] = [[cx, 1490], [cx, 700]];
  // smoke after failing
  const smoke: React.ReactNode[] = [];
  if (t > tFail && t < tAll + 3) {
    for (let k = 0; k < 6; k++) {
      const ph = (((t - tFail) * 0.45 + k / 6) % 1);
      const y = 1150 - 90 - ph * 230, x = cx + Math.sin(ph * 7 + k * 2) * 26 + 20;
      smoke.push(<circle key={k} cx={x} cy={y} r={20 + ph * 46} fill="#7E8B8B" opacity={0.5 * (1 - ph) * prog(t, tFail + 0.1, tFail + 0.6)} />);
    }
  }
  const limitH = 170, needH = 640, base = 1400;
  const gT = eio(prog(t, tSmall, tSmall + 0.5)), gH = eio(prog(t, tSo, tSo + 0.8));
  const over = needH * gH > limitH;
  const hy = base - needH * gH;
  const glowP = 0.6 + 0.4 * Math.sin(t * 9);
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Tag t={t} at={0.3} text="THE PROBLEM" out={b - 0.2} />
        <Say t={t} s={72} lh={88} out={2.65} lines={[{ text: "Imagine a", at: tHeater }, { text: "*powerful heater*", at: w("p00s00", "powerful") }]} />
        <Say t={t} s={72} lh={88} out={w("p00s02", "You") - 0.05} lines={[{ text: "You connect it to", at: w("p00s01", "You") }, { text: "a *small switch*", at: w("p00s01", "a") }]} />
        <Say t={t} s={72} lh={88} out={tHotA - 0.7} lines={[{ text: "Switch it *on*", at: w("p00s02", "You") }, { text: "and the heater starts", at: w("p00s02", "and") }]} />
        <Say t={t} s={72} lh={88} out={tWhy - 0.1} lines={[{ text: "The switch gets *very hot*", at: w("p00s03", "But") }, { text: "and *fails*", at: w("p00s03", "and") }]} />
        <Say t={t} s={70} lh={88} out={tAll - 0.1} lines={[{ text: "*Why?* Not made to carry", at: tWhy }, { text: "*so much current*", at: w("p00s04", "never") }]} />
        <Say t={t} s={72} lh={88} out={b - 0.1} lines={[{ text: "All that *power*", at: tAll }, { text: "flows right through it", at: w("p00s05", "flows") }]} />

        {/* wire, drawn first so the photos sit on top */}
        <Wire t={t} at={tSock} pts={wirePts} sw={26} dur={0.8} flow={flowA} speed={260} />
        <PhotoCard t={t} at={tSock} name="socket" cx={cx} cy={1490} cw={220} />
        <PhotoCard t={t} at={tHeater} name="heater" cx={cx} cy={700} cw={420} filter={OFF(heaterOn)} glow={POWER} glowA={heaterOn * 0.9} />
        <PhotoCard t={t} at={tSw} name="switch_clean" name2="switch_burnt" swapAt={tFail} cx={cx} cy={1150} cw={250} shake={swShake} glow={t < tFail ? BAD : "#7A1A10"} glowA={t < tFail ? hot * glowP : 0.25 * prog(t, tFail, tFail + 0.4)} />
        {smoke}
        <Pill t={t} at={tOn} cx={cx - 235} cy={1150} text="ON" c={GOOD} s={34} out={tFail - 0.1} />
        <Cross t={t} at={tFail} cx={cx + 118} cy={1040} r={40} />

        <Lbl t={t} at={tSw} x={700} y={1160} text="SMALL SWITCH" anchor="start" out={tWhy - 0.1} />
        <Lbl t={t} at={tSock + 0.2} x={700} y={1500} text="WALL SOCKET" anchor="start" out={tWhy - 0.1} />

        {/* current bars */}
        <g>
          {t > tSmall ? <rect x={680} y={base - limitH * gT} width={120} height={limitH * gT} rx={14} fill={SIG} stroke={INK} strokeWidth={7} /> : null}
          {t > tSo ? (
            <g>
              <rect x={850} y={hy} width={120} height={needH * gH} rx={14} fill={POWER} stroke={INK} strokeWidth={7} />
              {over ? <rect x={850} y={hy} width={120} height={Math.max(0, needH * gH - limitH)} rx={14} fill={BAD} opacity={0.95} /> : null}
            </g>
          ) : null}
          {t > tSmall ? <line x1={650} x2={1000} y1={base - limitH} y2={base - limitH} stroke={INK} strokeWidth={6} strokeDasharray="18 14" opacity={gT} /> : null}
          {t > tSmall ? <line x1={650} x2={1000} y1={base} y2={base} stroke={INK} strokeWidth={7} strokeLinecap="round" /> : null}
        </g>
        <Lbl t={t} at={tSmall} x={740} y={1452} text="SWITCH" c={SIG} s={32} out={b - 0.1} />
        <Lbl t={t} at={tSo} x={910} y={1452} text="HEATER" c={POWER} s={32} out={b - 0.1} />
        <RT t={t} at={tSo + 0.6} x={910} y={hy - 28} s={34} c={BAD} wt={800} ls={2} out={b - 0.1}>TOO MUCH</RT>
        <Lbl t={t} at={tSmall + 0.2} x={680} y={base - limitH - 18} text="LIMIT" c={INK} s={28} anchor="start" out={b - 0.1} />
      </Svg>
      {/* keep cards that are HTML above the svg: re-render nothing here (cards are DOM, svg overlays are non-blocking) */}
    </Scene>
  );
};

/* ======================= S2 + S3: add a relay, the small switch / remote only send a signal ======================= */
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const a = T.s2[0], b = T.s3[1];
  const tSo = w("p01s00", "So"), tWe = w("p01s01", "We"), tRelay = w("p01s01", "relay");
  const tNow = w("p02s00", "Now"), tSwitch = w("p02s00", "small"), tRemote = w("p02s00", "remote"), tPow = w("p02s00", "heater's");
  const tSig = w("p02s01", "It"), tTiny = w("p02s01", "tiny");
  const m = eio(prog(t, tNow - 0.05, tNow + 0.55));
  const rcx = 540, rcy = lerp(960, 800, m), rcw = lerp(560, 320, m);
  const q = 1 - prog(t, tWe - 0.2, tWe + 0.1);
  const pulseS = t > tSig ? 1 : 0;
  const flowSig = prog(t, tSig, tSig + 0.3);
  const flowPow = prog(t, tPow + 0.5, tPow + 0.9);
  const heaterOn = prog(t, tPow + 0.6, tPow + 1.3);
  const swOn = prog(t, tSig - 0.1, tSig + 0.2);
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Tag t={t} at={tSo} text="THE FIX" out={tNow - 0.1} />
        <Tag t={t} at={tNow + 0.1} text="SIGNAL  vs  POWER" out={b - 0.2} />
        <Say t={t} s={78} lh={92} out={tWe - 0.05} lines={[{ text: "So how do we", at: tSo }, { text: "*fix it?*", at: w("p01s00", "fix") }]} />
        <Say t={t} s={82} lh={92} out={tNow - 0.05} lines={[{ text: "We add a *relay*", at: tWe }]} />
        <Say t={t} s={70} lh={86} out={tSig - 0.05} lines={[{ text: "Switch or *remote*", at: tNow }, { text: "never touches the *power*", at: w("p02s00", "never") }]} />
        <Say t={t} s={74} lh={90} out={b - 0.1} lines={[{ text: "It only sends a", at: tSig }, { text: "*tiny signal*", at: tTiny }]} />
        {q > 0.01 ? <g opacity={q}><RT t={t} at={tSo + 0.3} x={540} y={1130} s={460} c={POWER} wt={800} out={tWe - 0.2}>?</RT></g> : null}

        {/* wires (under the photos) */}
        <Wire t={t} at={tSwitch + 0.15} pts={[[110, 1335], [110, 800], [450, 800]]} c={SIG} sw={14} dur={0.8} flow={flowSig} speed={200} />
        <Wire t={t} at={tPow} pts={[[540, 1330], [540, 800]]} sw={24} dur={0.6} flow={flowPow} speed={240} />
        <Wire t={t} at={tPow + 0.35} pts={[[540, 800], [900, 800], [900, 1330]]} sw={24} dur={0.8} flow={flowPow} speed={240} />
        <PhotoCard t={t} at={tWe} name="relay_real" cx={rcx} cy={rcy} cw={rcw} glow={SIG} glowA={t > tSig ? 0.5 + 0.3 * Math.sin(t * 8) : 0} />
        <PhotoCard t={t} at={tSwitch} name="switch_clean" cx={110} cy={1420} cw={160} glow={SIG} glowA={swOn * 0.7} ring={SIG} />
        <PhotoCard t={t} at={tRemote} name="remote" cx={325} cy={1420} cw={160} />
        <PhotoCard t={t} at={tPow} name="socket" cx={540} cy={1420} cw={170} />
        <PhotoCard t={t} at={tPow + 0.2} name="heater" cx={900} cy={1420} cw={190} filter={OFF(heaterOn)} glow={POWER} glowA={heaterOn * 0.9} />
        <SigArcs t={t} at={tSig} cx={325} cy={1295} ang={20} />
        <Pill t={t} at={tRelay} cx={540} cy={lerp(1310, 1015, m)} text="RELAY" c={INK} s={36} />
        <Lbl t={t} at={tSwitch + 0.3} x={110} y={1565} text="SWITCH" s={28} />
        <Lbl t={t} at={tRemote + 0.3} x={325} y={1565} text="REMOTE" s={28} />
        <Lbl t={t} at={tPow + 0.3} x={540} y={1565} text="SOCKET" s={28} />
        <Lbl t={t} at={tPow + 0.5} x={900} y={1565} text="HEATER" s={28} />
        <Lbl t={t} at={tSwitch + 0.5} x={250} y={760} text="SIGNAL" c={SIG} s={30} />
        <Lbl t={t} at={tPow + 0.7} x={790} y={760} text="POWER" c={POWER} s={30} />
        <g opacity={pulseS * 0}><circle r={1} /></g>
      </Svg>
    </Scene>
  );
};

/* ======================= S4 + S5: inside the relay, switch on, then off ======================= */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const a = T.s4[0], b = T.s5[1];
  const cx = 540, cy = 860, s = 0.95;
  const P = cutPorts(cx, cy, s);
  const tCoil = w("p03s00", "coil"), tCur = w("p03s01", "current"), tMag = w("p03s01", "electromagnet");
  const tPull = w("p03s02", "pulls"), tArm = w("p03s02", "metal"), tClose = w("p03s03", "closes"), tCont = w("p03s03", "contacts");
  const tFlow = w("p03s04", "flows"), tHeat = w("p03s04", "turns");
  const tOff = w("p04s00", "off"), tSpr = w("p04s00", "spring"), tBack = w("p04s00", "pulls"), tHOff = w("p04s01", "turns");
  const coil = prog(t, tCur, tCur + 0.35) * (1 - prog(t, tOff, tOff + 0.3));
  const field = prog(t, tMag, tMag + 0.5) * (1 - prog(t, tOff + 0.1, tOff + 0.5));
  const pull = eio(prog(t, tPull, tPull + 0.4)) * (1 - eio(prog(t, tBack, tBack + 0.45)));
  const flow = prog(t, tFlow, tFlow + 0.4) * (1 - prog(t, tBack + 0.1, tBack + 0.35));
  const spark = pull > 0.97 ? 0.35 + 0.5 * prog(t, tCont, tCont + 0.4) * (1 - prog(t, tBack, tBack + 0.2)) : 0;
  const heaterOn = t < tHeat ? 0 : (t < tHOff - 1.5 ? prog(t, tHeat, tHeat + 0.45) : 1 - prog(t, tBack + 0.3, tHOff + 0.2) * 1);
  const swOn = prog(t, tCur - 0.1, tCur + 0.2) * (1 - prog(t, tOff - 0.05, tOff + 0.1));
  const tealF = coil;
  const lead = (x: number, y: number, tx: number, ty: number) => `M${x} ${y} L${tx} ${ty}`;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Tag t={t} at={a + 0.15} text="INSIDE A RELAY" out={b - 0.2} />
        <Say t={t} s={64} lh={80} out={w("p03s01", "The") - 0.05} lines={[{ text: "Inside the relay,", at: w("p03s00", "Inside") }, { text: "a *coil* of wire", at: w("p03s00", "a") }]} />
        <Say t={t} s={64} lh={80} out={tPull - 0.1} lines={[{ text: "*Tiny current* in the coil", at: w("p03s01", "The") }, { text: "makes an *electromagnet*", at: w("p03s01", "it") }]} />
        <Say t={t} s={64} lh={80} out={tClose - 0.1} lines={[{ text: "The magnet pulls", at: w("p03s02", "The") }, { text: "a *metal arm*", at: w("p03s02", "a") }]} />
        <Say t={t} s={64} lh={80} out={tFlow - 0.1} lines={[{ text: "The arm closes", at: w("p03s03", "The") }, { text: "*strong contacts*", at: tCont }]} />
        <Say t={t} s={64} lh={80} out={tOff - 0.15} lines={[{ text: "*Heater power* flows", at: w("p03s04", "Now") }, { text: "through the contacts", at: w("p03s04", "through") }]} />
        <Say t={t} s={64} lh={80} out={w("p04s01", "The") - 0.05} lines={[{ text: "Switch *off*,", at: w("p04s00", "Turn") }, { text: "spring pulls the arm *back*", at: tSpr }]} />
        <Say t={t} s={78} lh={90} out={b - 0.1} lines={[{ text: "Heater *off*", at: w("p04s01", "The") }]} />

        {/* wires under cutaway/cards */}
        <Wire t={t} at={a + 0.3} pts={[[228, 1345], [P.c1[0], P.c1[1] + 6]]} c={SIG} sw={14} dur={0.5} flow={tealF} speed={160} />
        <Wire t={t} at={a + 0.4} pts={[[272, 1345], [P.c2[0], P.c2[1] + 6]]} c={SIG} sw={14} dur={0.5} flow={tealF} speed={160} />
        <Wire t={t} at={a + 0.5} pts={[[644, 1345], [P.a[0], P.a[1] + 6]]} sw={22} dur={0.5} flow={flow} speed={220} />
        <Wire t={t} at={a + 0.6} pts={[[854, 1345], [P.b[0], P.b[1] + 6]]} sw={22} dur={0.5} flow={flow} speed={220} />

        <g opacity={prog(t, a + 0.05, a + 0.45)}>
          <RelayCut t={t} cx={cx} cy={cy} s={s} coil={coil} field={field} pull={pull} flow={flow} spark={spark} />
        </g>

        {/* part labels with leader lines */}
        {t >= tCoil ? <path d={lead(330, 556, 330, 812)} stroke={INK} strokeWidth={5} strokeDasharray="10 9" opacity={prog(t, tCoil, tCoil + 0.3)} /> : null}
        <Pill t={t} at={tCoil} cx={300} cy={520} text="COIL" c={SIG} s={34} />
        {t >= tArm ? <path d={lead(640, 556, 640, 752)} stroke={INK} strokeWidth={5} strokeDasharray="10 9" opacity={prog(t, tArm, tArm + 0.3)} /> : null}
        <Pill t={t} at={tArm} cx={640} cy={520} text="ARM" c={INK} s={34} />
        {t >= tCont ? <path d={lead(860, 556, 800, 716)} stroke={INK} strokeWidth={5} strokeDasharray="10 9" opacity={prog(t, tCont, tCont + 0.3)} /> : null}
        <Pill t={t} at={tCont} cx={880} cy={520} text="CONTACTS" c={POWER} s={34} />
        {t >= tSpr ? <path d={lead(455, 556, 559, 612)} stroke={INK} strokeWidth={5} strokeDasharray="10 9" opacity={prog(t, tSpr, tSpr + 0.3)} /> : null}
        <Pill t={t} at={tSpr} cx={455} cy={520} text="SPRING" c={DIM} s={34} />

        <PhotoCard t={t} at={a + 0.2} name="switch_clean" cx={250} cy={1440} cw={190} glow={SIG} glowA={swOn * 0.7} ring={swOn > 0.5 ? SIG : undefined} />
        <PhotoCard t={t} at={a + 0.3} name="socket" cx={644} cy={1440} cw={170} />
        <PhotoCard t={t} at={a + 0.4} name="heater" cx={854} cy={1440} cw={170} filter={OFF(heaterOn)} glow={POWER} glowA={heaterOn * 0.9} />
        <Pill t={t} at={tCur} cx={250} cy={1330} text="ON" c={GOOD} s={28} out={tOff - 0.05} />
        <Pill t={t} at={tOff} cx={250} cy={1330} text="OFF" c={DIM} s={28} />
        <Pill t={t} at={tHeat} cx={940} cy={1350} text="ON" c={GOOD} s={28} out={tBack + 0.2} />
        <Lbl t={t} at={a + 0.5} x={250} y={1592} text="SMALL SWITCH" s={26} />
        <Lbl t={t} at={a + 0.5} x={644} y={1592} text="SOCKET" s={26} />
        <Lbl t={t} at={a + 0.5} x={854} y={1592} text="HEATER" s={26} />
        <Lbl t={t} at={tCur} x={312} y={1262} text="TINY CURRENT" c={SIG} s={24} anchor="start" out={tOff} />
        <Lbl t={t} at={tFlow} x={749} y={1262} text="BIG POWER" c={POWER} s={24} out={tBack} />
        <Check t={t} at={tHOff + 0.4} cx={854} cy={1337} r={30} out={b - 0.1} />
      </Svg>
    </Scene>
  );
};

/* ======================= S6: the switch stays safe + where relays are used ======================= */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const a = T.s6[0], b = T.s6[1];
  const tSafe = w("p05s00", "safe"), tCtl = w("p05s00", "controls");
  const tUsed = w("p05s01", "That"), tCar = w("p05s01", "cars"), tAir = w("p05s01", "air"), tInd = w("p05s01", "industrial");
  const split = tUsed - 0.1;
  const fl = prog(t, tCtl, tCtl + 0.3);
  const row: [string, number, number, string, string, string?][] = [["car", 210, tCar, "CARS", ""], ["ac", 540, tAir, "AIR", "CONDITIONERS"], ["motor", 870, tInd, "INDUSTRIAL", "MACHINES"]];
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Tag t={t} at={a + 0.1} text="WHY IT WORKS" out={split} />
        <Say t={t} s={66} lh={88} out={split} lines={[{ text: "The small switch", at: w("p05s00", "The") }, { text: "stays *safe*,", at: w("p05s00", "stays") }, { text: "it only controls the *relay*", at: w("p05s00", "because") }]} y={300} />
        <Tag t={t} at={tUsed} text="USED EVERYWHERE" out={b - 0.2} />
        <Say t={t} s={72} lh={86} out={b - 0.1} lines={[{ text: "Relays run *cars*,", at: tCar }, { text: "*air conditioners*,", at: tAir }, { text: "*industrial machines*", at: tInd }]} />

        {/* part 1 */}
        <Wire t={t} at={w("p05s00", "small")} pts={[[270, 980], [810, 980]]} c={SIG} sw={14} dur={0.6} flow={fl} speed={200} out={split} />
        <PhotoCard t={t} at={w("p05s00", "small")} name="switch_clean" cx={270} cy={980} cw={290} ring={SIG} out={split} />
        <PhotoCard t={t} at={w("p05s00", "small")} name="relay_real" cx={810} cy={980} cw={290} out={split} />
        <Check t={t} at={tSafe} cx={400} cy={850} r={46} out={split} />
        <Pill t={t} at={tSafe + 0.1} cx={270} cy={1250} text="SAFE" c={GOOD} s={40} out={split} />
        <Pill t={t} at={tCtl} cx={810} cy={1250} text="RELAY" c={INK} s={40} out={split} />
        <Lbl t={t} at={tCtl + 0.1} x={540} y={940} text="SIGNAL" c={SIG} s={30} out={split} />

        {/* part 2 */}
        {row.map(([n, x, at, l1, l2], i) => (
          <g key={n}>
            <Wire t={t} at={at + 0.1} pts={[[x, 1175], [x, 1085]]} sw={16} dur={0.35} />
            <PhotoCard t={t} at={at - 0.1} name={n} cx={x} cy={800} cw={268} out={undefined} />
            <Lbl t={t} at={at + 0.15} x={x} y={1010 + (l2 ? 0 : 18)} text={l1} s={28} c={INK} />
            {l2 ? <Lbl t={t} at={at + 0.15} x={x} y={1046} text={l2} s={28} c={INK} /> : null}
            <g opacity={0 * i} />
          </g>
        ))}
        <Wire t={t} at={tCar} pts={[[210, 1175], [870, 1175]]} sw={16} dur={Math.max(0.5, tInd - tCar + 0.2)} />
        <Wire t={t} at={tCar} pts={[[540, 1290], [540, 1175]]} sw={16} dur={0.4} />
        <PhotoCard t={t} at={tUsed} name="relay_real" cx={540} cy={1420} cw={260} />
        <Pill t={t} at={tUsed + 0.2} cx={540} cy={1610} text="RELAY" c={INK} s={34} />
      </Svg>
    </Scene>
  );
};

/* ======================= S7: summary + end card ======================= */
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const a = T.s7[0], b = END + 0.5;
  const tSm = w("p06s00", "small"), tSig = w("p06s00", "signal"), tBig = w("p06s00", "big"), tSw = w("p06s00", "switch"), tFol = w("p06s01", "Follow");
  const gl = 0.5 + 0.4 * Math.sin(t * 7);
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Say t={t} s={86} lh={100} lines={[{ text: "A *small signal*,", at: tSm }, { text: "a *big switch.*", at: tBig }]} y={310} />
        <Wire t={t} at={tSm} pts={[[150, 930], [450, 930]]} c={SIG} sw={14} dur={0.5} flow={prog(t, tSig, tSig + 0.3)} speed={140} />
        <Wire t={t} at={tBig} pts={[[540, 930], [880, 930]]} sw={34} dur={0.5} flow={prog(t, tSw, tSw + 0.3)} speed={260} />
        <PhotoCard t={t} at={tSm} name="remote" cx={150} cy={930} cw={150} />
        <PhotoCard t={t} at={tSm + 0.1} name="relay_real" cx={500} cy={930} cw={270} glow={SIG} glowA={0.4 + 0.3 * gl} />
        <PhotoCard t={t} at={tBig} name="heater" cx={880} cy={930} cw={190} glow={POWER} glowA={0.5 + 0.3 * gl} />
        <Pill t={t} at={tSig} cx={170} cy={1130} text="SMALL SIGNAL" c={SIG} s={30} />
        <Pill t={t} at={tBig + 0.1} cx={810} cy={1130} text="BIG POWER" c={POWER} s={30} />
        <RT t={t} at={tFol - 0.1} x={540} y={1380} s={132} c={INK}>{"Easy *Go*".split("*").map((p, i) => (i % 2 ? <tspan key={i} fill={POWER}>{p}</tspan> : <tspan key={i}>{p}</tspan>))}</RT>
        <RT t={t} at={tFol} x={540} y={1480} s={64} c={INK} wt={600}>Follow for more.</RT>
        <Pill t={t} at={tFol + 0.25} cx={540} cy={1580} text="FOLLOW" c={POWER} s={38} />
      </Svg>
    </Scene>
  );
};
void clamp; void BG; void we; void SigArcs;
