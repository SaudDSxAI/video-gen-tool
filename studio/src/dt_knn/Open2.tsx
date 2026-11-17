import React from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";

/* KNN opening, people version: "You become like the 5 people closest to you."
   One person in the middle. The 5 closest walk up, their colour flows into you.
   Then different people come closer and you change. Then the title. No dots, no scatter plot. */
const FPS = 30, W = 1080, H = 1920;
export const KNN_OPEN2_TOTAL = 10 * FPS;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };
const AMB = "#E8452C", VIO = "#0F7B6C", GREY = "#B9B09D", BG = "#F1E9D8", INK = "#1B1A17", DISC = "#E6DAC0";
const YX = 540, YY = 900;
const dsc = (y: number) => 0.8 + 0.5 * (y - 300) / 1100;
const pol = (ang: number, r: number) => [Math.min(985, Math.max(95, YX + r * 0.78 * Math.cos(ang * Math.PI / 180))), YY + r * 0.8 * Math.sin(ang * Math.PI / 180)];

/* groups: A = warm friends (4 amber + 1 violet) start close; B = violet group start far, walk in later */
const A = [[200, 290, AMB], [255, 310, AMB], [320, 285, AMB], [20, 300, VIO], [150, 335, AMB]] as [number, number, string][];
const B = [[170, 540, VIO], [232, 560, VIO], [292, 545, VIO], [352, 530, VIO], [95, 560, VIO]] as [number, number, string][];
const B_NEAR = [270, 290, 275, 285, 300];
const FILL = [[60, 760, 0], [480, 360, 0], [720, 400, 0], [900, 560, 0], [90, 1130, 0], [940, 1150, 0], [260, 1330, 0], [540, 1350, 0], [790, 1320, 0], [330, 470, 0]] as number[][];
export const TA = [2.4, 2.62, 2.84, 3.06, 3.28];
export const FILLA = [3.95, 4.75];
export const WALK = [5.0, 5.9];
export const TB = [5.7, 5.85, 6.0, 6.15, 6.3];
export const FILLB = [6.75, 7.55];
export const TITLE = 7.8;

const Person: React.FC<{ x: number; y: number; s: number; color: string; op: number; bob?: number; glow?: number }> = ({ x, y, s, color, op, bob = 0, glow = 0 }) => (
  <g transform={`translate(${x},${y + bob}) scale(${s})`} opacity={op}>
    <ellipse cx={0} cy={12} rx={42} ry={9} fill={INK} opacity={0.16} />
    <path d="M-34,10 L-34,-38 Q-34,-72 0,-72 Q34,-72 34,-38 L34,10 Z" fill={color} stroke={INK} strokeWidth={glow > 0.5 ? 5 : 0} strokeLinejoin="round" />
    <circle cx={0} cy={-100} r={27} fill={color} stroke={INK} strokeWidth={glow > 0.5 ? 5 : 0} />
  </g>
);

