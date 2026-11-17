import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, SEC_END, SEC_START, wordAt as w } from "./common";
import { Bar } from "./Scenes2";
import { Bg, Chip, CropTop, Droplet, FULL, FullPhoto, Tag, Title, WeedTop, useT } from "./Parts";

export const s5Times = () => ({
  sprayer: w(5, "sprayer"), instead: w(5, "instead"), bar: w(5, "bar"), nozzles: w(5, "nozzles"), motor: w(5, "motor"), direction: w(5, "direction"),
  forward: w(5, "forward"), back: w(5, "back"), left: w(5, "left"), right: w(5, "right"), angle: w(5, "angle"),
  up: w(5, "up"), down: w(5, "down"), lower: w(5, "lower"), exact: w(5, "exact"), higher: w(5, "higher"), ground: w(5, "ground"),
  twenty: w(5, "20"), shares: w(5, "shares"), aims: w(5, "aims"), tiny: w(5, "tiny"), rolling: w(5, "rolling"), stop: w(5, "stop"),
  cut: w(5, "cut"), depends: w(5, "depends"), windy: w(5, "windy"), thick: w(5, "thick"),
});

const NZ = 9;
const NCOL = ["#4fd8ff", "#7dffb0", "#ffd84d", "#ff9f6b", "#c79bff", "#8cf3ff", "#c8ff6b", "#f0f4a0", "#9ec1ff"];
const GROUND = 880;

/* ------------------------------------------------ front view of the nozzle row */
const Stalk: React.FC<{ x: number; weed?: boolean; s?: number; o?: number }> = ({ x, weed, s = 1, o = 1 }) => (
  <g transform={`translate(${x},${GROUND}) scale(${s})`} opacity={o}>
    {weed ? (
      <g>
        <path d="M0 0 C 0 -30 -2 -50 0 -78" stroke={MAGENTA} strokeWidth={6} fill="none" strokeLinecap="round" />
        {[[-30, -62, -28], [30, -66, 28], [0, -92, 0]].map(([lx, ly, rt], i) => <ellipse key={i} cx={lx} cy={ly} rx={26} ry={11} fill={MAGENTA} opacity={0.8} transform={`rotate(${rt} ${lx} ${ly})`} />)}
      </g>
    ) : (
      <g>
        <path d="M0 0 C -4 -30 -8 -55 -24 -92 M0 0 C 6 -34 14 -60 30 -98" stroke={GREEN} strokeWidth={7} fill="none" strokeLinecap="round" />
        <ellipse cx={-30} cy={-96} rx={30} ry={9} fill={GREEN} opacity={0.85} transform="rotate(-30 -30 -96)" />
        <ellipse cx={38} cy={-102} rx={30} ry={9} fill={GREEN} opacity={0.85} transform="rotate(30 38 -102)" />
      </g>
    )}
  </g>
);

