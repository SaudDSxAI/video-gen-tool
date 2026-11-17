import React from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";

/* Genetic algorithm hook (7.2 s). Cream paper, ink and orange.
   LEFT: a 3D DNA helix turns (spheres, depth, two colours). RIGHT: the algorithm runs on the word LIFE:
   parents -> selection -> crossover -> mutation -> many generations -> locked. Title at the end. */
const FPS = 30, W = 1080, H = 1920;
export const GA_OPEN_TOTAL = Math.round(7.2 * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };
const BG = "#F2EBDD", INK = "#1B1A17", ORG = "#FF6B35", CT = "#F2EBDD", CELL = "#1B1A17";
export const T = { rowIn: 0.8, sel: 1.8, cut: 2.25, cross: [2.5, 3.05], mut: 3.4, gen: [3.5, 5.3], lock: [4.0, 4.3, 4.55, 5.1], title: 5.7, end: 7.2 };
const CW = 100, CHT = 128, GAP = 10, X0 = 500;
const cx = (i: number) => X0 + i * (CW + GAP);
const ROWY = { A: 650, B: 820, C: 1060 };
const PA = "LINT", PB = "SIFT", TARGET = "LIFE";
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const Cell: React.FC<{ x: number; y: number; ch: string; locked?: boolean; sel?: number; op?: number; flash?: number; empty?: boolean }> = ({ x, y, ch, locked, sel = 0, op = 1, flash = 0, empty }) => (
  <g opacity={op}>
    <rect x={x} y={y} width={CW} height={CHT} rx={12} fill={locked ? ORG : empty ? "none" : CELL} stroke={empty ? INK : sel > 0 ? ORG : INK} strokeWidth={sel > 0 ? 3 + 4 * sel : 3} strokeDasharray={empty ? "10 8" : undefined} opacity={empty ? 0.45 : 1} />
    {!empty && <text x={x + CW / 2} y={y + 90} textAnchor="middle" fontSize={78} fontWeight={800} fill={locked ? INK : CT} style={FF}>{ch}</text>}
    {flash > 0 && <rect x={x} y={y} width={CW} height={CHT} rx={12} fill={ORG} opacity={0.95 * flash} />}
  </g>
);

