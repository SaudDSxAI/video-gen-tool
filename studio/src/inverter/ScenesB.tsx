import React from "react";
import { BG, DC, DIM, GOOD, M2, OFF, ROUGH, SL2, SPARK, T, TEXT, appear, clamp, eio, eo, lerp, prog, w, END } from "./common";
import { Axis, Bulb, Check, Chevrons, Chroma, Clock, ChipIcon, CapIcon, CoilIcon, Dimmer, Fan, Head, Label, Panel, PicCard, Pill, RT, Scene, Smooth, Svg, Sig, sineSig, squareSig, stairSig, traceD, traceFill } from "./Parts";
import { FONT } from "./fonts";

/* ====================== S5: stair-step wave + harmonics (66.6 - 88.9) ====================== */
export const S5: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s5;
  const mid = 840, amp = 190, sp = 240, x0 = 40, P = 2.2;
  const tPause = w("p03s00", "pausing"), tStair = w("p03s01", "stair"), tExtra = w("p03s02", "extra"), tHarm = w("p03s02", "harmonics");
  const tMotor = w("p03s03", "Motors"), tDim = w("p03s03", "dimmers"), tAct = w("p03s03", "act");
  const sig: Sig = (tau) => (tau < tPause ? squareSig(0.55)(tau) : stairSig(P)(tau));
  const d = traceD(sig, t, x0, sp, 1000, mid, amp);
  const ghost = traceD(sineSig(P, -Math.PI / 4), t, x0, sp, 1000, mid, amp);
  const jx = 2.2 * Math.sin(t * 61);
  // spectrum
  const base = 1660, bx = [230, 400, 570, 740, 910], bh = [370, 150, 105, 70, 46];
  const flick = 0.55 + 0.45 * Math.sin(t * 38) * Math.sin(t * 23);
  const tickBlink = Math.floor(t * 3) % 2 === 0;
  const spectrumOut = tMotor - 0.1;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={80} lh={104} out={w("p03s01", "That")}
          lines={[{ text: "Budget inverters", at: w("p03s00", "budget") }, { text: "soften the jolt", at: w("p03s00", "soften") }, { text: "by pausing at zero", at: tPause, c: SPARK }]} />
        <Head t={t} y={190} s={80} lh={104} out={w("p03s02", "It")}
          lines={[{ text: "That makes a", at: w("p03s01", "That") + 0.1 }, { text: "stair-step wave.", at: tStair, c: ROUGH }]} />
        <Head t={t} y={190} s={80} lh={104} out={tMotor - 0.05}
          lines={[{ text: "Gentler, but", at: w("p03s02", "It") + 0.1 }, { text: "extra frequencies", at: tExtra, c: ROUGH }, { text: "= harmonics", at: tHarm, c: TEXT }]} />
        <Head t={t} y={190} s={80} lh={104}
          lines={[{ text: "Hot, noisy motors", at: tMotor }, { text: "Glitchy dimmers", at: tDim }, { text: "Confused clocks", at: w("p03s03", "digital") }]} />
        <Panel x={20} y={560} w={1040} h={560} />
        <Axis x0={40} x1={1040} y={mid} />
        {t >= tStair - 0.05 && <path d={ghost} fill="none" stroke={GOOD} strokeWidth={7} strokeDasharray="4 14" strokeLinecap="round" opacity={0.7 * appear(t, tStair)} />}
        <g transform={`translate(${jx} 0)`}><Chroma d={d} w={13} /></g>
        <Pill t={t} at={tPause} cx={540} cy={1210} text="PAUSE AT ZERO" c={SPARK} s={36} out={tStair - 0.05} />
        <Pill t={t} at={tStair} cx={540} cy={1210} text="STAIR-STEP WAVE" c={ROUGH} s={36} out={tExtra - 0.1} />
        {/* spectrum */}
        {t >= tExtra - 0.05 && t < spectrumOut + 0.3 && (
          <g opacity={1 - prog(t, spectrumOut, spectrumOut + 0.25)}>
            <line x1={150} y1={base} x2={1000} y2={base} stroke={TEXT} strokeWidth={6} strokeLinecap="round" />
            {bx.map((x, i) => {
              const at = i === 0 ? tExtra : w("p03s02", "unwanted") + 0.12 * (i - 1);
              const p = eo(prog(t, at, at + 0.35));
              return <rect key={i} x={x - 42} y={base - bh[i] * p} width={84} height={bh[i] * p} rx={12} fill={i === 0 ? GOOD : ROUGH} />;
            })}
            <Label t={t} at={tExtra} x={230} y={base + 64} text="WANTED" c={GOOD} s={30} />
            <Label t={t} at={w("p03s02", "unwanted")} x={655} y={base + 64} text="EXTRA FREQUENCIES" c={ROUGH} s={30} />
            <Pill t={t} at={tHarm} cx={660} cy={1300} text="HARMONICS" c={ROUGH} s={40} />
          </g>
        )}
        {/* effects */}
        {t >= tDim && (
          <g>
            <g opacity={appear(t, tDim)}><Dimmer cx={740} cy={1330} s={1.6} flick={t >= tAct ? flick : 1} /></g>
            <g opacity={appear(t, w("p03s03", "digital"))}><Clock cx={770} cy={1670} s={1.8} text={t >= tAct && tickBlink ? "88:88" : "12:00"} bad={t >= tAct} /></g>
          </g>
        )}
      </Svg>
      <PicCard t={t} at={tMotor} src="fan_inverter" cx={300} cy={1500} cw={400} rot={-2} shake={2.5} />
    </Scene>
  );
};

