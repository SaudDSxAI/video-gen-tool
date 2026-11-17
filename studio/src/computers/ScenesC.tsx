import React from "react";
import { AbsoluteFill } from "remotion";
import { MONO, MONT } from "../fonts";
import { CYAN, GREEN, INK, LINE_START, ORANGE, RED, WHITE, clamp, eo, lin, pop, prog, rnd, wordAt } from "./common";
import { Board, Cabinet, Chip, Laptop, Phone, Pill } from "./Icons";
import { FILL, Hud, Night, useT } from "./Parts";

const VIOLET = "#b48cff";
const PINK = "#ff7ad9";

/* ===================== 10. Quantum: a completely different machine ===================== */
export const S10Quantum: React.FC = () => {
  const t = useT();
  const qAt = wordAt(10, "quantum"), cAt = wordAt(10, "completely"), dAt = wordAt(10, "different");
  const build = prog(t, qAt - 0.15, qAt + 0.9, eo);
  const shift = prog(t, cAt - 0.05, cAt + 0.6, eo);          // palette flips orange -> violet at "completely"
  const col = shift > 0.5 ? VIOLET : ORANGE;
  const tiers = [{ w: 700, y: 330 }, { w: 560, y: 480 }, { w: 420, y: 630 }, { w: 290, y: 780 }, { w: 170, y: 930 }];
  return (
    <AbsoluteFill>
      <Night glow={shift > 0.5 ? "rgba(180,140,255,0.22)" : "rgba(255,140,50,0.10)"} grid={0.035} />
      <svg width={1080} height={1920} style={FILL}>
        {/* hanging rods */}
        <rect x={525} y={0} width={30} height={330 * build} fill="#8c8fb5" stroke={INK} strokeWidth={5} />
        {tiers.map((p, i) => {
          const k = prog(t, qAt + i * 0.07, qAt + 0.5 + i * 0.07, eo);
          const y = p.y - (1 - k) * 260;
          return (
            <g key={i} opacity={k}>
              {i < tiers.length - 1 && <>
                <rect x={540 - p.w / 2 + 60} y={y} width={14} height={150} fill="#c9a24a" stroke={INK} strokeWidth={4} />
                <rect x={540 + p.w / 2 - 74} y={y} width={14} height={150} fill="#c9a24a" stroke={INK} strokeWidth={4} />
              </>}
              <ellipse cx={540} cy={y} rx={p.w / 2} ry={26} fill="#e0b84f" stroke={INK} strokeWidth={6} />
              <ellipse cx={540} cy={y - 6} rx={p.w / 2 - 28} ry={14} fill="#f6d77a" opacity={0.7} />
              {/* coax wires */}
              {[-1, 0, 1].map((w) => <path key={w} d={`M ${540 + w * 24} ${y} q ${w * 8} 60 ${w * 4} 128`} fill="none" stroke={WHITE} strokeWidth={3} opacity={0.5} />)}
            </g>
          );
        })}
        {/* the qubit */}
        {(() => {
          const k = pop(t, qAt + 0.5), pulse = 1 + 0.08 * Math.sin(t * 7);
          return (
            <g transform={`translate(540,1060) scale(${clamp(k) * pulse})`}>
              <circle r={96} fill={col} opacity={0.14} />
              <circle r={64} fill={col} opacity={0.28} />
              {[0, 1, 2].map((i) => { const ph = ((t * 0.9 + i / 3) % 1); return <circle key={i} r={40 + ph * 150} fill="none" stroke={col} strokeWidth={5} opacity={(1 - ph) * 0.7} />; })}
              <circle r={34} fill={col} stroke={INK} strokeWidth={6} />
              <circle cx={-10} cy={-10} r={9} fill={WHITE} opacity={0.8} />
            </g>
          );
        })()}
        {/* cold sparkles */}
        {Array.from({ length: 26 }).map((_, i) => {
          const x = 120 + rnd(i) * 840, ph = (t * (0.12 + rnd(i + 9) * 0.1) + rnd(i + 3)) % 1;
          return <circle key={i} cx={x + Math.sin(t * 2 + i) * 14} cy={200 + ph * 1000} r={2 + rnd(i + 5) * 3} fill={WHITE} opacity={0.5 * Math.sin(ph * Math.PI) * build} />;
        })}
      </svg>
      <Hud x={80} y={92} text="◈ QUANTUM" color={col} o={clamp(build)} />
      <Pill x={540} y={170} text="THE QUANTUM COMPUTER" size={50} fill={VIOLET} s={pop(t, qAt - 0.05) * (1 - prog(t, cAt - 0.1, cAt + 0.05, lin))} rot={-2} />
      <Pill x={540} y={170} text="COMPLETELY DIFFERENT" size={56} fill={WHITE} s={pop(t, cAt)} rot={-2} />
      <Pill x={540} y={1250} text="A NEW KIND OF MACHINE" size={38} fill={VIOLET} s={pop(t, dAt + 0.25)} />
    </AbsoluteFill>
  );
};