const NozzleFront: React.FC<{ t: number; barY: number; ang: number[]; spray: number[]; reveal: number[]; servo: number; hl?: number }> = ({ t, barY, ang, spray, reveal, servo, hl = -1 }) => {
  const cx = 960;
  return (
    <g>
      <path d={`M 120 ${GROUND} H 1800`} stroke="#5a4130" strokeWidth={5} />
      <rect x={120} y={GROUND} width={1680} height={90} fill="#2b1f18" />
      {/* plants */}
      {Array.from({ length: 22 }).map((_, j) => <Stalk key={j} x={150 + j * 78 + (rnd(j) - 0.5) * 20} weed={[3, 8, 12, 17].includes(j)} s={0.9 + rnd(j + 9) * 0.3} />)}
      {/* rails */}
      {[cx - 700, cx + 700].map((rx, i) => (
        <g key={i} opacity={reveal[0] > 0 ? 1 : 0}>
          <rect x={rx - 9} y={110} width={18} height={GROUND - 110} rx={6} fill="#10161a" stroke={AMBER} strokeWidth={4} />
          <rect x={rx - 24} y={barY - 12} width={48} height={52} rx={8} fill="#10161a" stroke={SUN} strokeWidth={4} />
        </g>
      ))}
      {/* bar */}
      <rect x={cx - 700} y={barY} width={1400} height={30} rx={10} fill="#10161a" stroke={AMBER} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(reveal[0] * 1.0)} />
      {Array.from({ length: NZ }).map((_, i) => {
        const nx = cx - 600 + i * 150;
        const a = (ang[i] ?? 0) * (Math.PI / 180);
        const jy = barY + 96;
        const tx = nx + Math.sin(a) * 66, ty = jy + Math.cos(a) * 66;
        const sp = spray[i] ?? 0;
        const dist = Math.max(10, GROUND - ty);
        const hit = tx + Math.tan(a) * dist;
        const hw = 10 + dist * 0.14;
        const rv = clamp(reveal[i + 1] ?? 0);
        const gl = servo * (0.5 + 0.5 * Math.sin(t * 8 + i));
        return (
          <g key={i} opacity={rv} transform={`translate(0,${(1 - eo(rv)) * -40})`}>
            {sp > 0.02 && <path d={`M ${tx - 5} ${ty} L ${hit - hw * sp} ${GROUND} L ${hit + hw * sp} ${GROUND} L ${tx + 5} ${ty} Z`} fill={CYAN} opacity={0.34} />}
            {sp > 0.02 && Array.from({ length: 10 }).map((_, d) => { const p = ((t * 2.2 + rnd(d + i) + d / 10) % 1); return <circle key={d} cx={lerp(tx, hit, p) + (rnd(d + 3 * i) - 0.5) * hw * p * sp * 1.4} cy={lerp(ty, GROUND, p)} r={3.2} fill={CYAN2} opacity={sp * (1 - p * 0.4)} />; })}
            <rect x={nx - 34} y={barY + 32} width={68} height={52} rx={10} fill="rgba(255,176,32,0.1)" stroke={mixc(AMBER, SUN, gl)} strokeWidth={4.5 + gl * 2} />
            {servo > 0 && <path d={`M ${nx - 16} ${barY + 58} h 32 M ${nx - 10} ${barY + 46} h 20 M ${nx - 10} ${barY + 70} h 20`} stroke={SUN} strokeWidth={3} opacity={0.4 + 0.6 * servo} />}
            <circle cx={nx} cy={jy} r={13} fill="#10161a" stroke={i === hl ? SUN : AMBER} strokeWidth={5} />
            <path d={`M ${nx} ${jy} L ${tx} ${ty}`} stroke={AMBER} strokeWidth={13} strokeLinecap="round" />
            <circle cx={tx} cy={ty} r={7} fill="#10161a" stroke={CYAN2} strokeWidth={3} />
            {i === hl && <path d={`M ${nx - 54} ${jy} A 54 54 0 0 0 ${nx + 54} ${jy}`} fill="none" stroke={SUN} strokeWidth={3} strokeDasharray="6 7" />}
          </g>
        );
      })}
    </g>
  );
};
const mixc = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

/** top-down: twenty weeds shared between nine nozzles */
const WEEDS20 = (() => {
  const a = Array.from({ length: 20 }).map((_, j) => ({ x0: 1010 + j * 86 + rnd(j) * 30, y: 250 + rnd(j + 40) * 610 }));
  const order = [...a.keys()].sort((p, q) => a[p].y - a[q].y);
  const noz: number[] = new Array(20);
  order.forEach((idx, rank) => { noz[idx] = Math.min(NZ - 1, Math.floor((rank * NZ) / 20)); });
  return a.map((e, j) => ({ ...e, n: noz[j] }));
})();
const NY = (i: number) => 250 + i * 75;
const BAR_X = 900;
const SPEED = 150;
/** exact moments each of the 20 weeds is sprayed (used by the sound track) */
export const fireTimes = () => WEEDS20.map((e) => (e.x0 - 1090) / SPEED + (w(5, "aims") - 1.0)).sort((p, q) => p - q);

