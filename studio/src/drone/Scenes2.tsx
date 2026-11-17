import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_START, NIGHT, NIGHT2, NIGHT3, ORANGE, RED, SUN, WHITE, clamp, eio, eo, lerp, lin, pop, prog, rnd, wordAt } from "./common";
import { Bucket, Crop, DroneSide, DroneTop, FILL, Hud, Person, Photo, Pill, Sunrise, Tractor, useT } from "./Parts";

const Vignette: React.FC<{ k?: number }> = ({ k = 0.5 }) => <div style={{ ...FILL, background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 52%, rgba(7,20,13,${k}) 100%)` }} />;
const Glow: React.FC<{ c?: string }> = ({ c = "rgba(61,220,132,0.14)" }) => (
  <AbsoluteFill style={{ background: NIGHT }}>
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 38%, ${c}, transparent 62%)` }} />
    <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(61,220,132,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(61,220,132,0.05) 2px, transparent 2px)", backgroundSize: "90px 90px" }} />
  </AbsoluteFill>
);

/* ===================== 5. Battery low / tank low -> flies back to be refilled ===================== */
const TRUCK = { x: 987, y: 462 };
export const refillTimes = () => ({ battery: wordAt(5, "battery"), low: wordAt(5, "low"), needs: wordAt(5, "needs"), liquid: wordAt(5, "liquid"), flies: wordAt(5, "flies"), back: wordAt(5, "back"), refilled: wordAt(5, "refilled") });
const Gauge: React.FC<{ x: number; y: number; level: number; label: string; icon: "bat" | "drop"; k: number; t: number; warn: number }> = ({ x, y, level, label, icon, k, t, warn }) => {
  const col = warn > 0 ? (Math.floor(t * 5) % 2 ? RED : ORANGE) : GREEN;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <rect x={-210} y={-70} width={420} height={140} rx={34} fill="rgba(7,20,13,0.82)" stroke={warn > 0 ? col : WHITE} strokeWidth={7} />
      {icon === "bat" ? (
        <g transform="translate(-150,0)"><rect x={-34} y={-22} width={64} height={44} rx={8} fill="none" stroke={WHITE} strokeWidth={6} /><rect x={30} y={-10} width={9} height={20} rx={3} fill={WHITE} /><rect x={-28} y={-16} width={52 * clamp(level)} height={32} rx={4} fill={col} /></g>
      ) : (
        <g transform="translate(-150,0)"><path d="M 0 -34 Q 28 6 0 30 Q -28 6 0 -34 Z" fill={CYAN} stroke={WHITE} strokeWidth={5} /></g>
      )}
      <rect x={-96} y={-14} width={270} height={28} rx={14} fill="#1b3a2a" /><rect x={-96} y={-14} width={270 * clamp(level)} height={28} rx={14} fill={col} />
      <text x={-96} y={-30} fontFamily={MONO} fontWeight={700} fontSize={24} fill={WHITE}>{label}</text>
      <text x={174} y={50} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={26} fill={col}>{Math.round(clamp(level) * 100)}%</text>
    </g>
  );
};
export const S5Refill: React.FC = () => {
  const t = useT();
  const { battery, low, needs, liquid, flies, back, refilled } = refillTimes();
  const full = t > refilled - 0.15;
  const batL = 1 - prog(t, battery - 0.2, low + 0.1, eio) * 0.82 + (full ? prog(t, refilled - 0.15, refilled + 0.5, eo) * 0.82 : 0);
  const tankL = (1 - prog(t, needs - 0.2, liquid + 0.1, eio) * 0.8) + (full ? prog(t, refilled - 0.1, refilled + 0.55, eo) * 0.8 : 0);
  const batWarn = t > low - 0.05 && t < refilled - 0.1 ? 1 : 0, tankWarn = t > liquid - 0.05 && t < refilled - 0.1 ? 1 : 0;
  const PAD = { x: 830, y: 700 };
  const fly = prog(t, flies - 0.1, back + 0.5, eio);
  const dx = lerp(380, PAD.x, fly), dy = lerp(1000, PAD.y, fly) + Math.sin(t * 3) * 6 * (1 - fly);
  const gk1 = clamp(pop(t, battery - 0.3)), gk2 = clamp(pop(t, needs - 0.3));
  const warnK = clamp(pop(t, low));
  const done = t > refilled + 0.35;
  const padK = clamp(pop(t, flies - 0.2));
  return (
    <AbsoluteFill>
      <Photo file="aerial_top.png" dim={0.5} />
      <svg width={1080} height={1920} style={FILL}>
        {/* the sprayed rows it was working on */}
        <rect x={130} y={880} width={460} height={150} rx={14} fill={GREEN} opacity={0.3} /><rect x={130} y={1030} width={460} height={150} rx={14} fill={GREEN} opacity={0.18} />
        <Gauge x={290} y={250} level={batL} label="BATTERY" icon="bat" k={gk1} t={t} warn={batWarn} />
        <Gauge x={790} y={250} level={tankL} label="LIQUID" icon="drop" k={gk2} t={t} warn={tankWarn} />
        {/* loading pad with a refill tank + battery */}
        <g transform={`translate(${PAD.x},${PAD.y}) scale(${padK})`}>
          <rect x={-120} y={-120} width={240} height={240} rx={28} fill="rgba(7,20,13,0.78)" stroke={done ? GREEN : SUN} strokeWidth={8} />
          <circle r={74} fill="none" stroke={done ? GREEN : SUN} strokeWidth={8} /><text y={26} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={80} fill={done ? GREEN : SUN}>H</text>
          <g transform="translate(-170,60)"><rect x={-26} y={-46} width={52} height={80} rx={10} fill="#dff3ff" stroke={INK} strokeWidth={6} /><rect x={-18} y={-12} width={36} height={40} rx={5} fill={CYAN} /></g>
          <g transform="translate(170,60)"><rect x={-30} y={-24} width={60} height={42} rx={8} fill="none" stroke={WHITE} strokeWidth={6} /><rect x={30} y={-12} width={8} height={18} rx={3} fill={WHITE} /><rect x={-24} y={-18} width={48} height={30} rx={4} fill={GREEN} /></g>
        </g>
        {t > flies - 0.2 && <path d={`M 380 1000 Q 560 640 ${PAD.x - 90} ${PAD.y + 20}`} fill="none" stroke={SUN} strokeWidth={7} strokeDasharray="6 22" strokeLinecap="round" opacity={0.9 * (1 - prog(t, refilled - 0.2, refilled + 0.2, lin))} />}
        <g transform={`translate(${dx},${dy}) rotate(${lerp(0, 45, fly)}) scale(${lerp(1.05, 0.8, fly)})`}><DroneTop t={t} s={1} spray={t < flies - 0.1 ? 0.8 : 0} /></g>
        {warnK > 0 && fly < 0.3 && <g transform={`translate(${dx + 130},${dy - 120}) scale(${warnK * (1 - fly * 3)})`}><path d="M 0 -52 L 50 36 L -50 36 Z" fill={SUN} stroke={INK} strokeWidth={7} strokeLinejoin="round" /><text y={26} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={50} fill={INK}>!</text></g>}
        {done && <g transform={`translate(${PAD.x + 100},${PAD.y - 110}) scale(${clamp(pop(t, refilled + 0.35))})`}><circle r={44} fill={GREEN} stroke={INK} strokeWidth={7} /><path d="M -20 2 L -6 18 L 22 -16" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" /></g>}
      </svg>
      <Pill x={540} y={450} text="BATTERY LOW" size={44} fill={RED} color={WHITE} s={pop(t, low - 0.05) * (1 - prog(t, needs - 0.1, needs + 0.1, lin))} rot={-2} />
      <Pill x={540} y={450} text="LIQUID LOW" size={44} fill={ORANGE} s={pop(t, liquid - 0.05) * (1 - prog(t, flies - 0.1, flies + 0.1, lin))} rot={2} />
      <Pill x={540} y={450} text="FLIES BACK" size={48} fill={SUN} s={pop(t, flies - 0.05) * (1 - prog(t, refilled - 0.1, refilled + 0.1, lin))} rot={-2} />
      <Pill x={540} y={450} text="REFILLED ✓" size={52} fill={GREEN} s={pop(t, refilled)} rot={2} />
      <Pill x={PAD.x - 40} y={PAD.y + 190} text="LOADING SPOT" size={30} fill={WHITE} s={pop(t, back)} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 6. Just two people ===================== */
export const crewTimes = () => ({ two: wordAt(6, "two"), people: wordAt(6, "people"), operate: wordAt(6, "operate"), whole: wordAt(6, "whole"), system: wordAt(6, "system") });
export const S6Two: React.FC = () => {
  const t = useT();
  const takesAt = wordAt(6, "takes"), { two, people, operate, whole, system } = crewTimes();
  const kA = clamp(pop(t, two + 0.02)), kB = clamp(pop(t, two + 0.2));
  const dronePop = clamp(pop(t, LINE_START(6) + 0.1));
  const ring = prog(t, system - 0.05, system + 0.35, eo);
  return (
    <AbsoluteFill>
      <Sunrise t={t} sun={prog(t, 0, 4, lin)} />
      <svg width={1080} height={1920} style={FILL}>
        {/* the drone hovering */}
        <g transform={`translate(540,${600 + Math.sin(t * 2.6) * 14}) scale(${dronePop * 1.2})`}><DroneSide t={t} spray={0.8} /></g>
        {/* people */}
        <g transform={`translate(290,1235) scale(${kA * 1.28})`}><Person pose="tablet" shirt={ORANGE} t={t} /></g>
        <g transform={`translate(800,1235) scale(${kB * 1.28})`}><Person pose="jug" shirt={CYAN} hat="#fff3c4" skin="#c98e63" t={t} /></g>
        {/* big 2 */}
        <g transform={`translate(540,340) scale(${clamp(pop(t, two - 0.04))})`}>
          <circle r={118} fill={SUN} stroke={INK} strokeWidth={10} />
          <text y={52} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={170} fill={INK}>2</text>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const p = ((t - two) * 1.6 + i / 8) % 1; return <circle key={i} cx={Math.cos(i) * (130 + p * 70)} cy={Math.sin(i) * (130 + p * 70)} r={5} fill={WHITE} opacity={(1 - p) * clamp((t - two) * 4)} />; })}
        </g>
        {/* "one system" ring around everything */}
        <rect x={60} y={430} width={960} height={830} rx={60} fill="none" stroke={WHITE} strokeWidth={8} strokeDasharray={`${ring * 3600} 4000`} opacity={0.9 * ring} />
      </svg>
      <Pill x={540} y={150} text="THE CREW" size={42} fill={WHITE} s={pop(t, takesAt - 0.1) * (1 - prog(t, two - 0.1, two + 0.1, lin))} rot={-2} />
      <Pill x={540} y={150} text="JUST TWO PEOPLE" size={52} fill={SUN} s={pop(t, two)} rot={-2} />
      <Pill x={290} y={735} text="PILOT" size={42} fill={ORANGE} s={pop(t, operate)} rot={-3} />
      <Pill x={800} y={735} text="HELPER" size={42} fill={CYAN} s={pop(t, whole - 0.05)} rot={3} />
      <Pill x={540} y={1275} text="ONE SYSTEM" size={40} fill={GREEN} s={pop(t, system - 0.05)} rot={-2} />
      <div style={{ display: "none" }}>{people}</div>
    </AbsoluteFill>
  );
};

