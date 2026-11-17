import React from "react";
import { AbsoluteFill } from "remotion";
import { Helix3D, HelixDefs } from "./Helix";
/* Genetic algorithm thumbnails: vertical 1080x1920 and wide 1280x720. Cream, ink, orange. */
const BG = "#F2EBDD", INK = "#1B1A17", ORG = "#FF6B35", CT = "#F2EBDD";
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };
const T = (p: { x: number; y: number; s: number; t: string; f?: string; a?: "middle" | "start"; ls?: number }) => <text x={p.x} y={p.y} textAnchor={p.a || "middle"} fontSize={p.s} fontWeight={800} fill={p.f || INK} letterSpacing={p.ls || 0} style={FF}>{p.t}</text>;
const Cells: React.FC<{ x: number; y: number; w: number; h: number; gap: number; word: string; hi?: number[] }> = ({ x, y, w, h, gap, word, hi = [] }) => (
  <g>{word.split("").map((c, i) => <g key={i}><rect x={x + i * (w + gap)} y={y} width={w} height={h} rx={w * 0.14} fill={hi.includes(i) ? ORG : INK} /><text x={x + i * (w + gap) + w / 2} y={y + h * 0.72} textAnchor="middle" fontSize={h * 0.62} fontWeight={800} fill={hi.includes(i) ? INK : CT} style={FF}>{c}</text></g>)}</g>
);
const Arrow: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => <path d={`M${x},${y} h${s} m${-s * 0.3},${-s * 0.3} l${s * 0.3},${s * 0.3} l${-s * 0.3},${s * 0.3}`} stroke={ORG} strokeWidth={s * 0.14} fill="none" strokeLinecap="round" strokeLinejoin="round" />;

export const GaThumb: React.FC<{ wide?: boolean }> = ({ wide }) => {
  if (!wide) return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs><HelixDefs /></defs>
        <T x={540} y={250} s={64} t="A COMPUTER FOUND IT IN" />
        <T x={540} y={450} s={170} t="500 TRIES" f={ORG} />
        <T x={220} y={600} s={64} t="NOT" />
        <T x={650} y={612} s={130} t="200,000+" />
        <line x1={400} y1={565} x2={900} y2={565} stroke={ORG} strokeWidth={16} strokeLinecap="round" />
        <Helix3D cx={540} y0={720} N={19} sp={30} R={175} k={1.55} t={1.15} t0={-5} tilt={-6} />
        <rect x={190} y={1375} width={700} height={92} rx={46} fill={INK} />
        <T x={540} y={1438} s={46} t="GENETIC ALGORITHM" f={CT} ls={3} />
      </svg>
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ background: BG }}>
      <svg width={1280} height={720} style={{ position: "absolute", inset: 0 }}>
        <defs><HelixDefs /></defs>
        <T x={62} y={110} s={44} t="A COMPUTER FOUND IT IN" a="start" />
        <T x={56} y={270} s={178} t="500 TRIES" f={ORG} a="start" />
        <T x={62} y={400} s={54} t="NOT" a="start" />
        <T x={190} y={406} s={110} t="200,000+" a="start" />
        <line x1={186} y1={372} x2={640} y2={372} stroke={ORG} strokeWidth={14} strokeLinecap="round" />
        <Cells x={62} y={445} w={76} h={96} gap={8} word="LIFE" hi={[0, 1, 2, 3]} />
        <rect x={62} y={585} width={540} height={84} rx={42} fill={INK} />
        <T x={332} y={644} s={42} t="GENETIC ALGORITHM" f={CT} ls={3} />
        <Helix3D cx={1085} y0={30} N={28} sp={24.5} R={138} k={1.2} t={1.15} t0={-5} tilt={-6} />
      </svg>
    </AbsoluteFill>
  );
};
