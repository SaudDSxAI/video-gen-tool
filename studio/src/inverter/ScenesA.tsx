import React from "react";
import { AbsoluteFill } from "remotion";
import { DC, DIM, GOOD, M2, OFF, ROUGH, SL2, SPARK, T, TEXT, appear, clamp, eio, eo, lerp, prog, w, ws } from "./common";
import { Axis, Battery, Bulb, Check, Chevrons, Chroma, Fan, FILL, Head, Label, Microwave, Panel, PicCard, Pill, RT, Scene, Smooth, SolarPanel, House, Svg, sineSig, squareSig, stairSig, traceD, traceFill, Sig } from "./Parts";
import { FONT } from "./fonts";

/* ====================== S1: hook (0 - 10.7) ====================== */
export const S1: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s1;
  const mid = 760, amp = 100, sp = 150;
  const cheap = w("p00s00", "cheap"), fan = w("p00s00", "fan"), mw = w("p00s00", "microwave");
  const p1 = w("p00s01", "It"), imit = w("p00s01", "imitate");
  const wall = traceD(sineSig(1.7), t, 40, sp, 480, mid, amp);
  const roughD = traceD(stairSig(1.7), t, 580, sp, 470, mid, amp);
  const jx = 2.5 * Math.sin(t * 61), jy = 2 * Math.sin(t * 47);
  const mid2 = 1400, amp2 = 120, sp2 = 200;
  const real = traceD(sineSig(1.7, -Math.PI / 4), t, 60, sp2, 960, mid2, amp2);
  const copy = traceD(stairSig(1.7), t, 60, sp2, 960, mid2, amp2);
  const pc = appear(t, cheap);
  const topOut = p1 + 0.05;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={92} lh={108} out={p1}
          lines={[{ text: "Why does a cheap", at: w("p00s00", "why") }, { text: "inverter make your", at: w("p00s00", "inverter") }, { text: "fan buzz?", at: fan, c: ROUGH }]} />
        <Head t={t} y={190} s={92} lh={108}
          lines={[{ text: "It comes down to", at: p1 + 0.2 }, { text: "how inverters", at: w("p00s01", "how") }, { text: "imitate wall power.", at: imit, c: ROUGH }]} />
        <Panel x={20} y={580} w={1040} h={380} />
        <line x1={540} y1={600} x2={540} y2={940} stroke={DIM} strokeWidth={3} strokeDasharray="4 12" />
        <Axis x0={40} x1={1040} y={mid} />
        <Smooth d={wall} w={15} />
        <g opacity={pc} transform={`translate(${jx} ${jy})`}><Chroma d={roughD} w={13} /></g>
        <Label t={t} at={0.9} x={280} y={925} text="WALL POWER" c={GOOD} />
        <Label t={t} at={cheap} x={800} y={925} text="CHEAP INVERTER" c={ROUGH} />
        {t >= imit && (
          <g>
            <Panel x={20} y={1200} w={1040} h={420} o={appear(t, imit)} />
            <g opacity={appear(t, imit)}>
              <Axis x0={60} x1={1020} y={mid2} />
              <Smooth d={real} w={15} />
              <g transform={`translate(${jx} ${jy})`}><Chroma d={copy} w={10} /></g>
            </g>
            <Label t={t} at={imit} x={70} y={1260} text="REAL WALL POWER" c={GOOD} anchor="start" />
            <Label t={t} at={w("p00s01", "electricity")} x={1010} y={1590} text="THE INVERTER'S COPY" c={ROUGH} anchor="end" />
          </g>
        )}
        {/* fan spins small in corner while cards show */}
      </Svg>
      <PicCard t={t} at={fan} out={p1} src="fan_inverter" cx={290} cy={1500} cw={400} rot={-3} shake={t < p1 ? 2.5 : 0} />
      <PicCard t={t} at={mw} out={p1} src="microwave_hot" cx={790} cy={1500} cw={400} rot={3} shake={t < p1 ? 2 : 0} />
    </Scene>
  );
};