/* ===================== 7. It can save water: 10 vs 250 liters per hectare ===================== */
export const waterTimes = () => ({ even: wordAt(7, "even"), save: wordAt(7, "save"), water: wordAt(7, "water"), one: wordAt(7, "one"), company: wordAt(7, "company's"), tests: wordAt(7, "tests"), drones: wordAt(7, "drones"), ten: wordAt(7, "10"), hectare: wordAt(7, "hectare"), compared: wordAt(7, "compared"), n250: wordAt(7, "250"), tractors: wordAt(7, "tractors") });
const Flask: React.FC<{ t: number }> = ({ t }) => (
  <g stroke={INK} strokeWidth={7} strokeLinejoin="round">
    <path d="M -30 -90 H 30 V -30 L 80 60 Q 90 90 60 90 H -60 Q -90 90 -80 60 L -30 -30 Z" fill="#e6f7ff" />
    <path d="M -56 40 H 56 L 74 70 Q 78 84 62 84 H -62 Q -78 84 -74 70 Z" fill={CYAN} stroke="none" />
    {[0, 1, 2].map((i) => { const p = (t * 0.8 + i / 3) % 1; return <circle key={i} cx={-20 + i * 24} cy={50 - p * 70} r={6 + i} fill={WHITE} stroke="none" opacity={1 - p} />; })}
    <rect x={-40} y={-104} width={80} height={16} rx={6} fill={WHITE} />
  </g>
);
export const S7Water: React.FC = () => {
  const t = useT();
  const w = waterTimes();
  const droplet = clamp(pop(t, w.save - 0.05));
  const phaseC = clamp(pop(t, w.drones - 0.15));
  const A = 1 - prog(t, w.one - 0.15, w.one + 0.05, lin);                               // phase A (headline) visible until "In one company's tests"
  const B = prog(t, w.one - 0.05, w.one + 0.15, lin) * (1 - prog(t, w.drones - 0.2, w.drones, lin));
  const n10 = Math.round(prog(t, w.ten, w.ten + 0.45, eo) * 10), n250 = Math.round(prog(t, w.n250, w.n250 + 0.6, eo) * 250);
  const lvA = 0.04 * prog(t, w.ten, w.ten + 0.45, eo), lvB = prog(t, w.n250, w.n250 + 0.6, eo);
  return (
    <AbsoluteFill>
      <Glow c="rgba(25,194,214,0.16)" />
      <svg width={1080} height={1920} style={FILL}>
        {/* A0: a surprise badge before the droplet */}
        {(() => { const k = clamp(pop(t, w.even - 0.05)) * (1 - prog(t, w.save - 0.12, w.save + 0.05, lin)); return k <= 0.01 ? null : (
          <g transform={`translate(540,640) scale(${k}) rotate(${Math.sin(t * 14) * (t > w.even + 0.6 ? 3 : 0)})`}>
            {Array.from({ length: 14 }).map((_, i) => <path key={i} d="M -14 -190 L 0 -270 L 14 -190 Z" fill={SUN} opacity={0.55} transform={`rotate(${i * (360 / 14) + t * 30})`} />)}
            <circle r={150} fill={SUN} stroke={INK} strokeWidth={12} /><text y={70} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={210} fill={INK}>!</text>
          </g>); })()}
        {/* A: big droplet */}
        <g transform={`translate(540,640) scale(${droplet * A})`}>
          {[0, 1, 2].map((i) => { const p = ((t - w.save) * 0.8 + i / 3) % 1; return <circle key={i} r={140 + p * 190} fill="none" stroke={CYAN} strokeWidth={6} opacity={(1 - p) * 0.7} />; })}
          <path d="M 0 -210 Q 170 20 0 150 Q -170 20 0 -210 Z" fill={CYAN} stroke={INK} strokeWidth={12} />
          <path d="M -60 -20 Q -80 40 -40 80" fill="none" stroke={WHITE} strokeWidth={16} strokeLinecap="round" opacity={0.8} />
        </g>
        {/* B: the company's test */}
        <g transform={`translate(540,700) scale(${clamp(pop(t, w.company - 0.05)) * B})`}><g transform="scale(2.4)"><Flask t={t} /></g></g>
        {/* C: two buckets */}
        <g opacity={phaseC}>
          <g transform="translate(300,1020)"><Bucket w={280} h={380} level={lvA} color={GREEN} t={t} /></g>
          <g transform="translate(780,1020)"><Bucket w={280} h={380} level={lvB} color={ORANGE} t={t} /></g>
          <g transform={`translate(300,520) scale(${clamp(pop(t, w.drones - 0.05)) * 0.95})`}><DroneSide t={t} spray={0.6} /></g>
          <g transform={`translate(780,590) scale(${clamp(pop(t, w.tractors - 0.15))})`}><Tractor t={t} s={0.95} /></g>
        </g>
      </svg>
      <Pill x={540} y={150} text="EVEN MORE SURPRISING" size={46} fill={SUN} s={pop(t, w.even - 0.1) * (1 - prog(t, w.save - 0.1, w.save + 0.1, lin))} rot={-2} />
      <Pill x={540} y={150} text="IT CAN SAVE WATER" size={52} fill={CYAN} s={pop(t, w.save - 0.05) * A} rot={-2} />
      <Pill x={540} y={150} text="IN ONE COMPANY'S TESTS" size={46} fill={WHITE} s={pop(t, w.one) * B} rot={-2} />
      <Pill x={540} y={1015} text="COMPANY'S OWN TEST" size={34} fill={SUN} s={pop(t, w.company) * B} rot={2} />
      <Pill x={540} y={150} text="PER HECTARE" size={52} fill={SUN} s={pop(t, w.drones) * clamp(1)} rot={-2} />
      <Pill x={300} y={1115} text={`${n10} LITERS`} size={56} fill={GREEN} s={pop(t, w.ten - 0.05)} rot={-3} />
      <Pill x={780} y={1115} text={`${n250} LITERS`} size={56} fill={ORANGE} s={pop(t, w.n250 - 0.05)} rot={3} />
      <Pill x={300} y={1190} text="DRONE" size={34} fill={WHITE} s={pop(t, w.drones)} rot={-2} />
      <Pill x={780} y={1190} text="TRACTOR" size={34} fill={WHITE} s={pop(t, w.tractors - 0.1)} rot={2} />
      <Pill x={540} y={1262} text="IN ONE COMPANY'S TESTS" size={26} fill={NIGHT3} color={WHITE} s={phaseC} />
      <div style={{ display: "none" }}>{NIGHT2}</div>
    </AbsoluteFill>
  );
};