/* ===================== 11. Bits vs qubits ===================== */
export const qubitTimes = () => ({
  zero: wordAt(11, "zero"), one: wordAt(11, "one"), q: wordAt(11, "qubits"), mix: wordAt(11, "mix"), both: wordAt(11, "both"),
});
export const S11Qubit: React.FC = () => {
  const t = useT();
  const bitsAt = wordAt(11, "bits"), { zero, one, q, mix, both } = qubitTimes();
  const bitS = clamp(pop(t, bitsAt - 0.05)) * (1 - prog(t, q - 0.15, q + 0.1, lin));
  const flip = prog(t, one - 0.12, one + 0.2, eo);        // coin flips 0 -> 1
  const showOne = t >= one - 0.01;
  const sphereS = clamp(pop(t, q - 0.05));
  // Bloch vector: starts at the top (|0>), and swings down to the equator (a mix) at "mix of both"
  const tilt = prog(t, mix - 0.15, both + 0.35, eo) * (Math.PI / 2);
  const spin = (t - q) * 3.2;
  const R = 260;
  const vx = Math.sin(tilt) * Math.cos(spin) * R, vy = -Math.cos(tilt) * R, vz = Math.sin(tilt) * Math.sin(spin) * R;
  const px = vx, py = vy + vz * 0.22;                      // flat perspective
  const mixed = clamp((t - mix) / 0.3);
  return (
    <AbsoluteFill>
      <Night glow="rgba(180,140,255,0.20)" grid={0.035} />
      {/* BIT card */}
      <svg width={1080} height={1920} style={FILL}>
        <g transform={`translate(540,640) scale(${bitS})`}>
          <rect x={-330} y={-330} width={660} height={660} rx={50} fill="rgba(29,26,82,0.85)" stroke={CYAN} strokeWidth={7} />
          <g transform={`scale(${Math.abs(Math.cos(flip * Math.PI)) || 0.02},1)`}>
            <circle r={190} fill={showOne ? ORANGE : CYAN} stroke={INK} strokeWidth={10} />
            <text y={90} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={250} fill={INK}>{showOne ? "1" : "0"}</text>
          </g>
          {t > zero - 0.05 && <text x={-250} y={-250} fontFamily={MONO} fontWeight={700} fontSize={36} fill={CYAN}>BIT</text>}
          <text x={0} y={300} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} fill={WHITE} opacity={0.8}>ONE OR THE OTHER</text>
        </g>
        {/* QUBIT sphere */}
        <g transform={`translate(540,760) scale(${sphereS})`}>
          <circle r={R} fill="rgba(29,26,82,0.55)" stroke={VIOLET} strokeWidth={7} />
          <ellipse rx={R} ry={R * 0.22} fill="none" stroke={VIOLET} strokeWidth={3} strokeDasharray="14 10" opacity={0.7} />
          <ellipse rx={R * 0.4} ry={R} fill="none" stroke={VIOLET} strokeWidth={2} opacity={0.35} />
          <line x1={0} y1={-R - 30} x2={0} y2={R + 30} stroke={WHITE} strokeWidth={3} opacity={0.35} />
          <text x={0} y={-R - 48} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={54} fill={CYAN}>0</text>
          <text x={0} y={R + 92} textAnchor="middle" fontFamily={MONT} fontWeight={800} fontSize={54} fill={ORANGE}>1</text>
          {/* vector */}
          <line x1={0} y1={0} x2={px} y2={py} stroke={PINK} strokeWidth={10} strokeLinecap="round" />
          <circle cx={px} cy={py} r={26 + mixed * 6} fill={PINK} stroke={INK} strokeWidth={6} />
          <circle cx={px} cy={py} r={52 + mixed * 22} fill="none" stroke={PINK} strokeWidth={4} opacity={0.5 * mixed} />
          <circle r={9} fill={WHITE} />
        </g>
      </svg>
      <Pill x={540} y={170} text="CLASSIC BITS" size={50} fill={CYAN} s={pop(t, bitsAt - 0.1) * (1 - prog(t, q - 0.15, q + 0.05, lin))} rot={-2} />
      <Pill x={300} y={1160} text="0" size={54} fill={CYAN} s={pop(t, zero - 0.03) * (1 - prog(t, q - 0.1, q + 0.1, lin))} rot={-3} />
      <Pill x={780} y={1160} text="1" size={54} fill={ORANGE} s={pop(t, one - 0.03) * (1 - prog(t, q - 0.1, q + 0.1, lin))} rot={3} />
      <Pill x={540} y={170} text="QUBITS" size={64} fill={VIOLET} s={pop(t, q)} rot={-2} />
      <Pill x={540} y={1170} text="A MIX OF 0 AND 1" size={50} fill={PINK} s={pop(t, mix - 0.05)} rot={2} />
    </AbsoluteFill>
  );
};