/* ====================== S2: the sine wave (10.7 - 27.4) ====================== */
const Arrow: React.FC<{ cx: number; cy: number; dir: number; len: number; c: string; o?: number }> = ({ cx, cy, dir, len, c, o = 1 }) => (
  <g opacity={o}>
    <line x1={cx - dir * len / 2} y1={cy} x2={cx + dir * (len / 2 - 6)} y2={cy} stroke={c} strokeWidth={14} strokeLinecap="round" />
    <path d={`M${cx + dir * len / 2 - dir * 30} ${cy - 28} L${cx + dir * len / 2} ${cy} L${cx + dir * len / 2 - dir * 30} ${cy + 28}`} fill="none" stroke={c} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
export const S2: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s2;
  const mid = 900, amp = 170, sp = 240, x0 = 40;
  const tS = w("p01s01", "It"), tF = w("p01s01", "fifty"), P1 = 1.7, P2 = 0.6;
  const ph = (tau: number) => 2 * Math.PI * (tau < tF ? (tau - tS) / P1 : (tF - tS) / P1 + (tau - tF) / P2);
  const sig: Sig = (tau) => Math.sin(ph(tau));
  const len = clamp((t - tS) * sp, 0, 980);
  const sineD = len > 2 ? traceD(sig, t, x0, sp, len, mid, amp) : "";
  const flatX0 = t >= tS ? x0 + len : x0;
  const vNow = t >= tS ? sig(t) : 0;
  const hX = w("p01s02", "That"), sineW = w("p01s02", "sine"), appl = w("p01s02", "appliances");
  const dialOut = hX + 2.4;
  const hand = ((t - tF) % 1) * 2 * Math.PI;
  const notT = w("p01s00", "not");
  const xr = clamp(prog(t, notT, notT + 0.3));
  const fwd = w("p01s01", "forward"), back = w("p01s01", "back");
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={82} lh={104} out={tS}
          lines={[{ text: "Wall power", at: a + 0.1 }, { text: "is not a straight line", at: w("p01s00", "straight"), c: DC }]} />
        <Head t={t} y={190} s={92} lh={108} out={hX}
          lines={[{ text: "It swings", at: w("p01s01", "swings") }, { text: "forward and back", at: fwd }, { text: "50 or 60 times a second", at: tF, c: GOOD }]} />
        <Head t={t} y={190} s={92} lh={108}
          lines={[{ text: "That's a", at: hX + 0.2 }, { text: "sine wave.", at: sineW, c: GOOD }, { text: "Appliances expect it.", at: appl }]} />
        <Panel x={20} y={650} w={1040} h={520} />
        <Axis x0={40} x1={1040} y={mid} />
        {/* the straight line (before the swing) */}
        <g>
          <line x1={flatX0} y1={mid} x2={1010} y2={mid} stroke={DC} strokeWidth={16} strokeLinecap="round" opacity={t < tS ? appear(t, a + 0.3) : 1} />
          {t < tS + 0.5 && <path d={`M980 ${mid - 34} L1030 ${mid} L980 ${mid + 34}`} fill="none" stroke={DC} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" opacity={t < tS ? appear(t, a + 0.3) : 1 - prog(t, tS, tS + 0.4)} />}
        </g>
        {t >= notT && t < tS + 0.15 && (
          <g opacity={(1 - prog(t, tS - 0.1, tS + 0.1))} transform={`translate(540 ${mid}) scale(${0.6 + 0.4 * xr})`}>
            <line x1={-80} y1={-80} x2={80} y2={80} stroke={ROUGH} strokeWidth={26} strokeLinecap="round" />
            <line x1={80} y1={-80} x2={-80} y2={80} stroke={ROUGH} strokeWidth={26} strokeLinecap="round" />
          </g>
        )}
        {sineD && <Smooth d={sineD} w={t >= sineW ? 20 : 15} />}
        {/* forward / back indicators */}
        <g opacity={appear(t, fwd)}>
          <Arrow cx={170} cy={1105} dir={1} len={110} c={GOOD} o={0.25 + 0.75 * clamp(vNow * 2)} />
          <text x={250} y={1118} fontFamily={FONT} fontWeight={600} fontSize={34} fill={GOOD} letterSpacing={3} opacity={0.35 + 0.65 * clamp(vNow * 2)}>FORWARD</text>
        </g>
        <g opacity={appear(t, back)}>
          <Arrow cx={910} cy={1105} dir={-1} len={110} c={DC} o={0.25 + 0.75 * clamp(-vNow * 2)} />
          <text x={830} y={1118} fontFamily={FONT} fontWeight={600} fontSize={34} fill={DC} letterSpacing={3} textAnchor="end" opacity={0.35 + 0.65 * clamp(-vNow * 2)}>BACK</text>
        </g>
        <Pill t={t} at={sineW} cx={540} cy={725} text="SINE WAVE" c={GOOD} s={38} />
        {/* stopwatch for "fifty or sixty times every second" */}
        {t >= tF && t < dialOut + 0.3 && (
          <g opacity={appear(t, tF) * (1 - prog(t, dialOut, dialOut + 0.25))}>
            <circle cx={540} cy={1480} r={150} fill="#F7F3EA" stroke={TEXT} strokeWidth={7} />
            {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={540 + 130 * Math.sin((i / 12) * 2 * Math.PI)} y1={1480 - 130 * Math.cos((i / 12) * 2 * Math.PI)} x2={540 + 144 * Math.sin((i / 12) * 2 * Math.PI)} y2={1480 - 144 * Math.cos((i / 12) * 2 * Math.PI)} stroke={TEXT} strokeWidth={6} />)}
            <line x1={540} y1={1480} x2={540 + 112 * Math.sin(hand)} y2={1480 - 112 * Math.cos(hand)} stroke={ROUGH} strokeWidth={9} strokeLinecap="round" />
            <circle cx={540} cy={1480} r={12} fill={TEXT} />
            <rect x={520} y={1310} width={40} height={20} rx={5} fill={TEXT} />
            <text x={540} y={1690} fontFamily={FONT} fontWeight={600} fontSize={38} fill={DIM} textAnchor="middle" letterSpacing={4}>ONE SECOND</text>
          </g>
        )}
        {/* appliances built for it */}
        {t >= appl && (
          <g>
            <g opacity={appear(t, appl)}><Bulb cx={200} cy={1470} s={1.6} /></g>
            <g opacity={appear(t, w("p01s02", "are"))}><Fan cx={540} cy={1470} r={78} rot={t * 300} t={t} hot={false} /></g>
            <g opacity={appear(t, w("p01s02", "built"))}><Microwave cx={880} cy={1470} s={1.6} /></g>
            <Check cx={290} cy={1590} s={1.1} p={appear(t, w("p01s02", "appliances") + 0.4)} />
            <Check cx={540} cy={1620} s={1.1} p={appear(t, w("p01s02", "are") + 0.3)} />
            <Check cx={970} cy={1590} s={1.1} p={appear(t, w("p01s02", "built") + 0.3)} />
          </g>
        )}
      </Svg>
    </Scene>
  );
};

