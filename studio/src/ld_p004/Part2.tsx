import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { BRUSH, C, FPS, H, W, clamp, eb, loadFonts, prog } from "./common";
import { Background, Draw, Label, PartTag, WobbleDefs } from "./Sk";

loadFonts();
export const T = { tank: 1.5, augerName: 7.6, fwd: 8.5, motor: 12.3, dc: 13.5, steps: 15.5, hose: 19.3, bowl: 21.8, box: 23.0 };
export const P2_SECONDS = 26.6;

const rnd = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const dots = (() => { const r = rnd(7), out: [number, number, number][] = []; while (out.length < 70) { const y = 380 + r() * 400, k = y < 640 ? 1 : (800 - y) / 160; const hw = 30 + 180 * k; const x = 540 + (r() * 2 - 1) * (hw - 12); if (y < 790) out.push([x, y, r()]); } return out; })();

const Stepper: React.FC<{ t: number }> = ({ t }) => {
  const p = eb(prog(t, T.dc, T.dc + 0.5)) * (1 - prog(t, 18.2, 18.6)); if (p <= 0.01) return null;
  const sAng = Math.floor(clamp((t - T.steps) / 2.0) * 8) * 30, ang = (t - T.dc) * 160;
  const ticks = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <g opacity={clamp(p)} filter="url(#wob)">
      <rect x={110} y={1060} width={860} height={300} rx={28} fill="rgba(240,239,237,0.05)" stroke={C.grey} strokeWidth={4} strokeDasharray="14 12" />
      <g transform="translate(320 1190)">
        <circle r={78} fill="none" stroke={C.ink} strokeWidth={6} />
        <g transform={`rotate(${ang})`}><path d="M0 0 L0 -60" stroke={C.ink} strokeWidth={8} strokeLinecap="round" /></g>
        <text y={140} textAnchor="middle" fontFamily={BRUSH} fontSize={44} fill={C.ink}>DC motor: spins</text>
      </g>
      <g transform="translate(760 1190)">
        <circle r={78} fill="none" stroke={C.mint} strokeWidth={6} />
        {ticks.map((a) => <path key={a} d="M0 -78 L0 -96" stroke={C.mint} strokeWidth={5} strokeLinecap="round" transform={`rotate(${a})`} />)}
        <g transform={`rotate(${sAng})`}><path d="M0 0 L0 -60" stroke={C.mint} strokeWidth={8} strokeLinecap="round" /></g>
        <text y={140} textAnchor="middle" fontFamily={BRUSH} fontSize={44} fill={C.mint}>Stepper: small steps</text>
      </g>
    </g>
  );
};

export const Part2: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const hot = (a: number, b: number) => (t >= a && t < b ? C.mint : C.ink);
  const hose = "M730 900 C830 900 870 930 875 1010 C880 1110 880 1200 895 1300";
  return (
    <AbsoluteFill>
      <Background />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        <WobbleDefs t={t} />
        <Draw d="M330 330 H750 V640 L600 800 H480 L330 640 Z" t={t} a={0.7} b={2.4} color={hot(0.7, 3.8)} w={7} />
        {dots.map(([x, y, r], i) => { const p = eb(prog(t, 2.0 + r * 1.2, 2.5 + r * 1.2)); return p > 0 ? <circle key={i} cx={x} cy={y} r={6.5 * p} fill={C.grey} opacity={0.8} /> : null; })}
        <Label text="TANK" t={t} at={T.tank} x={540} y={265} underline={170} />
        <Draw d="M370 850 H730 V950 H370 Z" t={t} a={3.9} b={5.2} color={hot(3.9, 10)} w={6} />
        <Draw d="M335 900 H760" t={t} a={4.6} b={5.4} color={hot(3.9, 10)} w={8} />
        {Array.from({ length: 9 }, (_, i) => <Draw key={i} d={`M${405 + i * 38} 858 L${429 + i * 38} 942`} t={t} a={5.2 + i * 0.1} b={5.5 + i * 0.1} color={hot(3.9, 10)} w={5} />)}
        <Label text="AUGER" t={t} at={T.augerName} x={560} y={1040} underline={190} />
        <Draw d="M410 990 H700 M672 972 L700 990 L672 1008" t={t} a={T.fwd} b={T.fwd + 0.9} color={C.mint} w={7} />
        <Draw d="M170 840 H330 V960 H170 Z M170 868 H330 M170 932 H330" t={t} a={11.0} b={12.2} color={hot(11.0, 18.4)} w={6} />
        <Label text="STEPPER MOTOR" t={t} at={T.motor} x={250} y={790} size={50} />
        <Stepper t={t} />
        <Draw d={hose} t={t} a={18.9} b={20.6} color={hot(18.9, 21.6)} w={30} op={0.45} />
        <Draw d={hose} t={t} a={19.2} b={20.9} color={hot(18.9, 21.6)} w={4} />
        <Label text="FLEXIBLE TUBE" t={t} at={T.hose} x={830} y={1190} size={44} align="end" />
        <Draw d="M790 1340 H1000 Q990 1430 895 1436 Q800 1430 790 1340" t={t} a={21.2} b={22.4} color={hot(21.2, 23)} w={6} />
        <Label text="BOWL" t={t} at={T.bowl} x={895} y={1520} size={52} />
        <Draw d="M90 1500 H340 V1660 H90 Z M90 1530 H340" t={t} a={22.5} b={23.7} color={hot(22.5, 99)} w={6} />
        <Draw d="M140 1585 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0" t={t} a={23.4} b={23.9} color={C.mint} w={6} />
        <Draw d="M260 1585 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0" t={t} a={23.6} b={24.0} color={C.ink} w={6} />
        <Label text="ELECTRONICS BOX" t={t} at={T.box + 0.8} x={215} y={1740} size={46} />
        <Draw d="M215 1500 C215 1300 250 1150 250 962" t={t} a={24.1} b={25.2} color={C.mint} w={5} />
      </svg>
      <PartTag text="PART 2  /  COMPONENTS" t={t} />
      <Img src={staticFile("ld_p004/logo.png")} style={{ position: "absolute", right: 46, bottom: 46, width: 110, opacity: 0.9 }} />
    </AbsoluteFill>
  );
};