/* ===================== 8. Farming is taking to the skies ===================== */
export const S8Skies: React.FC = () => {
  const t = useT();
  const farmAt = wordAt(8, "farming"), takeAt = wordAt(8, "taking"), skyAt = wordAt(8, "skies");
  const st = LINE_START(8) - 0.3;
  const tilt = prog(t, takeAt - 0.4, skyAt + 0.5, eio);
  const sc = 1.18 + prog(t, st, skyAt + 0.5, lin) * 0.08;
  return (
    <AbsoluteFill style={{ background: "#2a1608" }}>
      <AbsoluteFill style={{ transform: `translateY(${tilt * 95}px) scale(${sc})`, transformOrigin: "760px 560px" }}>
        <Photo file="hero_low.png" dx={-190} />
        <svg width={1080} height={1920} style={FILL}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const k = prog(t, takeAt - 0.1 + i * 0.05, skyAt + 0.55, eo);
            const x0 = 160 + i * 120, y0 = 640 + (i % 2) * 40, x1 = 200 + i * 105 + (i % 3) * 20, y1 = 150 + Math.abs(3 - i) * 62;
            return <g key={i} transform={`translate(${lerp(x0, x1, k)},${lerp(y0, y1, k) + Math.sin(t * 3 + i) * 5}) scale(${0.22 + 0.06 * (3 - Math.abs(3 - i)) / 3})`} opacity={clamp(k * 3)}><DroneSide t={t + i} spray={0} /></g>;
          })}
        </svg>
      </AbsoluteFill>
      <Vignette k={0.55} />
      <Pill x={540} y={200} text="FARMING IS" size={46} fill={WHITE} s={pop(t, farmAt) * (1 - prog(t, takeAt - 0.05, takeAt + 0.1, lin))} rot={-2} />
      <Pill x={540} y={200} text="TAKING TO THE SKIES" size={54} fill={SUN} s={pop(t, takeAt - 0.05)} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 9. CTA: trust a drone with your food? ===================== */