/* ====================== S3: DC -> inverter -> AC (27.4 - 42.5) ====================== */
export const S3: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s3;
  const mid = 1070;
  const solar = a + 0.05, batt = w("p01s03", "batteries"), diff = w("p01s03", "different");
  const they = w("p01s04", "They"), push = w("p01s04", "push"), one = w("p01s04", "one");
  const home = w("p01s05", "home"), inv = w("p01s05", "inverter"), flip = w("p01s05", "flip"), back = w("p01s05", "back"), fast = w("p01s05", "fast");
  const flipDir: 1 | -1 = Math.floor((t - flip) / 0.45) % 2 === 0 ? 1 : -1;
  const sw = t >= fast ? Math.floor((t - fast) / 0.18) % 2 : -1;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={190} s={92} lh={108} out={they}
          lines={[{ text: "Solar panels and", at: solar }, { text: "batteries are", at: batt }, { text: "different.", at: diff, c: DC }]} />
        <Head t={t} y={190} s={92} lh={108} out={w("p01s05", "So")}
          lines={[{ text: "They only push", at: they + 0.2 }, { text: "one way: DC.", at: one, c: DC }]} />
        <Head t={t} y={190} s={92} lh={108}
          lines={[{ text: "To run your home,", at: w("p01s05", "So") + 0.2 }, { text: "flip it back", at: flip }, { text: "and forth.", at: back, c: GOOD }]} />
        {/* sources */}
        <g opacity={appear(t, solar)}><SolarPanel cx={130} cy={mid - 130} s={1.15} /></g>
        <g opacity={appear(t, batt)}><Battery cx={130} cy={mid + 120} s={1.15} /></g>
        <Pill t={t} at={diff} cx={335} cy={mid - 110} text="DC" c={DC} s={38} />
        {/* DC beam */}
        {t >= push && (
          <g opacity={appear(t, push)}>
            <line x1={235} y1={mid} x2={t >= inv ? 420 : 820} y2={mid} stroke={DC} strokeWidth={34} strokeLinecap="round" filter="url(#glowS)" />
            <Chevrons x0={250} x1={t >= inv ? 410 : 810} y={mid} dir={1} t={t} c="#fff" n={t >= inv ? 3 : 7} />
          </g>
        )}
        {/* house */}
        <g opacity={appear(t, home)}><House cx={940} cy={mid + 10} s={1.1} lit={t >= flip + 0.3} /></g>
        {/* inverter box */}
        {t >= inv && (
          <g opacity={appear(t, inv)} transform={`translate(540 ${mid}) scale(${0.85 + 0.15 * appear(t, inv)})`}>
            <rect x={-120} y={-150} width={240} height={300} rx={26} fill="#F7F3EA" stroke={TEXT} strokeWidth={6} />
            <g transform="translate(0 -20)">
              <line x1={-60} y1={-70} x2={-60} y2={70} stroke={DIM} strokeWidth={5} /><line x1={60} y1={-70} x2={60} y2={70} stroke={DIM} strokeWidth={5} /><line x1={-60} y1={0} x2={60} y2={0} stroke={DIM} strokeWidth={5} />
              {[[-60, -42, 0], [-60, 42, 1], [60, -42, 1], [60, 42, 0]].map(([x, y, pair], i) => {
                const on = sw >= 0 ? sw === pair : false;
                return <rect key={i} x={x - 20} y={y - 20} width={40} height={40} rx={8} fill={on ? GOOD : OFF} stroke={on ? GOOD : DIM} strokeWidth={4} />;
              })}
            </g>
            <text x={0} y={122} fontFamily={FONT} fontWeight={800} fontSize={34} fill={TEXT} textAnchor="middle" letterSpacing={3}>INVERTER</text>
          </g>
        )}
        {/* AC output beam, direction flips */}
        {t >= flip && (
          <g opacity={appear(t, flip)}>
            <line x1={665} y1={mid} x2={835} y2={mid} stroke={flipDir === 1 ? DC : GOOD} strokeWidth={34} strokeLinecap="round" filter="url(#glowS)" />
            <Chevrons x0={680} x1={825} y={mid} dir={flipDir} t={t} c="#fff" n={3} />
          </g>
        )}
        <Pill t={t} at={flip} cx={750} cy={mid - 110} text="AC" c={GOOD} s={38} />
        {/* big forward / back arrows */}
        {t >= flip && (
          <g opacity={appear(t, flip)}>
            <Arrow cx={300} cy={1480} dir={1} len={300} c={DC} o={flipDir === 1 ? 1 : 0.2} />
            <Arrow cx={780} cy={1480} dir={-1} len={300} c={GOOD} o={flipDir === -1 ? 1 : 0.2} />
            <Label t={t} at={flip} x={300} y={1580} text="FORWARD" c={DC} />
            <Label t={t} at={back} x={780} y={1580} text="BACK" c={GOOD} />
          </g>
        )}
      </Svg>
    </Scene>
  );
};