export const S5: React.FC = () => {
  const t = useT();
  const k = s5Times();
  const fade = (a: number, b: number) => prog(t, a, a + 0.5) * (1 - prog(t, b - 0.5, b));
  const v0 = t < k.bar - 0.2;
  const v1 = t >= k.bar - 0.5 && t < k.up - 0.5;
  const v2 = t >= k.up - 0.7 && t < k.twenty - 0.5;
  const v3 = t >= k.twenty - 0.7 && t < k.stop + 0.4;
  const v4 = t >= k.stop - 0.2;
  /* nozzle row state */
  const reveal = [prog(t, k.bar - 0.3, k.bar + 1.0), ...Array.from({ length: NZ }).map((_, i) => prog(t, k.nozzles - 0.2 + i * 0.13, k.nozzles + 0.5 + i * 0.13))];
  const servo = prog(t, k.motor - 0.2, k.motor + 0.6);
  let ang = Array.from({ length: NZ }).map(() => 0);
  const dirP = prog(t, k.direction, k.direction + 0.6);
  const demo = Math.sin((t - k.direction) * 2.4) * 34 * dirP * (1 - prog(t, k.angle - 0.2, k.angle + 0.2));
  ang[4] = demo;
  if (t >= k.angle - 0.2) ang = ang.map((_, i) => 30 * Math.sin((t - k.angle) * 2.6 + i * 0.75) * prog(t, k.angle - 0.2, k.angle + 0.5));
  /* height */
  const hP = (() => {
    if (t < k.up - 0.5) return 0.45;
    if (t < k.lower - 0.1) return 0.45 + 0.5 * Math.sin(clamp((t - k.up) / (k.lower - k.up)) * Math.PI * 2) * 1;
    if (t < k.higher - 0.1) return lerp(0.45, 0.0, prog(t, k.lower - 0.1, k.lower + 0.9));
    return lerp(0.0, 1.0, prog(t, k.higher - 0.1, k.higher + 1.0));
  })();
  const barY = lerp(660, 300, clamp(hP));
  const spray2 = Array.from({ length: NZ }).map((_, i) => {
    if (!v2) return 0;
    if (t >= k.exact - 0.2 && t < k.higher - 0.2) return i === 4 ? 1 : 0;       // one exact nozzle on one weed
    if (t >= k.higher - 0.2) return i % 2 === 0 || i === 4 ? 1 : 0.0;            // wider coverage
    return 0;
  });
  const ang2 = Array.from({ length: NZ }).map((_, i) => (v2 && i === 4 ? 0 : ang[i]));
  /* top-down */
  const move = prog(t, k.aims - 1.0, k.aims - 0.9);
  const dist = Math.max(0, t - (k.aims - 1.0)) * SPEED * move;
  const fired = WEEDS20.map((e) => ({ at: (e.x0 - 1090) / SPEED + (k.aims - 1.0), x: e.x0 - dist }));
  const nTreated = fired.filter((f) => t >= f.at + 0.15).length;
  const shareP = prog(t, k.shares, k.shares + 1.2);
  const rollP = clamp((t - k.rolling) * 2);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Bg t={t} />
      {/* ---------------- photo intro ---------------- */}
      {v0 && (
        <AbsoluteFill style={{ opacity: fade(SEC_START(5) - 0.4, k.bar) }}>
          <FullPhoto file="nozzle_macro.png" t={t} from={SEC_START(5)} to={k.bar} z0={1.0} z1={1.16} x0={0} x1={-40} y0={0} y1={-20} />
          <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(15,20,24,0.65), transparent 40%)" }} />
          <Title x={90} y={880} text="The sprayer" o={prog(t, k.sprayer - 0.2, k.sprayer + 0.6)} size={78} />
          <Chip x={96} y={845} text="NOT ONE BIG SPRAY BAR" color={AMBER} s={pop(t, k.instead)} size={26} />
        </AbsoluteFill>
      )}
      {/* ---------------- the row of nozzles ---------------- */}
      {(v1 || v2) && (
        <AbsoluteFill style={{ opacity: v1 ? fade(k.bar - 0.5, k.up) : fade(k.up - 0.7, k.twenty) }}>
          <svg width={1920} height={1080} style={FULL}>
            <NozzleFront t={t} barY={v1 ? lerp(660, 560, 1) : barY} ang={v2 ? ang2 : ang} spray={spray2} reveal={reveal} servo={servo} hl={v1 && t >= k.direction && t < k.angle ? 4 : -1} />
            {/* side view inset: forward / back */}
            {v1 && (
              <g opacity={prog(t, k.forward - 0.4, k.forward + 0.4) * (1 - prog(t, k.angle + 0.6, k.angle + 1.2))} transform="translate(1560,250)">
                <rect x={-150} y={-90} width={300} height={290} rx={16} fill="#111a20" stroke="#2a3a44" strokeWidth={2} />
                <text x={0} y={-56} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={3} fill={DIM}>SIDE VIEW</text>
                <rect x={-100} y={-30} width={200} height={20} rx={6} fill="#10161a" stroke={AMBER} strokeWidth={3} />
                <circle cx={0} cy={20} r={10} fill="#10161a" stroke={SUN} strokeWidth={4} />
                {(() => { const a = Math.sin((t - k.forward) * 2.4) * 40 * Math.PI / 180; return (<g><path d={`M 0 20 L ${Math.sin(a) * 78} ${20 + Math.cos(a) * 78}`} stroke={AMBER} strokeWidth={13} strokeLinecap="round" /><path d={`M ${Math.sin(a) * 78} ${20 + Math.cos(a) * 78} l ${Math.sin(a) * 40} ${Math.cos(a) * 80}`} stroke={CYAN} strokeWidth={4} strokeDasharray="6 8" /></g>); })()}
                <text x={-118} y={178} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={2} fill={CYAN}>BACK</text>
                <text x={22} y={178} fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={2} fill={CYAN}>FORWARD</text>
              </g>
            )}
            {/* ruler for the height */}
            {v2 && (
              <g opacity={prog(t, k.up - 0.3, k.up + 0.5)} transform="translate(1810,0)">
                <path d={`M 0 ${300} V ${GROUND}`} stroke={DIM} strokeWidth={3} />
                <path d={`M -14 ${barY + 40} h 28`} stroke={SUN} strokeWidth={6} />
                <path d="M -10 330 L 0 306 L 10 330 M -10 850 L 0 874 L 10 850" fill="none" stroke={DIM} strokeWidth={4} />
              </g>
            )}
          </svg>
          {v1 && <Chip x={150} y={150} text="TINY MOTOR IN EVERY NOZZLE" color={SUN} s={pop(t, k.motor)} size={26} />}
          {v1 && (
            <>
              <Chip x={650} y={440} text="LEFT" color={CYAN} s={pop(t, k.left)} size={24} align="center" />
              <Chip x={1270} y={440} text="RIGHT" color={CYAN} s={pop(t, k.right)} size={24} align="center" />
              <Chip x={960} y={150} text="ANY DIRECTION" color={AMBER} s={pop(t, k.direction)} size={26} align="center" />
              <Chip x={1560} y={110} text="FORWARD / BACK" color={CYAN} s={pop(t, k.forward)} size={22} align="center" />
            </>
          )}
          {v2 && (
            <>
              <Chip x={150} y={150} text="THE WHOLE ROW MOVES UP AND DOWN" color={AMBER} s={pop(t, k.up)} size={26} />
              <Chip x={960} y={940 - 45} text="LOWER: EXACT" color={GREEN} s={pop(t, k.lower) * (1 - prog(t, k.higher - 0.3, k.higher))} size={26} align="center" />
              <Chip x={960} y={940 - 45} text="HIGHER: WIDER" color={CYAN} s={pop(t, k.higher)} size={26} align="center" />
            </>
          )}
        </AbsoluteFill>
      )}
      {/* ---------------- top-down: twenty weeds shared out ---------------- */}
      {v3 && (
        <AbsoluteFill style={{ opacity: fade(k.twenty - 0.7, k.stop + 0.4) }}>
          <svg width={1920} height={1080} style={FULL}>
            <rect x={100} y={150} width={1740} height={800} rx={16} fill="#2b1f18" />
            {[250, 400, 550, 700, 850].map((ry, i) => (
              <g key={i}>
                <rect x={100} y={ry - 22} width={1740} height={44} fill="#3a291f" />
                {Array.from({ length: 24 }).map((_, j) => { const x = 100 + ((((j * 110 + 40) - dist) % 2640) + 2640) % 2640; return x < 1840 ? <CropTop key={j} x={x} y={ry} s={0.75} rot={rnd(i * 30 + j) * 70} /> : null; })}
              </g>
            ))}
            {/* weeds, scrolling past the robot */}
            {WEEDS20.map((e, j) => {
              const f = fired[j];
              if (f.x > 1860 || f.x < 40) return null;
              const done = t >= f.at + 0.15;
              const lineOn = !done && f.x < 1850 && shareP > 0;
              const x = f.x, y = e.y;
              const col = NCOL[e.n];
              return (
                <g key={j}>
                  {lineOn && <path d={`M ${BAR_X + 30} ${NY(e.n)} L ${x} ${y}`} stroke={col} strokeWidth={2.5} strokeDasharray="8 8" opacity={0.75 * shareP} />}
                  <WeedTop x={x} y={y} s={1.3} rot={rnd(j) * 360} o={done ? 0.35 : 1} />
                  {!done && <circle cx={x} cy={y} r={30} fill="none" stroke={col} strokeWidth={4} opacity={shareP} />}
                  {done && <circle cx={x} cy={y} r={30} fill={CYAN} opacity={0.25} />}
                  {t >= f.at - 0.05 && t < f.at + 0.5 && <path d={`M ${BAR_X + 30} ${NY(e.n)} L ${x} ${y}`} stroke={CYAN2} strokeWidth={6} opacity={1 - (t - f.at) * 2} />}
                  {t >= f.at && t < f.at + 0.5 && <circle cx={x} cy={y} r={30 + (t - f.at) * 120} fill="none" stroke={CYAN2} strokeWidth={3} opacity={1 - (t - f.at) * 2} />}
                </g>
              );
            })}
            {/* the robot, seen from above */}
            <g>
              {[[560, 190], [760, 190], [560, 890], [760, 890]].map(([wx, wy], i) => <rect key={i} x={wx - 60} y={wy - 22} width={120} height={44} rx={10} fill="#10161a" stroke={AMBER} strokeWidth={4} />)}
              <rect x={400} y={200} width={500} height={680} rx={22} fill="#0e2a46" stroke={AMBER} strokeWidth={6} />
              {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${400 + 125 * (i + 1)} 200 V 880`} stroke={SUN} strokeWidth={1.6} opacity={0.4} />)}
              {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M 400 ${200 + 113 * (i + 1)} H 900`} stroke={SUN} strokeWidth={1.6} opacity={0.4} />)}
              <rect x={BAR_X - 6} y={225} width={18} height={630} rx={6} fill="#10161a" stroke={AMBER} strokeWidth={4} />
              {Array.from({ length: NZ }).map((_, i) => {
                const rec = WEEDS20.map((e, j) => ({ e, j })).filter(({ e }) => e.n === i).some(({ j }) => t >= fired[j].at - 0.05 && t < fired[j].at + 0.35);
                return (
                  <g key={i}>
                    <circle cx={BAR_X + 28} cy={NY(i)} r={rec ? 17 : 12} fill={rec ? NCOL[i] : "#10161a"} stroke={NCOL[i]} strokeWidth={4} />
                    <path d={`M ${BAR_X + 6} ${NY(i)} H ${BAR_X + 20}`} stroke={AMBER} strokeWidth={7} />
                  </g>
                );
              })}
            </g>
          </svg>
          {/* counters */}
          <svg width={1920} height={1080} style={FULL}>
            <g opacity={prog(t, k.twenty - 0.2, k.twenty + 0.6)} transform="translate(480,92)">
              {Array.from({ length: 20 }).map((_, j) => <circle key={j} cx={j * 38} cy={0} r={11} fill={t >= fired[j].at + 0.15 ? CYAN : MAGENTA} opacity={clamp((t - k.twenty - j * 0.04) * 6)} />)}
            </g>
            <Bar x={1560} y={990} w={280} v={0.32} label="ROBOT SPEED" color={AMBER} o={rollP} />
          </svg>
          <Chip x={100} y={92} text="20 WEEDS FOUND" color={MAGENTA} s={pop(t, k.twenty)} size={26} />
          <Chip x={1450} y={92} text={`TREATED ${nTreated} / 20`} color={CYAN} s={pop(t, k.aims)} size={26} />
          <Chip x={400} y={915} text="THE COMPUTER SHARES THEM OUT" color={AMBER} size={22} s={pop(t, k.shares) * (1 - prog(t, k.rolling - 0.4, k.rolling))} />
          <Chip x={400} y={915} text="IT KEEPS ROLLING SLOWLY" color={AMBER} size={22} s={pop(t, k.rolling)} />
        </AbsoluteFill>
      )}
      {/* ---------------- no stopping + the weedkiller saved + what it depends on ---------------- */}
      {v4 && (
        <AbsoluteFill style={{ opacity: prog(t, k.stop - 0.2, k.stop + 0.3) }}>
          <svg width={1920} height={1080} style={FULL}>
            {/* two small fields: spray everything vs only the weeds */}
            <g opacity={(1 - prog(t, k.depends - 0.4, k.depends)) * prog(t, k.cut - 0.3, k.cut + 0.5)}>
              {[0, 1].map((side) => {
                const x0 = side === 0 ? 150 : 1030;
                return (
                  <g key={side}>
                    <rect x={x0} y={190} width={740} height={470} rx={16} fill="#2b1f18" stroke="#3b2c22" strokeWidth={3} />
                    {[0, 1, 2, 3].map((i) => <rect key={i} x={x0} y={255 + i * 105} width={740} height={34} fill="#3a291f" />)}
                    {Array.from({ length: 28 }).map((_, j) => <CropTop key={j} x={x0 + 50 + (j % 7) * 105} y={272 + Math.floor(j / 7) * 105} s={0.75} rot={rnd(j) * 60} />)}
                    {[[250, 330], [420, 450], [610, 270], [330, 560], [560, 540]].map(([wx, wy], j) => <WeedTop key={j} x={x0 + wx - 150 + 150 * 0} y={wy} s={1.2} rot={j * 70} />)}
                    {side === 0 && <rect x={x0} y={190} width={740} height={470} rx={16} fill={CYAN} opacity={0.2 * prog(t, k.cut, k.cut + 1.2)} />}
                    {side === 1 && [[250, 330], [420, 450], [610, 270], [330, 560], [560, 540]].map(([wx, wy], j) => <circle key={j} cx={x0 + wx - 150} cy={wy} r={34 * prog(t, k.cut + 0.3 + j * 0.15, k.cut + 0.8 + j * 0.15)} fill={CYAN} opacity={0.4} />)}
                  </g>
                );
              })}
              <Bar x={150} y={730} w={740} v={prog(t, k.cut, k.cut + 1.4)} label="WEEDKILLER USED" color={CYAN} />
              <Bar x={1030} y={730} w={740} v={0.22 * prog(t, k.cut + 0.3, k.cut + 1.7)} label="WEEDKILLER USED" color={CYAN} />
            </g>
            {/* three dials */}
            <g opacity={prog(t, k.depends - 0.2, k.depends + 0.6)}>
              {[["HOW WELL IT FINDS WEEDS", 440, k.depends, GREEN], ["HOW WINDY IT IS", 960, k.windy, CYAN], ["HOW THICK THE WEEDS ARE", 1480, k.thick, MAGENTA]].map(([label, cx, a, col], i) => {
                const sw = Math.sin(t * (1.3 + i * 0.5) + i * 2) * 0.5 + 0.5;
                const ang = -120 + sw * 240;
                const on = pop(t, (a as number) - 0.3);
                return (
                  <g key={i} transform={`translate(${cx},520) scale(${on})`}>
                    <path d="M -150 100 A 190 190 0 1 1 150 100" fill="none" stroke="#2a3a44" strokeWidth={20} strokeLinecap="round" />
                    <path d="M -150 100 A 190 190 0 1 1 150 100" fill="none" stroke={col as string} strokeWidth={20} strokeLinecap="round" pathLength={1} strokeDasharray={`${sw} 1`} opacity={0.75} />
                    <path d="M 0 0 L 0 -130" stroke={TEXT} strokeWidth={9} strokeLinecap="round" transform={`rotate(${ang})`} />
                    <circle r={16} fill={col as string} />
                    <text y={220} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={25} letterSpacing={3} fill={col as string}>{label as string}</text>
                  </g>
                );
              })}
            </g>
          </svg>
          <Chip x={150} y={140} text="SPRAY EVERYTHING" color={CYAN} s={pop(t, k.cut) * (1 - prog(t, k.depends - 0.4, k.depends))} size={24} />
          <Chip x={1030} y={140} text="ONLY THE WEEDS" color={GREEN} s={pop(t, k.cut + 0.3) * (1 - prog(t, k.depends - 0.4, k.depends))} size={24} />
          <Chip x={960} y={900} text="ILLUSTRATION: HOW MUCH SAVED DEPENDS ON THESE THREE" color={DIM} size={20} align="center" s={pop(t, k.depends + 0.4)} />
          <Chip x={150} y={880} text="ILLUSTRATION ONLY, NOT A MEASURED NUMBER" color={DIM} size={19} s={pop(t, k.cut + 1.2) * (1 - prog(t, k.depends - 0.4, k.depends))} />
          <Chip x={960} y={150} text="THE ROBOT DOES NOT STOP FOR EVERY WEED" color={AMBER} size={26} align="center" s={pop(t, k.stop) * (1 - prog(t, k.cut - 0.5, k.cut))} />
        </AbsoluteFill>
      )}
      <Tag />
    </AbsoluteFill>
  );
};