export const ctaTimes = () => ({ trust: wordAt(9, "trust"), spray: wordAt(9, "spray"), crops: wordAt(9, "crops"), become: wordAt(9, "become"), food: wordAt(9, "food"), comments: wordAt(9, "comments"), follow: wordAt(9, "follow") });
const Bread: React.FC = () => (
  <g stroke={INK} strokeWidth={7} strokeLinejoin="round">
    <ellipse cx={0} cy={0} rx={96} ry={54} fill="#e3a653" />
    <path d="M -50 -20 L -22 20 M -8 -26 L 20 18 M 34 -22 L 58 16" stroke="#b97a2a" strokeWidth={9} strokeLinecap="round" fill="none" />
    <circle cx={104} cy={26} r={40} fill={RED} /><path d="M 104 -12 q 8 -22 24 -26" fill="none" stroke={GREEN} strokeWidth={9} strokeLinecap="round" />
  </g>
);
export const S9End: React.FC = () => {
  const t = useT();
  const { trust, spray, crops, become, food, comments, follow } = ctaTimes();
  const tap = prog(t, follow + 0.38, follow + 0.5, lin) * (1 - prog(t, follow + 0.5, follow + 0.7, lin));
  const followed = t > follow + 0.5;
  const flow = (at: number) => clamp(pop(t, at));
  return (
    <AbsoluteFill>
      <Photo file="hero_alt.png" dx={-200} dim={0.42} />
      <Vignette k={0.5} />
      <svg width={1080} height={1920} style={FILL}>
        <rect x={50} y={470} width={980} height={440} rx={56} fill="rgba(7,20,13,0.72)" stroke={WHITE} strokeWidth={6} opacity={flow(trust)} />
        <g transform={`translate(225,690) scale(${flow(trust + 0.2)})`}><g transform="scale(0.78)"><DroneSide t={t} spray={t > spray ? 0.8 : 0} /></g></g>
        <g transform={`translate(540,850) scale(${flow(crops - 0.05)})`}><Crop s={1.25} sway={Math.sin(t * 3) * 3} /></g>
        <g transform={`translate(820,745) scale(${flow(food - 0.05) * 1.05})`}><Bread /></g>
        {[0, 1].map((i) => { const at = i === 0 ? crops + 0.12 : become + 0.1; const k = flow(at); return k <= 0 ? null : (
          <g key={i} transform={`translate(${i === 0 ? 385 : 675},${i === 0 ? 700 : 745}) scale(${k})`}><path d="M -50 0 H 40 M 12 -26 L 44 0 L 12 26" fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" /><path d="M -50 0 H 40 M 12 -26 L 44 0 L 12 26" fill="none" stroke={SUN} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" /></g>); })}
        {/* comment bubble */}
        <g transform={`translate(540,1010) scale(${clamp(pop(t, comments))})`}>
          <rect x={-340} y={-72} width={680} height={144} rx={52} fill={WHITE} stroke={INK} strokeWidth={8} />
          <path d="M -70 72 L -100 122 L -10 72 Z" fill={WHITE} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
          <circle cx={-262} cy={0} r={36} fill={GREEN} stroke={INK} strokeWidth={6} />
          <text x={-200} y={15} fontFamily={MONT} fontWeight={800} fontSize={46} fill={INK}>Yes or no? 👇</text>
        </g>
      </svg>
      <Pill x={540} y={190} text="WOULD YOU TRUST IT?" size={56} fill={SUN} s={pop(t, trust - 0.12)} rot={-2} />
      <Pill x={540} y={300} text="with the crops that become your food" size={30} fill={WHITE} s={pop(t, crops - 0.05)} />
      <div style={{ position: "absolute", left: 540, top: 1195, transform: `translate(-50%,-50%) scale(${clamp(pop(t, follow - 0.3)) * (1 - 0.12 * tap)})` }}>
        <div style={{ background: followed ? GREEN : ORANGE, color: INK, border: `7px solid ${INK}`, borderRadius: 999, padding: "10px 60px 14px", fontFamily: MONT, fontWeight: 800, fontSize: 64, boxShadow: `7px 8px 0 ${INK}`, whiteSpace: "nowrap" }}>{followed ? "✓ FOLLOWING" : "+ FOLLOW"}</div>
      </div>
      {t > follow + 0.35 && t < follow + 1.05 && (() => { const k = (t - follow - 0.35) / 0.7; return <div style={{ position: "absolute", left: 650, top: 1215, width: 60 + k * 170, height: 60 + k * 170, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `6px solid ${WHITE}`, opacity: 1 - k }} />; })()}
      <div style={{ display: "none" }}>{rnd(1)}{lerp(0, 1, 0)}{NIGHT}{eio(0)}</div>
    </AbsoluteFill>
  );
};