/* ====================== S6: the pure sine trick (88.9 - 116.5) ====================== */
export const S6: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s6;
  const mid = 1130, amp = 190, x0 = 300, per = 520, step = 14;
  const tChip = w("p04s01", "chip"), tThou = w("p04s01", "thousands"), tChg = w("p04s01", "changes");
  const tShort = w("p04s02", "Short"), tLong = w("p04s02", "longer"), tWave = w("p04s02", "wave");
  const tCoil = w("p04s03", "coil"), tCap = w("p04s03", "capacitor"), tBlend = w("p04s03", "blend"), tSmooth = w("p04s03", "smooth"), tVery = w("p04s03", "very");
  const sweep0 = tBlend, sweep1 = tBlend + 2.7;
  const xr = lerp(x0, x0 + per, eio(prog(t, sweep0, sweep1)));
  const swept = t >= sweep0;
  const ringShow = appear(t, tCoil - 0.2);
  const flick = t >= tChip ? 0.6 + 0.4 * Math.abs(Math.sin(t * 40)) : 0.85;
  // modulated bars
  const bars: React.ReactNode[] = [];
  const nb = Math.floor(per / step);
  for (let i = 0; i < nb; i++) {
    const x = x0 + i * step;
    const ph = ((i * step + step / 2) / per) * 2 * Math.PI, s = Math.sin(ph);
    const tb = tChg + i * 0.07;
    const k = eo(prog(t, tb, tb + 0.3));
    const wd = Math.max(2, (step - 3) * Math.abs(s)) * k;
    if (swept && x + step / 2 < xr) continue;
    bars.push(<rect key={i} x={x + (step - wd) / 2} y={s >= 0 ? mid - amp : mid} width={wd} height={amp} rx={wd / 2} fill="url(#sliver)" opacity={0.95} />);
  }
  // uniform stream
  const uni: React.ReactNode[] = [];
  const uo = appear(t, tThou) * (1 - prog(t, tChg, tChg + 0.9));
  if (uo > 0.01) for (let i = 0; i < 26; i++) {
    const x = x0 + ((i * 20 + t * 180) % per);
    uni.push(<rect key={i} x={x} y={mid - amp * 0.8} width={7} height={amp * 0.8} rx={3.5} fill="url(#sliver)" opacity={uo} />);
  }
  const smoothD = (xa: number, xb: number) => { let d = ""; for (let x = xa; x <= xb; x += 4) d += `${x === xa ? "M" : "L"}${x} ${mid - amp * Math.sin(((x - x0) / per) * 2 * Math.PI)} `; return d; };
  const smoothEnd = t < sweep1 ? xr : lerp(x0 + per, 1070, eo(prog(t, sweep1 - 0.1, sweep1 + 0.9)));
  const sh = 0.6 + 0.4 * Math.sin(t * 6);
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={88} lh={104} out={w("p04s01", "Instead") - 0.05}
          lines={[{ text: "A smarter trick:", at: a + 0.1 }, { text: "pure sine wave.", at: w("p04s00", "pure"), c: GOOD }]} />
        <Head t={t} y={190} s={88} lh={104} out={tChg - 0.1}
          lines={[{ text: "Flip the switches", at: w("p04s01", "Instead") }, { text: "thousands of times", at: tThou, c: DC }, { text: "every second.", at: w("p04s01", "every") }]} />
        <Head t={t} y={190} s={88} lh={104} out={tCoil - 0.2}
          lines={[{ text: "Change how long", at: tChg }, { text: "each switch stays on.", at: w("p04s01", "each"), c: DC }]} />
        <Head t={t} y={190} s={88} lh={104}
          lines={[{ text: "Coil + capacitor:", at: tCoil - 0.1 }, { text: "blend the pulses", at: tBlend, c: GOOD }, { text: "into a smooth curve.", at: tSmooth, c: GOOD }]} />
        {/* DC beam in, slicer */}
        <g opacity={appear(t, a + 0.1)}>
          <line x1={0} y1={mid} x2={246} y2={mid} stroke={DC} strokeWidth={40} filter="url(#glow)" />
          <rect x={256} y={mid - amp - 50} width={12} height={2 * amp + 100} rx={6} fill={TEXT} opacity={flick} />
          <rect x={236} y={mid - amp - 70} width={52} height={14} rx={7} fill={M2} stroke={TEXT} strokeWidth={3} />
          <rect x={236} y={mid + amp + 56} width={52} height={14} rx={7} fill={M2} stroke={TEXT} strokeWidth={3} />
        </g>
        <Label t={t} at={a + 0.2} x={110} y={mid + 100} text="DC" c={DC} />
        {t >= tChip && (
          <g opacity={appear(t, tChip)}>
            <line x1={262} y1={mid - amp - 70} x2={262} y2={mid - amp - 120} stroke={TEXT} strokeWidth={5} />
            <ChipIcon cx={262} cy={mid - amp - 175} s={1.05} />
          </g>
        )}
        <Axis x0={x0} x1={x0 + per} y={mid} />
        <g filter="url(#glowS)">{uni}</g>
        <g filter="url(#glowS)">{bars}</g>
        {/* callouts */}
        {t >= tShort && t < tCoil && (
          <g>
            <g opacity={appear(t, tShort)}>
              <line x1={x0 + per / 2} y1={mid + 24} x2={x0 + per / 2} y2={mid + amp + 80} stroke={SPARK} strokeWidth={5} />
              <Pill t={t} at={tShort} cx={x0 + per / 2} cy={mid + amp + 135} text="SHORT near zero" c={SPARK} s={32} />
            </g>
            <Pill t={t} at={tLong} cx={x0 + per * 0.25} cy={mid - amp - 70} text="LONG at the top" c={DC} s={32} />
            <Pill t={t} at={w("p04s02", "bottom")} cx={x0 + per * 0.75} cy={mid + amp + 70} text="and the bottom" c={DC} s={32} />
          </g>
        )}
        {/* ghost real wave */}
        {t >= tWave && t < tCoil && <path d={smoothD(x0, x0 + per)} fill="none" stroke={GOOD} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" opacity={0.8 * appear(t, tWave)} />}
        {/* filter parts */}
        <g opacity={appear(t, tCoil)}><CoilIcon cx={440} cy={mid - amp - 145} s={1.0} /></g>
        <Label t={t} at={tCoil} x={440} y={mid - amp - 70} text="COIL" c={TEXT} s={30} />
        <g opacity={appear(t, tCap)}><CapIcon cx={680} cy={mid - amp - 145} s={1.0} /></g>
        <Label t={t} at={tCap} x={680} y={mid - amp - 70} text="CAPACITOR" c={TEXT} s={30} />
        {/* smooth result */}
        {swept && <Smooth d={smoothD(x0, Math.min(smoothEnd, 1070))} w={18} />}
        {swept && t >= sweep1 - 0.1 && (
          <path d={smoothD(x0 + per, Math.min(smoothEnd, 1070))} fill="none" stroke={GOOD} strokeWidth={0} />
        )}
        {/* glass ring */}
        <g opacity={ringShow * (t > sweep1 + 0.6 ? 1 - prog(t, sweep1 + 0.6, sweep1 + 1.0) : 1)}>
          <ellipse cx={xr} cy={mid} rx={58} ry={amp + 80} fill="#6A8FA8" fillOpacity={0.18} stroke="#6A8FA8" strokeOpacity={0.9} strokeWidth={6} />
          <path d={`M ${xr - 30} ${mid - amp - 30} A 58 ${amp + 80} 0 0 1 ${xr + 6} ${mid - amp - 70}`} stroke="#fff" strokeOpacity={0.9} strokeWidth={7} fill="none" strokeLinecap="round" />
        </g>
        <Pill t={t} at={tSmooth} cx={x0 + per * 0.5} cy={mid - amp - 70} text="SMOOTH" c={GOOD} s={34} out={tVery - 0.1} />
        <RT t={t} at={tVery} x={540} y={1620} s={74} anchor="middle" c={GOOD}>Close to real wall power.</RT>
        <g opacity={appear(t, tVery)}><Check cx={540} cy={1700} s={1.2} p={appear(t, tVery + 0.3)} /></g>
      </Svg>
    </Scene>
  );
};