export const GaOpen: React.FC<{ freeze?: number; silent?: boolean }> = ({ freeze, silent }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const fadeOut = freeze !== undefined ? 1 : 1 - eo(prog(t, 6.8, 7.2));

  // ---------- 3D DNA (left) ----------
  const N = 34, SPY = 25.5, DX = 240, DY0 = 605, R = 118;
  type It = { k: number; el: React.ReactNode };
  const items: It[] = [];
  const P: { x1: number; x2: number; y: number; d: number; sc1: number; sc2: number; vis: number }[] = [];
  for (let i = 0; i < N; i++) {
    const y = DY0 + i * SPY, ph = i * 0.45 + t * 1.3, s = Math.sin(ph), d = Math.cos(ph);
    const vis = eo(prog(t, 0.05 + i * 0.012, 0.5 + i * 0.012));
    P.push({ x1: DX + R * s * vis, x2: DX - R * s * vis, y, d, sc1: 1 + 0.25 * d, sc2: 1 - 0.25 * d, vis });
  }
  const hotI = 17, hot = t > T.mut && t < T.mut + 0.8;
  P.forEach((p, i) => {
    if (p.vis <= 0.01) return;
    const shade1 = (p.d + 1) / 2, shade2 = (1 - p.d) / 2;
    // rung (two halves)
    const rw = 6 + 4 * (1 - Math.abs(p.d)) , isHot = hot && i === hotI;
    items.push({ k: 0, el: (
      <g key={"r" + i} opacity={isHot ? 1 : 0.55 + 0.45 * (1 - Math.abs(p.d)) * 0.6 + 0.2}>
        <line x1={p.x1} y1={p.y} x2={DX} y2={p.y} stroke={isHot ? ORG : INK} strokeWidth={isHot ? 13 : rw} strokeLinecap="round" />
        <line x1={DX} y1={p.y} x2={p.x2} y2={p.y} stroke={ORG} strokeWidth={isHot ? 13 : rw} strokeLinecap="round" />
      </g>) });
    items.push({ k: p.d, el: <g key={"s1" + i} transform={`translate(${p.x1},${p.y}) scale(${p.sc1})`}><circle r={14} fill={p.d > 0 ? "url(#sph)" : "url(#sphB)"} /><circle cx={-4} cy={-5} r={3.5} fill="#fff" opacity={0.55 * shade1} /></g> });
    items.push({ k: -p.d, el: <g key={"s2" + i} transform={`translate(${p.x2},${p.y}) scale(${p.sc2})`}><circle r={14} fill={p.d < 0 ? "url(#sphO)" : "url(#sphOB)"} /><circle cx={-4} cy={-5} r={3.5} fill="#fff" opacity={0.55 * shade2} /></g> });
    if (i > 0 && P[i - 1].vis > 0.01) {
      const q = P[i - 1];
      items.push({ k: (p.d + q.d) / 2 - 0.01, el: <line key={"b1" + i} x1={q.x1} y1={q.y} x2={p.x1} y2={p.y} stroke={INK} strokeWidth={7 * (p.sc1 + q.sc1) / 2} strokeLinecap="round" opacity={0.35 + 0.65 * (shade1 + (q.d + 1) / 2) / 2} /> });
      items.push({ k: -(p.d + q.d) / 2 - 0.01, el: <line key={"b2" + i} x1={q.x2} y1={q.y} x2={p.x2} y2={p.y} stroke={ORG} strokeWidth={7 * (p.sc2 + q.sc2) / 2} strokeLinecap="round" opacity={0.35 + 0.65 * (shade2 + (1 - q.d) / 2) / 2} /> });
    }
  });
  items.sort((a, b) => a.k - b.k);
  const hotY = DY0 + hotI * SPY;

  // ---------- algorithm (right) ----------
  const rowA = eo(prog(t, T.rowIn, T.rowIn + 0.55)), rowB = eo(prog(t, T.rowIn + 0.1, T.rowIn + 0.65));
  const parentsFade = 1 - eo(prog(t, 3.3, 3.6));
  const settle = (i: number) => T.rowIn + 0.5 + i * 0.1;
  const ltr = (word: string, i: number, seed: number) => t >= settle(i) ? word[i] : ABC[Math.floor(rnd(Math.floor(t * 18) + i * 7 + seed) * 26)];
  const selP = prog(t, T.sel, T.sel + 0.2) * (1 - prog(t, T.sel + 0.4, T.sel + 0.65));
  const dimP = 1 - 0.55 * eo(prog(t, T.cross[0], T.cross[0] + 0.2));
  const cutP = eo(prog(t, T.cut, T.cut + 0.25)) * (1 - eo(prog(t, T.cross[1], T.cross[1] + 0.25)));
  const cp = eio(prog(t, T.cross[0], T.cross[1]));
  const childShown = t >= T.cross[1];
  const mutP = prog(t, T.mut, T.mut + 0.5);
  const evolving = t >= T.mut + 0.1;
  const childCell = (i: number) => {
    const locked = t >= T.lock[i];
    const ch = locked ? TARGET[i] : evolving ? ABC[Math.floor(rnd(Math.floor(t * 15) + i * 13 + 3) * 26)] : "LIFT"[i];
    return { locked, ch };
  };
  const rows: React.ReactNode[] = [];
  for (let i = 0; i < 4; i++) {
    const ax = cx(i) + (1 - rowA) * 600, bx = cx(i) + (1 - rowB) * 600;
    const keepA = i < 2;
    rows.push(<Cell key={"A" + i} x={ax} y={ROWY.A} ch={ltr(PA, i, 0)} sel={selP} op={rowA * parentsFade * dimP} />);
    rows.push(<Cell key={"B" + i} x={bx} y={ROWY.B} ch={ltr(PB, i, 40)} sel={selP} op={rowB * parentsFade * dimP} />);
    if (t >= T.cut) rows.push(<Cell key={"E" + i} x={cx(i)} y={ROWY.C} ch="" empty op={eo(prog(t, T.cut, T.cut + 0.25)) * (childShown ? 0 : 1)} />);
    if (t >= T.cross[0] && !childShown) {
      const src = keepA ? ROWY.A : ROWY.B, ch = keepA ? PA[i] : PB[i];
      rows.push(<Cell key={"F" + i} x={cx(i)} y={src + (ROWY.C - src) * cp} ch={ch} sel={1} />);
    }
    if (childShown) {
      const { locked, ch } = childCell(i);
      const mf = i === 3 && t >= T.mut ? 1 - mutP : 0;
      rows.push(<Cell key={"C" + i} x={cx(i)} y={ROWY.C} ch={ch} locked={locked} flash={mf} />);
    }
  }
  const lockPop = (i: number) => { const p = prog(t, T.lock[i], T.lock[i] + 0.25); return p > 0 && p < 1 ? 1 - p : 0; };
  const gens = 1 + Math.floor(62 * eo(prog(t, T.gen[0], T.gen[1])));
  const gOp = eo(prog(t, T.gen[0], T.gen[0] + 0.25)) * (1 - eo(prog(t, 5.5, 5.8)));
  const hookOp = eo(prog(t, 0.4, 0.7)) * (1 - eo(prog(t, 5.5, 5.8)));
  const hookS = 1.25 - 0.25 * eb(prog(t, 0.4, 0.75));
  const tp = eb(prog(t, T.title, T.title + 0.45)), sub = eo(prog(t, T.title + 0.3, T.title + 0.7));
  const midX = cx(0) + (4 * CW + 3 * GAP) / 2;

  return (
    <AbsoluteFill style={{ background: BG, opacity: fadeOut }}>
      {!silent && <Audio src={staticFile("dt_ga/ga_open_sfx.wav")} volume={1} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="sph" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#77705F" /><stop offset="100%" stopColor="#1B1A17" /></radialGradient>
          <radialGradient id="sphB" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#D6CCB6" /><stop offset="100%" stopColor="#8E8470" /></radialGradient>
          <radialGradient id="sphO" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#FFA77C" /><stop offset="100%" stopColor="#D84A14" /></radialGradient>
          <radialGradient id="sphOB" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#FFD2B8" /><stop offset="100%" stopColor="#E8956C" /></radialGradient>
        </defs>
        <g transform={`rotate(-8 ${DX} 1035)`}>{items.map((it) => it.el)}
          {hot && <circle cx={DX} cy={hotY} r={30 + 140 * prog(t, T.mut, T.mut + 0.7)} fill="none" stroke={ORG} strokeWidth={6} opacity={1 - prog(t, T.mut, T.mut + 0.7)} />}
        </g>
        {rowA > 0.5 && <text x={X0} y={ROWY.A - 14} fontSize={26} fontWeight={800} fill={INK} opacity={0.75 * parentsFade * rowA} letterSpacing={4} style={FF}>PARENT A</text>}
        {rowB > 0.5 && <text x={X0} y={ROWY.B - 14} fontSize={26} fontWeight={800} fill={INK} opacity={0.75 * parentsFade * rowB} letterSpacing={4} style={FF}>PARENT B</text>}
        {t >= T.cut && <text x={X0} y={ROWY.C - 14} fontSize={26} fontWeight={800} fill={ORG} opacity={eo(prog(t, T.cut, T.cut + 0.25))} letterSpacing={4} style={FF}>CHILD</text>}
        {t > T.sel && t < T.sel + 0.8 && <text x={midX} y={985} textAnchor="middle" fontSize={30} fontWeight={800} fill={ORG} opacity={selP * 2} letterSpacing={5} style={FF}>BEST PARENTS</text>}
        {cutP > 0 && <line x1={cx(2) - GAP / 2} y1={610} x2={cx(2) - GAP / 2} y2={970} stroke={ORG} strokeWidth={5} strokeDasharray="14 10" opacity={cutP} />}
        {rows}
        {t > T.mut && t < T.mut + 0.8 && <text x={cx(3) + CW / 2} y={ROWY.C - 20} textAnchor="middle" fontSize={26} fontWeight={800} fill={ORG} opacity={1 - prog(t, T.mut + 0.5, T.mut + 0.8)} letterSpacing={3} style={FF}>MUTATION</text>}
        {t > T.mut && t < T.mut + 0.6 && <circle cx={cx(3) + CW / 2} cy={ROWY.C + CHT / 2} r={40 + 170 * mutP} fill="none" stroke={ORG} strokeWidth={6} opacity={1 - mutP} />}
        {[0, 1, 2, 3].map((i) => lockPop(i) > 0 && <rect key={"lp" + i} x={cx(i) - 10 * (1 - lockPop(i)) - 4} y={ROWY.C - 4 - 10 * (1 - lockPop(i))} width={CW + 8 + 20 * (1 - lockPop(i))} height={CHT + 8 + 20 * (1 - lockPop(i))} rx={16} fill="none" stroke={ORG} strokeWidth={5} opacity={lockPop(i)} />)}
        {gOp > 0 && <g opacity={gOp}>
          <text x={midX} y={730} textAnchor="middle" fontSize={30} fontWeight={800} fill={INK} letterSpacing={7} opacity={0.8} style={FF}>GENERATION</text>
          <text x={midX} y={880} textAnchor="middle" fontSize={150} fontWeight={800} fill={ORG} style={FF}>{String(gens).padStart(2, "0")}</text>
        </g>}
        {hookOp > 0 && <g opacity={hookOp} transform={`translate(540,0) scale(${hookS}) translate(-540,0)`}>
          <text x={540} y={300} textAnchor="middle" fontSize={96} fontWeight={800} fill={INK} style={FF}>A COMPUTER</text>
          <text x={540} y={414} textAnchor="middle" fontSize={96} fontWeight={800} fill={ORG} style={FF}>THAT EVOLVES</text>
        </g>}
        {t > T.title && <g>
          <text x={540} y={340} textAnchor="middle" fontSize={136} fontWeight={800} fill={INK} opacity={tp} transform={`translate(0,${(1 - tp) * 30})`} style={FF}>GENETIC</text>
          <text x={540} y={482} textAnchor="middle" fontSize={124} fontWeight={800} fill={ORG} opacity={tp} transform={`translate(0,${(1 - tp) * 30})`} style={FF}>ALGORITHM</text>
          <text x={540} y={566} textAnchor="middle" fontSize={40} fontWeight={600} fill={INK} opacity={0.85 * sub} style={FF}>evolution, inside a computer</text>
        </g>}
      </svg>
    </AbsoluteFill>
  );
};