/* ===================== 12. Not faster at everything · early ===================== */
export const earlyTimes = () => ({
  not: wordAt(12, "not"), every: wordAt(12, "everything"), solve: wordAt(12, "solve"), hard: wordAt(12, "hard"), prob: wordAt(12, "problems"),
  still: wordAt(12, "still"), early: wordAt(12, "early"),
});
const Mail: React.FC = () => (
  <g stroke={INK} strokeWidth={6} strokeLinejoin="round"><rect x={-44} y={-30} width={88} height={60} rx={8} fill={WHITE} /><path d="M -44 -26 L 0 8 L 44 -26" fill="none" /></g>
);
const Play: React.FC = () => (
  <g stroke={INK} strokeWidth={6} strokeLinejoin="round"><rect x={-48} y={-34} width={96} height={68} rx={14} fill={RED} /><path d="M -14 -18 L 24 0 L -14 18 Z" fill={WHITE} /></g>
);
const Pad: React.FC = () => (
  <g stroke={INK} strokeWidth={6} strokeLinejoin="round"><rect x={-52} y={-28} width={104} height={58} rx={26} fill={CYAN} /><path d="M -28 -8 V 12 M -38 2 H -18" stroke={INK} /><circle cx={24} cy={-2} r={7} fill={INK} /><circle cx={38} cy={12} r={7} fill={INK} /></g>
);
const Atom: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {[0, 60, 120].map((r) => <ellipse key={r} rx={78} ry={28} transform={`rotate(${r})`} fill="none" stroke={VIOLET} strokeWidth={5} />)}
    {[0, 1, 2].map((i) => { const a = t * 3 + (i * Math.PI * 2) / 3, r = i * 60 * (Math.PI / 180); const x = Math.cos(a) * 78, y = Math.sin(a) * 28; return <circle key={i} cx={x * Math.cos(r) - y * Math.sin(r)} cy={x * Math.sin(r) + y * Math.cos(r)} r={9} fill={PINK} stroke={INK} strokeWidth={3} />; })}
    <circle r={18} fill={ORANGE} stroke={INK} strokeWidth={5} />
  </g>
);
export const S12Early: React.FC = () => {
  const t = useT();
  const { not, every, solve, prob, still, early } = earlyTimes();
  const stamp = (at: number) => { const k = pop(t, at); return k <= 0 ? 0 : k; };
  const bar = prog(t, still, early + 0.9, eo) * 0.16 + 0.0;
  return (
    <AbsoluteFill>
      <Night glow="rgba(180,140,255,0.16)" grid={0.035} />
      <svg width={1080} height={1920} style={FILL}>
        {/* everyday tasks card */}
        <g transform={`translate(540,430) scale(${clamp(pop(t, not - 0.05))})`}>
          <rect x={-440} y={-190} width={880} height={380} rx={44} fill="rgba(29,26,82,0.85)" stroke={CYAN} strokeWidth={7} />
          <text x={0} y={-120} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} fill={CYAN}>EVERYDAY TASKS</text>
          <g transform="translate(-250,20)"><Mail /></g><g transform="translate(0,20)"><Play /></g><g transform="translate(250,20)"><Pad /></g>
          <g opacity={prog(t, every, every + 0.2, eo)}>
                        <g transform={`translate(335,-110) scale(${stamp(every)})`}>
              <circle r={52} fill={RED} stroke={INK} strokeWidth={7} /><path d="M -22 -22 L 22 22 M 22 -22 L -22 22" stroke={WHITE} strokeWidth={13} strokeLinecap="round" />
            </g>
          </g>
        </g>
        {/* hard problems card */}
        <g transform={`translate(540,880) scale(${clamp(pop(t, solve - 0.1))})`}>
          <rect x={-440} y={-190} width={880} height={380} rx={44} fill="rgba(29,26,82,0.85)" stroke={VIOLET} strokeWidth={7} />
          <text x={0} y={-120} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={36} fill={VIOLET}>VERY HARD PROBLEMS</text>
          <g transform="translate(-150,30)"><Atom t={t} /></g>
          <g transform="translate(180,30)">
            {[[-60, -30], [0, 30], [60, -30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20} fill={i === 1 ? ORANGE : CYAN} stroke={INK} strokeWidth={5} />)}
            <path d="M -60 -30 L 0 30 L 60 -30" fill="none" stroke={INK} strokeWidth={8} />
            <path d="M -60 -30 L 0 30 L 60 -30" fill="none" stroke={WHITE} strokeWidth={3} />
          </g>
          <g transform={`translate(335,-110) scale(${stamp(prob)})`}>
            <circle r={52} fill={GREEN} stroke={INK} strokeWidth={7} /><path d="M -24 2 L -6 22 L 28 -20" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
        {/* early progress bar */}
        <g transform={`translate(540,1195) scale(${clamp(pop(t, still - 0.05))})`}>
          <rect x={-420} y={-30} width={840} height={60} rx={30} fill={INK} stroke={WHITE} strokeWidth={5} />
          <rect x={-410} y={-20} width={820 * bar} height={40} rx={20} fill={ORANGE} />
          <text x={-420} y={-52} fontFamily={MONO} fontWeight={700} fontSize={32} fill={WHITE} opacity={0.85}>PROGRESS</text>
          <text x={420} y={-52} textAnchor="end" fontFamily={MONO} fontWeight={700} fontSize={32} fill={WHITE} opacity={0.85}>READY FOR EVERYONE</text>
        </g>
      </svg>
      <Pill x={540} y={140} text="NOT FASTER AT EVERYTHING" size={48} fill={WHITE} s={pop(t, not - 0.08)} rot={-2} />
      <Pill x={540} y={1090} text="COULD SOLVE SOME" size={42} fill={VIOLET} s={pop(t, wordAt(12, "certain") - 0.02)} />
      <Pill x={540} y={1290} text="STILL EARLY" size={50} fill={ORANGE} s={pop(t, early - 0.05)} rot={-2} />
    </AbsoluteFill>
  );
};