/* ====================== S7: the grid jobs (116.5 - 134.4) ====================== */
const Chip: React.FC<{ t: number; at: number; cx: number; n: string; text: string; active: boolean; c: string }> = ({ t, at, cx, n, text, active, c }) => {
  if (t < at) return null;
  const p = eo(prog(t, at, at + 0.35));
  return (
    <g opacity={p} transform={`translate(${cx} ${1735 + (1 - p) * 40})`}>
      <rect x={-165} y={-70} width={330} height={140} rx={28} fill={active ? c : "#E4DDCE"} stroke={active ? c : "#D8D1C2"} strokeWidth={4} />
      <text x={-130} y={16} fontFamily={FONT} fontWeight={800} fontSize={64} fill={active ? "#fff" : DIM}>{n}</text>
      <text x={-62} y={-4} fontFamily={FONT} fontWeight={800} fontSize={32} fill={active ? "#fff" : DIM}>{text.split("|")[0]}</text>
      <text x={-62} y={38} fontFamily={FONT} fontWeight={800} fontSize={32} fill={active ? "#fff" : DIM}>{text.split("|")[1]}</text>
    </g>
  );
};
export const S7: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s7;
  const j1 = w("p05s01", "It"), j2 = w("p05s02", "It"), j3 = w("p05s03", "And");
  const tHome = w("p05s00", "home"), tGrid = w("p05s00", "grid"), tExtra = w("p05s00", "extra");
  // job 1: peak power curve
  const bx0 = 110, bx1 = 990, by = 1250, bh = 480;
  const v0 = lerp(0.45, 0.62, eio(prog(t, j1 + 1.9, j1 + 2.6)));
  const curve = (u: number) => Math.exp(-Math.pow((u - v0) / 0.27, 2)) * (0.75 + 0.25 * (v0 - 0.45) / 0.17) ;
  let cd = ""; for (let i = 0; i <= 60; i++) { const u = i / 60; cd += `${i === 0 ? "M" : "L"}${bx0 + 40 + u * (bx1 - bx0 - 80)} ${by - 20 - curve(u) * (bh - 40)} `; }
  const dotU = lerp(0.12, v0, eio(prog(t, j1 + 0.4, j1 + 1.7)));
  const dotX = bx0 + 40 + dotU * (bx1 - bx0 - 80), dotY = by - 20 - curve(dotU) * (bh - 40);
  const atPeak = prog(t, j1 + 1.6, j1 + 1.8);
  // job 2: sync
  const sp = 220, P = 1.4;
  const syncP = Math.PI * (1 - eio(prog(t, j2 + 0.5, j2 + 1.8)));
  const gridD = traceD(sineSig(P), t, 60, sp, 960, 820, 100);
  const invD = traceD(sineSig(P, syncP), t, 60, sp, 960, 1090, 100);
  // job 3: toggle
  const tg = eio(prog(t, j3 + 0.25, j3 + 0.55));
  const sunR = 38 + 6 * Math.sin(t * 3);
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={84} lh={104} out={j1 - 0.05}
          lines={[{ text: "Home solar inverter", at: w("p05s00", "home") }, { text: "on the grid", at: tGrid, c: DC }, { text: "has extra jobs", at: tExtra, c: GOOD }]} />
        <Head t={t} y={190} s={84} lh={104} out={j2 - 0.05}
          lines={[{ text: "Job 1:", at: j1 + 0.05, c: DIM }, { text: "get the most power", at: w("p05s01", "most"), c: DC }]} />
        <Head t={t} y={190} s={84} lh={104} out={j3 - 0.05}
          lines={[{ text: "Job 2:", at: j2 + 0.05, c: DIM }, { text: "match the grid's rhythm", at: w("p05s02", "matches"), c: GOOD }]} />
        <Head t={t} y={190} s={84} lh={104}
          lines={[{ text: "Job 3:", at: j3 + 0.05, c: DIM }, { text: "shut off in a blackout", at: w("p05s03", "shuts"), c: ROUGH }]} />
        {/* job 1 visual */}
        {t >= j1 && t < j2 + 0.3 && (
          <g opacity={appear(t, j1) * (1 - prog(t, j2 - 0.05, j2 + 0.2))}>
            <Panel x={50} y={620} w={980} h={640} />
            <line x1={bx0} y1={by - 10} x2={bx1} y2={by - 10} stroke={TEXT} strokeWidth={5} strokeLinecap="round" />
            <line x1={bx0} y1={by - 10} x2={bx0} y2={by - bh + 10} stroke={TEXT} strokeWidth={5} strokeLinecap="round" />
            <text x={(bx0 + bx1) / 2} y={by + 34} fontFamily={FONT} fontWeight={600} fontSize={30} fill={DIM} textAnchor="middle" letterSpacing={4}>PANEL VOLTAGE</text>
            <text x={bx0 - 30} y={by - bh / 2} fontFamily={FONT} fontWeight={600} fontSize={30} fill={DIM} textAnchor="middle" letterSpacing={4} transform={`rotate(-90 ${bx0 - 30} ${by - bh / 2})`}>POWER</text>
            <path d={cd} fill="none" stroke={DC} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={dotX} cy={dotY} r={20} fill={atPeak > 0.5 ? GOOD : SPARK} stroke={TEXT} strokeWidth={5} />
            <g opacity={0.9} transform="translate(200 700)">
              <circle r={sunR} fill="#FFC53D" stroke={TEXT} strokeWidth={5} />
              {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={Math.cos(i * 0.785) * (sunR + 14)} y1={Math.sin(i * 0.785) * (sunR + 14)} x2={Math.cos(i * 0.785) * (sunR + 34)} y2={Math.sin(i * 0.785) * (sunR + 34)} stroke="#FFC53D" strokeWidth={8} strokeLinecap="round" />)}
            </g>
            <Pill t={t} at={j1 + 1.7} cx={dotX} cy={dotY - 64} text="MOST POWER" c={GOOD} s={32} />
          </g>
        )}
        {/* job 2 visual */}
        {t >= j2 && t < j3 + 0.3 && (
          <g opacity={appear(t, j2) * (1 - prog(t, j3 - 0.05, j3 + 0.2))}>
            <Panel x={20} y={620} w={1040} h={690} />
            <Axis x0={60} x1={1020} y={820} /><Axis x0={60} x1={1020} y={1090} />
            <Smooth d={gridD} w={14} c={GOOD} />
            <Smooth d={invD} w={14} c={DC} />
            <Label t={t} at={j2} x={60} y={700} text="THE GRID" c={GOOD} anchor="start" />
            <Label t={t} at={j2 + 0.1} x={60} y={1230} text="THE INVERTER" c={DC} anchor="start" />
            {t >= j2 + 1.7 && <g><Pill t={t} at={j2 + 1.7} cx={810} cy={1230} text="IN STEP" c={GOOD} s={34} /><Check cx={960} cy={1228} s={1.0} p={appear(t, j2 + 1.9)} /></g>}
          </g>
        )}
        {/* job 3 visual: toggle */}
        {t >= j3 && (
          <g opacity={appear(t, j3)}>
            <rect x={400} y={600} width={280} height={130} rx={65} fill={tg < 0.5 ? GOOD : ROUGH} stroke={TEXT} strokeWidth={6} />
            <circle cx={lerp(615, 465, tg)} cy={665} r={48} fill="#fff" stroke={TEXT} strokeWidth={5} />
            <text x={lerp(480, 600, tg)} y={683} fontFamily={FONT} fontWeight={800} fontSize={46} fill="#fff" textAnchor="middle" letterSpacing={2}>{tg < 0.5 ? "ON" : "OFF"}</text>
          </g>
        )}
        {/* job chips */}
        <Chip t={t} at={j1} cx={200} n="1" text="MOST|POWER" active={t >= j1 && t < j2} c={DC} />
        <Chip t={t} at={j2} cx={540} n="2" text="MATCH|THE GRID" active={t >= j2 && t < j3} c={GOOD} />
        <Chip t={t} at={j3} cx={880} n="3" text="SAFE|SHUT-OFF" active={t >= j3} c={ROUGH} />
      </Svg>
      <PicCard t={t} at={tHome} out={j1 - 0.05} src="solar_house" cx={540} cy={1180} cw={560} rot={-1.5} />
      <PicCard t={t} at={j3} src="blackout_crew" cx={540} cy={1170} cw={470} rot={1.5} scale={0.96} />
    </Scene>
  );
};