/* ====================== S4: the H-bridge (42.5 - 66.6) ====================== */
export const S4: React.FC<{ t: number }> = ({ t }) => {
  const [a, b] = T.s4;
  const tA = w("p02s01", "Close"), tB = w("p02s02", "Close"), tF = w("p02s03", "Do");
  const hp = 0.3;
  const vB: Sig = (tau) => (tau < tA ? 0 : tau < tB ? 1 : tau < tF ? -1 : Math.floor((tau - tF) / hp) % 2 === 0 ? 1 : -1);
  const v = vB(t);
  const four = w("p02s00", "four"), letter = w("p02s00", "letter"), appl = w("p02s00", "appliance"), mid = w("p02s00", "middle");
  const BX = 540, BY = 580, HW = 190, HH = 150;
  const closed = (name: string) => (name === "TL" || name === "BR" ? v === 1 : v === -1);
  const sw: [string, number, number, string][] = [["TL", -HW, -75, "A"], ["BL", -HW, 75, "B"], ["TR", HW, -75, "B"], ["BR", HW, 75, "A"]];
  const path = v === 1 ? `M${-HW} ${-HH} L${-HW} 0 L${HW} 0 L${HW} ${HH}` : v === -1 ? `M${HW} ${-HH} L${HW} 0 L${-HW} 0 L${-HW} ${HH}` : "";
  const hAlpha = 0.11 * prog(t, letter, letter + 0.3) * (1 - prog(t, mid, mid + 0.4));
  // output
  const BLX = 330, X0 = 480, sp = 250, mid2 = 1150, amp = 150;
  const len = clamp((t - tA) * sp, 0, 590);
  const sqD = len > 2 ? traceD(vB, t, X0, sp, len, mid2, amp) : "";
  const jolt = t > w("p02s03", "boxy") ? 3 * Math.sin(t * 55) : 0;
  const harsh = w("p02s03", "harsh"), curb = w("p02s03", "like");
  const botTop = v === -1, botBot = v === 1;
  const blade = (closedB: boolean, up: boolean) => {
    const gap = closedB ? 4 : 64;
    return up ? mid2 - gap - 300 : mid2 + gap;
  };
  // wheel over curbs
  const roadY = 1760, wr = 36;
  const hh = (x: number) => { const q = ((x % 400) + 400) % 400; return q < 180 ? 0 : q < 200 ? ((q - 180) / 20) * 38 : q < 380 ? 38 : 38 * (1 - (q - 380) / 20); };
  const wx = 60 + (((t - curb) * 230) % 960 + 960) % 960;
  const roadD = (() => { let d = ""; for (let x = 40; x <= 1040; x += 4) d += `${x === 40 ? "M" : "L"}${x} ${roadY - hh(x)} `; return d; })();
  const wy = roadY - hh(wx) - wr - 2;
  return (
    <Scene t={t} from={a} to={b}>
      <Svg>
        <Head t={t} y={150} s={64} lh={92} lines={[{ text: "The simplest way:", at: a + 0.1, c: DIM }, { text: "four switches in an H", at: four, c: TEXT }]} />
        <g transform={`translate(${BX} ${BY}) scale(1.12)`}>
          <text x={0} y={190} fontFamily={FONT} fontWeight={800} fontSize={620} fill={TEXT} opacity={hAlpha} textAnchor="middle">H</text>
          <g opacity={appear(t, four)}>
            <g stroke={DIM} strokeWidth={6} fill="none" strokeLinecap="round">
              <line x1={-HW} y1={-HH} x2={HW} y2={-HH} /><line x1={-HW} y1={HH} x2={HW} y2={HH} />
              <line x1={-HW} y1={-HH} x2={-HW} y2={HH} /><line x1={HW} y1={-HH} x2={HW} y2={HH} />
              <line x1={-HW} y1={0} x2={HW} y2={0} stroke={TEXT} />
            </g>
            <text x={0} y={-HH - 24} fontFamily={FONT} fontWeight={800} fontSize={34} fill={DC} textAnchor="middle" letterSpacing={2}>+ DC</text>
            <text x={0} y={HH + 52} fontFamily={FONT} fontWeight={800} fontSize={34} fill={DC} textAnchor="middle" letterSpacing={2}>- DC</text>
          </g>
          {path && <path d={path} fill="none" stroke={DC} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="26 22" strokeDashoffset={-t * 120} filter="url(#glowS)" />}
          {sw.map(([n, x, y, pair], i) => {
            const on = closed(n); const pp = appear(t, four + 0.15 * i);
            return (
              <g key={n} opacity={pp} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * pp})`}>
                <rect x={-30} y={-30} width={60} height={60} rx={12} fill={on ? GOOD : OFF} stroke={on ? GOOD : DIM} strokeWidth={5} />
                <text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill={on ? "#fff" : DIM} textAnchor="middle">{pair}</text>
              </g>
            );
          })}
          <g opacity={appear(t, appl)}>
            <rect x={-72} y={-34} width={144} height={68} rx={34} fill={BG0} stroke={TEXT} strokeWidth={5} />
            <text x={0} y={13} fontFamily={FONT} fontWeight={800} fontSize={36} fill={TEXT} textAnchor="middle" letterSpacing={2}>LOAD</text>
          </g>
        </g>
        <Pill t={t} at={tA} cx={150} cy={580} text="PAIR A" c={GOOD} s={36} out={tB - 0.05} />
        <Pill t={t} at={tB} cx={930} cy={580} text="PAIR B" c={DC} s={36} out={tF - 0.05} />
        {/* DC beam into guillotine blades */}
        <line x1={0} y1={mid2} x2={BLX + 8} y2={mid2} stroke={DC} strokeWidth={44} filter="url(#glow)" opacity={appear(t, four)} />
        <Label t={t} at={four} x={110} y={mid2 + 100} text="DC" c={DC} />
        <g opacity={appear(t, tA - 0.3)}>
          <rect x={BLX} y={blade(botTop, true)} width={120} height={300} rx={10} fill="url(#metal)" stroke={TEXT} strokeWidth={3} />
          <rect x={BLX} y={blade(botTop, true) + 300 - 22} width={120} height={22} fill={ROUGH} />
          <rect x={BLX} y={blade(botBot, false)} width={120} height={300} rx={10} fill="url(#metal)" stroke={TEXT} strokeWidth={3} />
          <rect x={BLX} y={blade(botBot, false)} width={120} height={22} fill={ROUGH} />
        </g>
        {sqD && (
          <g>
            <path d={traceFill(sqD, X0, X0 + len, mid2)} fill="url(#slabG)" opacity={0.55} />
            <Axis x0={X0} x1={1050} y={mid2} />
            <g transform={`translate(${jolt} 0)`}><Chroma d={sqD} w={12} /></g>
          </g>
        )}
        <Label t={t} at={w("p02s03", "wave")} x={1040} y={mid2 + 250} text="SQUARE WAVE" c={ROUGH} anchor="end" />
        <RT t={t} at={harsh} x={540} y={1600} s={84} anchor="middle" c={ROUGH}>Harsh. Boxy.</RT>
        {t >= curb && (
          <g opacity={appear(t, curb)}>
            <path d={roadD} fill="none" stroke={TEXT} strokeWidth={8} strokeLinejoin="round" />
            <g transform={`translate(${wx} ${wy}) rotate(${(wx / wr) * 57.3})`}>
              <circle r={wr} fill="#2A2F2C" stroke={TEXT} strokeWidth={5} /><circle r={wr * 0.45} fill={M2} />
              {[0, 1, 2, 3].map((i) => <line key={i} x1={0} y1={0} x2={0} y2={-wr * 0.9} transform={`rotate(${i * 90})`} stroke={M2} strokeWidth={4} />)}
            </g>
          </g>
        )}
      </Svg>
    </Scene>
  );
};
const BG0 = "#EDE8DE";