/* ===================== 13. CTA ===================== */
export const ctaTimes = () => ({
  which: wordAt(13, "which"), type: wordAt(13, "type"), fasc: wordAt(13, "fascinates"), comment: wordAt(13, "comment"),
  follow: wordAt(13, "follow"), 
});
export const S13End: React.FC = () => {
  const t = useT();
  const { which, type, fasc, comment, follow } = ctaTimes();
  const icons = [
    { x: 140, node: <Chip size={70} die={CYAN} pins={4} />, s: 1 },
    { x: 300, node: <g transform="scale(0.21)"><Board /></g>, s: 1 },
    { x: 460, node: <g transform="scale(0.2)"><Phone /></g>, s: 1 },
    { x: 620, node: <g transform="scale(0.16) translate(0,-80)"><Laptop open={1} /></g>, s: 1 },
    { x: 780, node: <g transform="translate(0,52) scale(0.27)"><Cabinet w={200} h={440} t={t} accent={ORANGE} /></g>, s: 1 },
    { x: 940, node: <g><circle r={36} fill={VIOLET} stroke={INK} strokeWidth={6} /><circle r={62} fill="none" stroke={VIOLET} strokeWidth={4} opacity={0.6} /></g>, s: 1 },
  ];
  // spotlight sweeps across the icons during "which type of computer fascinates you the most"
  const sweep = prog(t, which + 0.2, fasc + 0.6, lin) * (icons.length - 1);
  const hl = (i: number) => clamp(1 - Math.abs(sweep - i)) * clamp((t - which) / 0.2);
  const tap = prog(t, follow + 0.35, follow + 0.5, lin) * (1 - prog(t, follow + 0.5, follow + 0.7, lin));
  const followed = t > follow + 0.5;
  return (
    <AbsoluteFill>
      <Night glow="rgba(46,196,241,0.14)" grid={0.04} />
      <svg width={1080} height={1920} style={FILL}>
        {icons.map((ic, i) => {
          const k = clamp(pop(t, which - 0.2 + i * 0.07)), h = hl(i);
          return (
            <g key={i} transform={`translate(${ic.x},690) scale(${k * (1 + 0.25 * h)})`}>
              <circle r={70} fill={h > 0.3 ? "rgba(46,196,241,0.2)" : "rgba(29,26,82,0.8)"} stroke={h > 0.3 ? ORANGE : CYAN} strokeWidth={5 + h * 3} />
              <g>{ic.node}</g>
            </g>
          );
        })}
        {/* comment bubble */}
        <g transform={`translate(540,990) scale(${clamp(pop(t, comment))})`}>
          <rect x={-330} y={-70} width={660} height={140} rx={50} fill={WHITE} stroke={INK} strokeWidth={7} />
          <path d="M -60 70 L -90 118 L -10 70 Z" fill={WHITE} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
          <circle cx={-250} cy={0} r={34} fill={ORANGE} stroke={INK} strokeWidth={5} />
          <text x={-190} y={14} fontFamily={MONT} fontWeight={800} fontSize={44} fill={INK}>My favourite is…</text>
        </g>
      </svg>
      <Pill x={540} y={190} text="YOUR TURN" size={60} fill={ORANGE} s={pop(t, LINE_START(13) - 0.1) * (1 - prog(t, which - 0.15, which, lin))} rot={-2} />
      <Pill x={540} y={190} text="WHICH FASCINATES YOU?" size={52} fill={WHITE} s={pop(t, which - 0.1)} rot={-2} />
      <Pill x={540} y={300} text="the most" size={36} fill={CYAN} s={pop(t, wordAt(13, "most") - 0.05)} />
      {/* follow button */}
      <div style={{ position: "absolute", left: 540, top: 1180, transform: `translate(-50%,-50%) scale(${clamp(pop(t, follow - 0.3)) * (1 - 0.12 * tap)})` }}>
        <div style={{ background: followed ? GREEN : ORANGE, color: INK, border: `7px solid ${INK}`, borderRadius: 999, padding: "10px 60px 14px", fontFamily: MONT, fontWeight: 800, fontSize: 64, boxShadow: `7px 8px 0 ${INK}`, whiteSpace: "nowrap" }}>
          {followed ? "✓ FOLLOWING" : "+ FOLLOW"}
        </div>
      </div>
      {/* tap ring */}
      {t > follow + 0.3 && t < follow + 1.0 && (() => { const k = (t - follow - 0.3) / 0.7; return <div style={{ position: "absolute", left: 640, top: 1200, width: 60 + k * 160, height: 60 + k * 160, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `6px solid ${WHITE}`, opacity: 1 - k }} />; })()}
    </AbsoluteFill>
  );
};