/* ====================== S8: closing (134.4 - end) ====================== */
export const S8: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s8;
  const mid1 = 800, mid2 = 1150, amp = 120, sp = 220, x0 = 60, P = 1.7;
  const faster = w("p06s01", "faster"), smarter = w("p06s01", "smarter"), closer = w("p06s01", "closer"), tCopy = w("p06s01", "copy");
  const tFollow = w("p06s02", "Follow");
  const ST: { a: number; b: number; L: number; c: string }[] = [
    { a: -1000, b: faster - 0.1, L: 1, c: ROUGH },
    { a: faster - 0.1, b: faster + 0.5, L: 2, c: "#DD6A2A" },
    { a: faster + 0.5, b: smarter + 0.6, L: 4, c: "#D9922B" },
    { a: smarter + 0.6, b: w("p06s01", "switching") + 0.7, L: 8, c: "#9FA33A" },
    { a: w("p06s01", "switching") + 0.7, b: closer + 0.2, L: 20, c: "#5E9B48" },
    { a: closer + 0.2, b: 1e6, L: 0, c: GOOD },
  ];
  const sinF = sineSig(P);
  const pieces = ST.map((s, i) => {
    const q: Sig = (tau) => { const v = sinF(tau); return s.L === 0 ? v : Math.round(v * s.L) / s.L; };
    const dt = 1 / 150, ta = Math.max(s.a, t - 960 / sp), tb = Math.min(s.b, t);
    if (tb <= ta) return null;
    const i0 = Math.floor((t - tb) / dt), i1 = Math.ceil((t - ta) / dt); let d = "";
    for (let k = i0; k <= i1; k++) { const tau = t - k * dt; d += `${k === i0 ? "M" : "L"}${(x0 + k * dt * sp).toFixed(1)} ${(mid2 - amp * q(tau)).toFixed(1)} `; }
    return <path key={i} d={d} fill="none" stroke={s.c} strokeWidth={s.L === 0 ? 15 : 12} strokeLinejoin="miter" strokeLinecap="butt" />;
  });
  const real = traceD(sinF, t, x0, sp, 960, mid1, amp);
  const hd = tFollow - 0.15;
  const jx = t < faster ? 2.2 * Math.sin(t * 61) : 0;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={88} lh={104} out={faster - 0.1}
          lines={[{ text: "Inverter power is", at: w("p06s00", "inverter") }, { text: "always an imitation", at: w("p06s00", "always") }, { text: "of the grid.", at: w("p06s00", "of", 1), c: DC }]} />
        <Head t={t} y={190} s={88} lh={104} out={hd}
          lines={[{ text: "Faster, smarter", at: faster }, { text: "switching =", at: w("p06s01", "switching") }, { text: "a closer copy.", at: closer, c: GOOD }]} />
        <Panel x={20} y={580} w={1040} h={720} />
        <Axis x0={x0} x1={1020} y={mid1} /><Axis x0={x0} x1={1020} y={mid2} />
        <Smooth d={real} w={14} />
        <g transform={`translate(${jx} 0)`}>{pieces}</g>
        <Label t={t} at={a + 0.1} x={70} y={636} text="THE GRID" c={GOOD} anchor="start" />
        <Label t={t} at={w("p06s00", "inverter")} x={70} y={980} text="THE INVERTER" c={ROUGH} anchor="start" />
        {t >= closer + 0.4 && <g><Check cx={950} cy={1010} s={1.1} p={appear(t, closer + 0.5)} /></g>}
        {/* wordmark */}
        <RT t={t} at={tFollow} x={540} y={1560} s={118} anchor="middle" c={DC}>Easy Go</RT>
        <RT t={t} at={w("p06s02", "for")} x={540} y={1660} s={64} anchor="middle" c={TEXT}>Follow for more.</RT>
        <Pill t={t} at={tFollow + 0.2} cx={540} cy={1770} text="FOLLOW" c={ROUGH} s={40} />
      </Svg>
    </Scene>
  );
};