export const KnnOpen2: React.FC<{ freeze?: number; silent?: boolean }> = ({ freeze, silent }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const fadeOut = freeze !== undefined ? 1 : 1 - eo(prog(t, 9.5, 10.0));
  const youOp = eo(prog(t, 0.2, 0.9));
  const fa = eio(prog(t, FILLA[0], FILLA[1])), fb = eio(prog(t, FILLB[0], FILLB[1]));
  const walk = eio(prog(t, WALK[0], WALK[1]));
  const outro = eo(prog(t, TITLE + 0.2, TITLE + 1.0));
  const nodes: React.ReactNode[] = [];

  // background crowd
  FILL.forEach((p, i) => {
    const ap = eo(prog(t, 1.0 + i * 0.07, 1.6 + i * 0.07));
    const dim = 1 - 0.8 * outro;
    nodes.push({ z: p[1], el: <Person key={"f" + i} x={p[0]} y={p[1]} s={dsc(p[1])} color={GREY} op={0.55 * ap * dim} /> });
  });
  // group A
  A.forEach(([ang, r, c], i) => {
    const ap = eo(prog(t, 1.2 + i * 0.1, 1.8 + i * 0.1));
    const hl = eb(prog(t, TA[i], TA[i] + 0.3));
    const rr = r + walk * (700 - r);
    const [x, y] = pol(ang, rr), bob = Math.sin(t * 9 + i) * (walk > 0 && walk < 1 ? 5 : 0);
    const op = ap * (0.4 + 0.6 * hl) * (1 - 0.75 * walk) * (1 - 0.8 * outro);
    nodes.push({ z: y, el: <Person key={"a" + i} x={x} y={y} s={dsc(y)} color={c} op={op} bob={bob} glow={hl * (1 - walk)} /> });
  });
  // group B
  B.forEach(([ang, r, c], i) => {
    const ap = eo(prog(t, 1.35 + i * 0.1, 1.95 + i * 0.1));
    const wp = eio(prog(t, WALK[0] + 0.1 + i * 0.08, WALK[0] + 1.1 + i * 0.08));
    const hl = eb(prog(t, TB[i], TB[i] + 0.3));
    const rr = r + wp * (B_NEAR[i] - r);
    const [x, y] = pol(ang, rr), bob = Math.sin(t * 9 + i * 2) * (wp > 0 && wp < 1 ? 5 : 0);
    const op = ap * (0.38 + 0.62 * hl) * (1 - 0.8 * outro);
    nodes.push({ z: y, el: <Person key={"b" + i} x={x} y={y} s={dsc(y)} color={c} op={op} bob={bob} glow={hl} /> });
  });
  nodes.sort((a: any, b: any) => a.z - b.z);

  // ribbons + number badges
  const rib: React.ReactNode[] = [];
  const ribbon = (key: string, x: number, y: number, col: string, p: number, fade: number) => {
    if (p <= 0 || fade <= 0) return;
    const sx = x, sy = y - 70 * dsc(y), ex = YX, ey = YY - 70 * dsc(YY), mx = (sx + ex) / 2, my = Math.min(sy, ey) - 80;
    rib.push(<path key={key} d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`} pathLength={1} stroke={col} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={0.9 * fade} />);
  };
  A.forEach(([ang, r, c], i) => {
    const [x, y] = pol(ang, r + walk * (700 - r));
    ribbon("ra" + i, x, y, c, eo(prog(t, FILLA[0] - 0.4 + i * 0.05, FILLA[0] + 0.3 + i * 0.05)), 1 - prog(t, FILLA[1], FILLA[1] + 0.3));
    const bp = eb(prog(t, TA[i] + 0.1, TA[i] + 0.35)) * (1 - prog(t, FILLA[1] + 0.1, FILLA[1] + 0.4));
    if (bp > 0) rib.push(<g key={"na" + i} transform={`translate(${x},${y - 135 * dsc(y)}) scale(${bp})`}><circle r={24} fill={INK} /><text y={9} textAnchor="middle" fontSize={28} fontWeight={800} fill={BG} style={FF}>{i + 1}</text></g>);
  });
  B.forEach(([ang, r, c], i) => {
    const wp = eio(prog(t, WALK[0] + 0.1 + i * 0.08, WALK[0] + 1.1 + i * 0.08));
    const [x, y] = pol(ang, r + wp * (B_NEAR[i] - r));
    ribbon("rb" + i, x, y, c, eo(prog(t, FILLB[0] - 0.4 + i * 0.05, FILLB[0] + 0.3 + i * 0.05)), 1 - prog(t, FILLB[1], FILLB[1] + 0.3));
    const bp = eb(prog(t, TB[i] + 0.1, TB[i] + 0.35)) * (1 - prog(t, FILLB[1] + 0.1, FILLB[1] + 0.4));
    if (bp > 0) rib.push(<g key={"nb" + i} transform={`translate(${x},${y - 135 * dsc(y)}) scale(${bp})`}><circle r={24} fill={INK} /><text y={9} textAnchor="middle" fontSize={28} fontWeight={800} fill={BG} style={FF}>{i + 1}</text></g>);
  });

  const ys = dsc(YY) * 1.12;
  const clipY = (p: number) => 12 - 150 * p;
  const txt = (s: string, a: number, b: number, y: number, size = 56) => {
    const o = eo(prog(t, a, a + 0.35)) * (1 - eo(prog(t, b - 0.3, b)));
    return o > 0 ? <text x={540} y={y - (1 - eo(prog(t, a, a + 0.35))) * -18} textAnchor="middle" fontSize={size} fontWeight={800} fill={INK} opacity={o} style={FF}>{s}</text> : null;
  };

  return (
    <AbsoluteFill style={{ background: BG, opacity: fadeOut }}>
      {!silent && <Audio src={staticFile("dt_knn/knn_open2_sfx.wav")} volume={1} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={18} /></filter>
          <filter id="bl2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={2.5} /></filter>
          <radialGradient id="spot" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff" stopOpacity={0.22} /><stop offset="100%" stopColor="#fff" stopOpacity={0} /></radialGradient>
          <clipPath id="ca"><rect x={-60} y={-130 + (150 - 150 * fa)} width={120} height={150} /></clipPath>
          <clipPath id="cb"><rect x={-60} y={-130 + (150 - 150 * fb)} width={120} height={150} /></clipPath>
        </defs>
        <ellipse cx={YX} cy={YY + 20} rx={540 * eo(prog(t, 0.1, 1.2))} ry={430 * eo(prog(t, 0.1, 1.2))} fill={DISC} />
        {nodes.map((n: any) => n.el)}
        {/* YOU */}
        <g transform={`translate(${YX},${YY}) scale(${ys})`} opacity={youOp * (1 + 0 * outro)}>
          <ellipse cx={0} cy={12} rx={42} ry={9} fill={INK} opacity={0.16} />
          <g fill={INK}><path d="M-34,10 L-34,-38 Q-34,-72 0,-72 Q34,-72 34,-38 L34,10 Z" /><circle cx={0} cy={-100} r={27} /></g>
          <g clipPath="url(#ca)" fill={AMB}><path d="M-34,10 L-34,-38 Q-34,-72 0,-72 Q34,-72 34,-38 L34,10 Z" /><circle cx={0} cy={-100} r={27} /></g>
          <g clipPath="url(#cb)" fill={VIO}><path d="M-34,10 L-34,-38 Q-34,-72 0,-72 Q34,-72 34,-38 L34,10 Z" /><circle cx={0} cy={-100} r={27} /></g>
          <text y={50} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK} opacity={0.85 * (1 - prog(t, 2.2, 2.5))} letterSpacing={4} style={FF}>YOU</text>
        </g>
        {rib}
        {fa > 0 && fa < 1 && <circle cx={YX} cy={YY - 70} r={40 + 220 * fa} fill="none" stroke={AMB} strokeWidth={6} opacity={0.8 * (1 - fa)} />}
        {fb > 0 && fb < 1 && <circle cx={YX} cy={YY - 70} r={40 + 220 * fb} fill="none" stroke={VIO} strokeWidth={6} opacity={0.8 * (1 - fb)} />}
        {txt("Who is closest to you?", 0.9, 2.4, 330)}
        {txt("You become like them", 4.5, 5.5, 330)}
        {txt("New neighbours, new you", 6.9, 7.8, 330)}
        {/* title */}
        {t > TITLE && (() => { const p = eb(prog(t, TITLE, TITLE + 0.5)), q = eo(prog(t, TITLE + 0.35, TITLE + 0.8)); return (
          <g>
            <text x={540} y={380} textAnchor="middle" fontSize={118} fontWeight={800} fill={INK} opacity={p} transform={`translate(0,${(1 - p) * 30})`} style={FF}>K-NEAREST</text>
            <text x={540} y={510} textAnchor="middle" fontSize={118} fontWeight={800} fill={VIO} opacity={p} transform={`translate(0,${(1 - p) * 30})`} style={FF}>NEIGHBORS</text>
            <text x={540} y={1250} textAnchor="middle" fontSize={44} fontWeight={600} fill={INK} opacity={0.85 * q} style={FF}>the closest ones decide</text>
          </g>); })()}
      </svg>
    </AbsoluteFill>
  );
};
