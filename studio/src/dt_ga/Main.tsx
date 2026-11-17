import React from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import plan from "../../public/dt_ga/plan.json";
import { Helix3D, HelixDefs } from "./Helix";

/* Genetic algorithm, full video. Cream paper, ink and orange. Voice starts at 7.6 s (after the 7.2 s hook).
   Everything is timed from plan.json (sentence times + word times from the real voice). Nothing below y=1480, nothing right of x=970. */
const FPS = 30, W = 1080, H = 1920;
const SS = plan.SS as number[][][];
const WD = plan.W as { w: string; a: number; b: number; p: number }[];
const HE = (plan as any).START - 0.3; // hook ends, body begins
export const GA_TOTAL = Math.ceil(plan.TOTAL * FPS);
const sa = (p: number, s: number) => SS[p][s][0];
const sb = (p: number, s: number) => SS[p][s][1];
const wt = (p: number, word: string, occ = 0) => { const xs = WD.filter((w) => w.p === p && w.w.toLowerCase().replace(/[.,?!']/g, "") === word); return xs.length > occ ? xs[occ].a : sa(p, 0); };
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };
const BG = "#F2EBDD", INK = "#1B1A17", ORG = "#FF6B35", CT = "#F2EBDD";
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SECRET = "CODE";

/* ---------- small pieces ---------- */
const Cell: React.FC<{ x: number; y: number; w: number; h: number; ch: string; st?: number; op?: number; s?: number }> = ({ x, y, w, h, ch, st = 0, op = 1, s = 1 }) => {
  // st: 0 ink, 1 orange (match / locked), 2 secret outline, 3 empty dashed
  const fill = st === 1 ? ORG : st === 0 ? INK : "none";
  return (
    <g opacity={op} transform={`translate(${x + w / 2},${y + h / 2}) scale(${s}) translate(${-(x + w / 2)},${-(y + h / 2)})`}>
      <rect x={x} y={y} width={w} height={h} rx={w * 0.12} fill={fill} stroke={st === 2 ? ORG : INK} strokeWidth={st === 2 ? 5 : 3} strokeDasharray={st === 3 ? "10 8" : undefined} opacity={st === 3 ? 0.45 : 1} />
      {st !== 3 && <text x={x + w / 2} y={y + h * 0.72} textAnchor="middle" fontSize={h * 0.62} fontWeight={800} fill={st === 1 ? INK : st === 2 ? INK : CT} style={FF}>{ch}</text>}
    </g>
  );
};
const Row: React.FC<{ x: number; y: number; w: number; h: number; gap: number; word: string; match?: boolean[]; op?: number; pop?: number; st?: number; skip?: boolean[] }> = ({ x, y, w, h, gap, word, match = [], op = 1, pop = 1, st = 0, skip = [] }) => (
  <g opacity={op}>{word.split("").map((c, i) => skip[i] ? null : <Cell key={i} x={x + i * (w + gap)} y={y} w={w} h={h} ch={c} st={match[i] ? 1 : st} s={pop} />)}</g>
);
const Pill: React.FC<{ x: number; y: number; w: number; h: number; text: string; fill?: string; color?: string; size?: number; op?: number; s?: number; ls?: number }> = ({ x, y, w, h, text, fill = INK, color = CT, size = 38, op = 1, s = 1, ls = 3 }) => (
  <g opacity={op} transform={`translate(${x},${y}) scale(${s}) translate(${-x},${-y})`}>
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={fill} />
    <text x={x} y={y + size * 0.36} textAnchor="middle" fontSize={size} fontWeight={800} fill={color} letterSpacing={ls} style={FF}>{text}</text>
  </g>
);
const Panel: React.FC<{ text: string; a: number; b: number; t: number }> = ({ text, a, b, t }) => {
  const o = eo(prog(t, a, a + 0.3)) * (1 - eo(prog(t, b - 0.3, b)));
  if (o <= 0) return null;
  return <g opacity={o} transform={`translate(0,${(1 - o) * 14})`}><rect x={90} y={1130} width={900} height={104} rx={26} fill={INK} /><text x={540} y={1196} textAnchor="middle" fontSize={40} fontWeight={700} fill={CT} style={FF}>{text}</text></g>;
};
const Txt: React.FC<{ x: number; y: number; size: number; text: string; fill?: string; w?: number; ls?: number; op?: number; anchor?: "middle" | "start" }> = ({ x, y, size, text, fill = INK, w = 800, ls = 0, op = 1, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={w} fill={fill} letterSpacing={ls} opacity={op} style={FF}>{text}</text>
);
const Check: React.FC<{ x: number; y: number; r?: number; op?: number; s?: number; bad?: boolean }> = ({ x, y, r = 24, op = 1, s = 1, bad }) => (
  <g opacity={op} transform={`translate(${x},${y}) scale(${s})`}>
    <circle r={r} fill={bad ? INK : ORG} />
    {bad ? <path d={`M${-r * 0.32},${-r * 0.32} L${r * 0.32},${r * 0.32} M${r * 0.32},${-r * 0.32} L${-r * 0.32},${r * 0.32}`} stroke={CT} strokeWidth={5} strokeLinecap="round" />
      : <path d={`M${-r * 0.4},${0} L${-r * 0.1},${r * 0.32} L${r * 0.45},${-r * 0.35}`} stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
  </g>
);
const vis = (t: number, a: number, b: number, fi = 0.3, fo = 0.3) => eo(prog(t, a, a + fi)) * (1 - eo(prog(t, b - fo, b)));

/* ---------- term card at the top ---------- */
const TERMS: [number, string][] = [
  [HE + 0.1, "A GUESSING GAME"], [sa(0, 3) - 0.1, "GENETIC ALGORITHM"], [sa(1, 0) - 0.1, "THE BIG IDEA"], [sa(2, 0) - 0.1, "LET'S TRY IT"], [sa(2, 6), "FITNESS"],
  [sa(3, 0) - 0.1, "PARENTS"], [sa(3, 2) - 0.2, "SELECTION"], [sa(4, 0) - 0.1, "MAKING A CHILD"], [sa(4, 4) - 0.2, "CROSSOVER"],
  [sa(5, 0) - 0.1, "A PROBLEM"], [sa(5, 2) - 0.2, "MUTATION"], [sa(6, 0) - 0.1, "THE WHOLE PROCESS"], [sa(7, 0) - 0.1, "REAL USE"], [sa(8, 0) - 0.1, "REMEMBER"], [sa(9, 0) - 0.1, ""],
];

/* ---------- scene bits ---------- */
const MiniAntenna: React.FC<{ x: number; y: number; seed: number; op: number }> = ({ x, y, seed, op }) => {
  const pts: number[][] = [[0, 0]]; let px = 0, py = 0;
  for (let i = 0; i < 7; i++) { px = (rnd(seed * 9 + i) - 0.5) * 80; py -= 14 + rnd(seed * 5 + i + 3) * 12; pts.push([px, py]); }
  return <g transform={`translate(${x},${y})`} opacity={op}><ellipse rx={34} ry={7} fill={INK} opacity={0.25} /><polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /></g>;
};

export const GaMain: React.FC<{ freeze?: number; silent?: boolean }> = ({ freeze, silent }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const END = plan.END;

  /* top term pill */
  let termIdx = 0; TERMS.forEach(([a], i) => { if (t >= a) termIdx = i; });
  const termA = TERMS[termIdx][0], termTxt = TERMS[termIdx][1];
  const prevTxt = termIdx > 0 ? TERMS[termIdx - 1][1] : "";
  const tm = eo(prog(t, termA, termA + 0.3));
  const pillW = (s: string) => Math.max(260, s.length * 30 + 90);

  const nodes: React.ReactNode[] = [];

  /* ===== P0 : the guessing game ===== */
  {
    const a = HE, b = sb(0, 3);
    const o = vis(t, a, b, 0.4, 0.3); if (o > 0) {
      const secO = vis(t, HE, sa(0, 2), 0.4, 0.35), cw = 110, ch = 130, gap = 14, x0 = 540 - (4 * cw + 3 * gap) / 2;
      // secret + guess
      nodes.push(<g key="p0a" opacity={secO}>
        <Txt x={540} y={385} size={32} text="SECRET WORD" ls={8} op={0.7} />
        {[0, 1, 2, 3].map((i) => <Cell key={i} x={x0 + i * (cw + gap)} y={410} w={cw} h={ch} ch="?" st={0} s={eb(prog(t, HE + 0.1 + i * 0.08, HE + 0.5 + i * 0.08))} />)}
        {t > sa(0, 1) - 0.1 && <g>
          <Txt x={540} y={655} size={32} text="YOUR GUESS" ls={8} op={0.7} />
          <Row x={x0} y={680} w={cw} h={ch} gap={gap} word="COWS" match={[t > sa(0, 1) + 2.0, t > sa(0, 1) + 2.0, false, false]} pop={eb(prog(t, sa(0, 1) - 0.1, sa(0, 1) + 0.3))} />
        </g>}
        {t > sa(0, 1) + 2.0 && <Pill x={540} y={900} w={640} h={96} text="2 IN THE RIGHT PLACE" fill={ORG} color={INK} size={40} s={eb(prog(t, sa(0, 1) + 2.0, sa(0, 1) + 2.35))} />}
      </g>);
      // nature + computer
      const nO = vis(t, sa(0, 2) - 0.1, sa(0, 3) + 0.05, 0.4, 0.3);
      if (nO > 0) nodes.push(<g key="p0b" opacity={nO}>
        <Helix3D cx={270} y0={430} N={28} sp={17} R={66} k={0.62} t={t} t0={sa(0, 2) - 0.1} />
        <Txt x={270} y={975} size={34} text="NATURE" ls={8} />
        <rect x={600} y={500} width={330} height={230} rx={22} fill="none" stroke={INK} strokeWidth={8} />
        <rect x={680} y={730} width={170} height={36} fill={INK} /><rect x={640} y={762} width={250} height={14} rx={7} fill={INK} />
        {[0, 1, 2].map((r) => <g key={r}>{[0, 1, 2, 3].map((c) => <Cell key={c} x={622 + c * 76} y={522 + r * 66} w={64} h={54} ch={ABC[Math.floor(rnd(Math.floor(t * 9) + r * 5 + c * 11) * 26)]} st={(r === 1 && c < 2 && t > sa(0, 2) + 1.5) ? 1 : 0} />)}</g>)}
        <Txt x={765} y={975} size={34} text="COMPUTER" ls={8} />
      </g>);
      const tO = eb(prog(t, sa(0, 3), sa(0, 3) + 0.45));
      if (tO > 0) nodes.push(<g key="p0c" opacity={Math.min(1, tO) * (1 - eo(prog(t, sb(0, 3) - 0.3, sb(0, 3))))} transform={`translate(0,${(1 - tO) * 26})`}>
        <Txt x={540} y={640} size={134} text="GENETIC" />
        <Txt x={540} y={790} size={122} text="ALGORITHM" fill={ORG} />
        <Txt x={540} y={880} size={40} text="evolution, inside a computer" w={600} />
      </g>);
      nodes.push(<Panel key="p0p" text="Feedback = letters in the right place" a={sa(0, 1) + 2.0} b={sb(0, 1)} t={t} />);
    }
  }

  /* ===== P1 : the big idea ===== */
  {
    const a = sa(1, 0) - 0.2, b = sb(1, 3);
    const o = vis(t, a, b, 0.4, 0.3); if (o > 0) {
      const words = ["MKRT", "COWS", "RILN", "BAKE", "TUNA", "MODE"], fit = [0, 2, 0, 1, 0, 3];
      const cardW = 330, cardH = 112, xs = [195, 555], ys = [400, 545, 690];
      const fadeGrid = 1 - eo(prog(t, sa(1, 3) - 0.1, sa(1, 3) + 0.3));
      nodes.push(<g key="p1a" opacity={fadeGrid}>
        <Txt x={540} y={365} size={32} text="MANY GUESSES" ls={8} op={0.7 * eo(prog(t, sa(1, 0), sa(1, 0) + 0.3))} />
        {words.map((wd, i) => {
          const col = i % 2, row = Math.floor(i / 2), x = xs[col], y = ys[row];
          const ap = eb(prog(t, sa(1, 0) + 0.25 + i * 0.28, sa(1, 0) + 0.65 + i * 0.28));
          const dead = fit[i] === 0 ? 1 - 0.75 * eo(prog(t, sa(1, 1) + 1.0, sa(1, 1) + 1.4)) : 1;
          const bo = eb(prog(t, sa(1, 1) + 0.15 + i * 0.1, sa(1, 1) + 0.45 + i * 0.1));
          return <g key={i} opacity={ap > 0 ? dead : 0} transform={`translate(${x + cardW / 2},${y + cardH / 2}) scale(${Math.min(1, ap)}) translate(${-(x + cardW / 2)},${-(y + cardH / 2)})`}>
            <rect x={x} y={y} width={cardW} height={cardH} rx={22} fill={INK} />
            <Txt x={x + 120} y={y + 76} size={60} text={wd.split("").join(" ")} fill={CT} />
            {bo > 0 && <g transform={`translate(${x + cardW - 52},${y + cardH / 2}) scale(${bo})`}><circle r={34} fill={fit[i] > 0 ? ORG : CT} stroke={INK} strokeWidth={4} /><text y={15} textAnchor="middle" fontSize={42} fontWeight={800} fill={INK} style={FF}>{fit[i]}</text></g>}
          </g>;
        })}
        {t > sa(1, 2) && <g>
          {[0, 1, 2].map((i) => {
            const p = eo(prog(t, sa(1, 2) + 0.1 + i * 0.2, sa(1, 2) + 0.6 + i * 0.2)), cx = [250, 540, 830][i];
            const kids = ["COKE", "MOWS", "BADE"], mutI = [1, 3, 2][i], x = cx - 105;
            const flash = i === 0 ? prog(t, wt(1, "changes"), wt(1, "changes") + 0.5) : 0;
            return <g key={i} opacity={p}>
              <path d={`M${[300, 540, 780][i]},830 L${cx},${900 - 8 + (1 - p) * 20}`} stroke={ORG} strokeWidth={5} strokeLinecap="round" strokeDasharray="10 8" fill="none" />
              <rect x={x} y={920} width={210} height={90} rx={18} fill={INK} />
              {kids[i].split("").map((c, k) => <text key={k} x={x + 38 + k * 45} y={985} textAnchor="middle" fontSize={50} fontWeight={800} fill={i === 0 && k === 1 && flash > 0 ? ORG : CT} style={FF}>{c}</text>)}
            </g>;
          })}
          <Txt x={540} y={1060} size={30} text="NEW GUESSES" ls={8} op={0.7 * eo(prog(t, sa(1, 2) + 0.4, sa(1, 2) + 0.7))} />
        </g>}
      </g>);
      // generations loop
      const lp = eo(prog(t, sa(1, 3) + 0.1, sa(1, 3) + 0.5));
      if (lp > 0) {
        const gen = 1 + Math.floor(98 * eo(prog(t, sa(1, 3) + 0.4, sb(1, 3) - 0.3)));
        const rot = (t - sa(1, 3)) * 160;
        nodes.push(<g key="p1b" opacity={lp * (1 - eo(prog(t, sb(1, 3) - 0.3, sb(1, 3))))}>
          <g transform={`rotate(${rot} 540 700)`}>
            <path d="M540,480 A220,220 0 0 1 760,700" stroke={ORG} strokeWidth={16} fill="none" strokeLinecap="round" /><path d="M760,700 l-26,-30 M760,700 l-34,28" stroke={ORG} strokeWidth={16} strokeLinecap="round" />
            <path d="M540,920 A220,220 0 0 1 320,700" stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" /><path d="M320,700 l26,30 M320,700 l34,-28" stroke={INK} strokeWidth={16} strokeLinecap="round" />
          </g>
          <Txt x={540} y={650} size={30} text="GENERATION" ls={8} op={0.8} />
          <Txt x={540} y={770} size={120} text={String(gen).padStart(2, "0")} fill={ORG} />
        </g>);
      }
    }
  }

  /* ===== P2 + P3 : fitness and selection (shared rows) ===== */
  {
    const a = sa(2, 0) - 0.2, b = sb(3, 3);
    const o = vis(t, a, b, 0.4, 0.35); if (o > 0) {
      const cw = 80, chh = 96, gap = 10, x0 = 110, ys = [590, 722, 854, 986];
      const words = ["COWS", "MODE", "BAKE", "TUNA"], fit = [2, 3, 1, 0], chance = [33, 50, 17, 0];
      const rowT = [sa(2, 2) + 0.25, sa(2, 2) + 0.7, sa(2, 2) + 1.15, sa(2, 2) + 1.6];
      const badgeT = [sa(2, 3) + 0.5, sa(2, 4) + 0.3, wt(2, "bake") + 0.6, wt(2, "tuna") + 0.55];
      const secW = 4 * cw + 3 * gap, sx = 540 - secW / 2;
      const selT = sa(3, 3);
      const dimOf = (i: number) => (i === 2 || i === 3) ? 1 - 0.75 * eo(prog(t, selT, selT + 0.4)) : 1;
      nodes.push(<g key="p23" opacity={o}>
        {t > sa(2, 1) && <g opacity={eo(prog(t, sa(2, 1), sa(2, 1) + 0.3))}>
          <Txt x={540} y={335} size={30} text="SECRET WORD" ls={8} op={0.7} />
          <Row x={sx} y={355} w={cw} h={chh} gap={gap} word={SECRET} st={2} />
          <Txt x={540} y={500} size={28} text="the computer cannot see this" w={600} op={0.6} />
        </g>}
        {t > sa(2, 2) && <Txt x={x0 + 175} y={565} size={28} text="GUESSES" ls={6} op={0.65} />}
        {t > sa(2, 6) - 0.1 && <Txt x={540} y={565} size={28} text="FITNESS" ls={6} op={0.8 * eo(prog(t, sa(2, 6) - 0.1, sa(2, 6) + 0.2))} fill={ORG} />}
        {t > sa(3, 1) && <Txt x={640} y={565} size={28} text="CHANCE" ls={6} anchor="start" op={0.8 * eo(prog(t, sa(3, 1), sa(3, 1) + 0.3))} fill={ORG} />}
        {words.map((wd, i) => {
          const ap = eb(prog(t, rowT[i], rowT[i] + 0.35)); if (ap <= 0) return null;
          const m = wd.split("").map((c, k) => c === SECRET[k]);
          const showM = t >= badgeT[i] - 0.4;
          const bo = eb(prog(t, badgeT[i], badgeT[i] + 0.3));
          const y = ys[i];
          const bw = chance[i] * 4.6, bg = eo(prog(t, sa(3, 1) + 0.15 + i * 0.1, sa(3, 1) + 0.8 + i * 0.1));
          const par = (i === 0 || i === 1) && t > selT ? eb(prog(t, selT, selT + 0.35)) : 0;
          const hi = (i === 1 ? prog(t, wt(3, "mode"), wt(3, "mode") + 0.3) : i === 0 ? prog(t, wt(3, "cows"), wt(3, "cows") + 0.3) : 0) * (t < selT ? 1 : 1);
          return <g key={i} opacity={dimOf(i)}>
            {(hi > 0) && <rect x={x0 - 18} y={y - 14} width={850} height={chh + 28} rx={22} fill="none" stroke={ORG} strokeWidth={5} opacity={hi} />}
            <Row x={x0} y={y} w={cw} h={chh} gap={gap} word={wd} match={showM ? m : []} pop={Math.min(1, ap)} />
            {bo > 0 && <g transform={`translate(540,${y + chh / 2}) scale(${bo})`}><circle r={38} fill={fit[i] > 0 ? ORG : CT} stroke={INK} strokeWidth={4} /><text y={16} textAnchor="middle" fontSize={46} fontWeight={800} fill={INK} style={FF}>{fit[i]}</text></g>}
            {chance[i] > 0 && bg > 0 && <g><rect x={640} y={y + 22} width={Math.max(4, bw * bg)} height={52} rx={14} fill={ORG} /><Txt x={640 + bw * bg + 12} y={y + 62} size={34} text={chance[i] + "%"} anchor="start" op={bg} /></g>}
            {chance[i] === 0 && bg > 0 && <Txt x={650} y={y + 62} size={34} text="0%" anchor="start" op={bg} />}
            {par > 0 && <Check x={x0 - 62} y={y + chh / 2} r={22} s={Math.min(1, par)} />}
          </g>;
        })}
      </g>);
      nodes.push(<Panel key="p2p" text="FITNESS = letters in the right place" a={sa(2, 6)} b={sb(2, 6)} t={t} />);
      nodes.push(<Panel key="p3p" text="SELECTION: better fitness, better chance" a={sa(3, 2)} b={sb(3, 3)} t={t} />);
    }
  }

  /* ===== P4 : crossover ===== */
  {
    const a = sa(4, 0) - 0.2, b = sb(4, 4);
    const o = vis(t, a, b, 0.4, 0.35); if (o > 0) {
      const cw = 100, chh = 120, gap = 12, x0 = 540 - (4 * cw + 3 * gap) / 2, y1 = 460, y2 = 640, yc = 880;
      const cx = (i: number) => x0 + i * (cw + gap);
      const f1 = wt(4, "first") - 0.1, f2 = wt(4, "last") - 0.1, lock = sa(4, 3) + 0.05;
      const fly = (t0: number) => eio(prog(t, t0, t0 + 0.8));
      const used1 = t > f1, used2 = t > f2;
      nodes.push(<g key="p4" opacity={o}>
        <Txt x={x0} y={y1 - 16} size={26} text="PARENT 1" ls={5} anchor="start" op={0.65} />
        <Txt x={x0} y={y2 - 16} size={26} text="PARENT 2" ls={5} anchor="start" op={0.65} />
        <Txt x={x0} y={yc - 16} size={26} text="CHILD" ls={5} anchor="start" fill={ORG} />
        <Row x={x0} y={y1} w={cw} h={chh} gap={gap} word="COWS" pop={eb(prog(t, sa(4, 0) + 0.1, sa(4, 0) + 0.5))} skip={[]} op={1} />
        <Row x={x0} y={y2} w={cw} h={chh} gap={gap} word="MODE" pop={eb(prog(t, sa(4, 0) + 0.3, sa(4, 0) + 0.7))} />
        {[0, 1, 2, 3].map((i) => <Cell key={"e" + i} x={cx(i)} y={yc} w={cw} h={chh} ch="" st={3} op={eo(prog(t, sa(4, 1), sa(4, 1) + 0.3))} />)}
        {/* dim unused letters */}
        {used1 && [2, 3].map((i) => <rect key={"d1" + i} x={cx(i)} y={y1} width={cw} height={chh} rx={12} fill={BG} opacity={0.7 * eo(prog(t, f1 + 0.4, f1 + 0.8))} />)}
        {used2 && [0, 1].map((i) => <rect key={"d2" + i} x={cx(i)} y={y2} width={cw} height={chh} rx={12} fill={BG} opacity={0.7 * eo(prog(t, f2 + 0.4, f2 + 0.8))} />)}
        {/* cut line */}
        {t > sa(4, 1) && <line x1={540} y1={y1 - 40} x2={540} y2={y2 + chh + 40} stroke={ORG} strokeWidth={6} strokeDasharray="16 12" opacity={eo(prog(t, sa(4, 1) + 0.1, sa(4, 1) + 0.4)) * (1 - eo(prog(t, f2 + 0.6, f2 + 1.0)))} />}
        {/* flying halves */}
        {used1 && t < lock + 0.4 && [0, 1].map((i) => <Cell key={"f1" + i} x={cx(i)} y={lerp(y1, yc, fly(f1))} w={cw} h={chh} ch={"COWS"[i]} st={1} />)}
        {used2 && t < lock + 0.4 && [2, 3].map((i) => <Cell key={"f2" + i} x={cx(i)} y={lerp(y2, yc, fly(f2))} w={cw} h={chh} ch={"MODE"[i]} st={1} />)}
        {t >= lock + 0.4 && <Row x={x0} y={yc} w={cw} h={chh} gap={gap} word="CODE" st={1} />}
        {t >= lock && t < lock + 0.9 && <rect x={x0 - 14 - 30 * prog(t, lock, lock + 0.9)} y={yc - 14 - 30 * prog(t, lock, lock + 0.9)} width={4 * cw + 3 * gap + 28 + 60 * prog(t, lock, lock + 0.9)} height={chh + 28 + 60 * prog(t, lock, lock + 0.9)} rx={26} fill="none" stroke={ORG} strokeWidth={6} opacity={1 - prog(t, lock, lock + 0.9)} />}
      </g>);
      nodes.push(<Panel key="p4p" text="CROSSOVER: swap parts of two parents" a={sa(4, 4)} b={sb(4, 4)} t={t} />);
    }
  }

  /* ===== P5 : mutation ===== */
  {
    const a = sa(5, 0) - 0.2, b = sb(5, 4);
    const o = vis(t, a, b, 0.4, 0.35); if (o > 0) {
      const cw = 84, chh = 100, gap = 8, x0 = 540 - (4 * cw + 3 * gap) / 2, ys = [420, 545, 670, 795];
      const base = ["COWS", "COWS", "CAWS", "COWS"];
      const m1a = sa(5, 3) + 0.6, m1b = wt(5, "help") - 0.1, m2a = wt(5, "sometimes"), m2b = wt(5, "much") + 0.1;
      const mix = eo(prog(t, sa(5, 1) + 0.2, sa(5, 1) + 0.9)) * (1 - eo(prog(t, sa(5, 2), sa(5, 2) + 0.3)));
      nodes.push(<g key="p5" opacity={o}>
        <Txt x={540} y={370} size={30} text="ALMOST THE SAME" ls={8} op={0.7 * eo(prog(t, sa(5, 0) + 0.2, sa(5, 0) + 0.5))} />
        {base.map((wd, i) => {
          const ap = eb(prog(t, sa(5, 0) + 0.25 + i * 0.35, sa(5, 0) + 0.6 + i * 0.35));
          let word = wd, mst = -1, fl = 0;
          if (i === 1 && t > m1a) { fl = 1; if (t >= m1b) { word = "COXS"; mst = 2 } else { word = "CO" + ABC[Math.floor(rnd(Math.floor(t * 14) + 3) * 26)] + "S"; mst = 2 } }
          if (i === 3 && t > m2a) { fl = 1; if (t >= m2b) { word = "CODS"; mst = 2 } else { word = "CO" + ABC[Math.floor(rnd(Math.floor(t * 14) + 9) * 26)] + "S"; mst = 2 } }
          const bad = i === 1 && t >= m1b, good = i === 3 && t >= m2b;
          return <g key={i} opacity={Math.min(1, ap)}>
            {word.split("").map((c, k) => <Cell key={k} x={x0 + k * (cw + gap)} y={ys[i]} w={cw} h={chh} ch={c} st={fl && k === mst ? 1 : 0} s={Math.min(1, ap)} />)}
            {bad && <Check x={x0 + 4 * cw + 3 * gap + 60} y={ys[i] + chh / 2} bad r={24} s={eb(prog(t, m1b, m1b + 0.3))} />}
            {good && <g><Check x={x0 + 4 * cw + 3 * gap + 60} y={ys[i] + chh / 2} r={24} s={eb(prog(t, m2b, m2b + 0.3))} /><Txt x={x0 + 4 * cw + 3 * gap + 100} y={ys[i] + chh / 2 + 12} size={34} text="better" fill={ORG} anchor="start" op={eo(prog(t, m2b + 0.1, m2b + 0.4))} /></g>}
            {bad && <Txt x={x0 + 4 * cw + 3 * gap + 100} y={ys[i] + chh / 2 + 12} size={34} text="no help" anchor="start" op={eo(prog(t, m1b + 0.1, m1b + 0.4)) * 0.7} />}
          </g>;
        })}
        {mix > 0 && <g opacity={mix}>
          <Row x={x0} y={955} w={cw} h={chh} gap={gap} word="COWS" st={0} />
          <Txt x={540} y={1100} size={34} text="nothing new" fill={ORG} />
        </g>}
      </g>);
      nodes.push(<Panel key="p5p" text="MUTATION: change one random letter" a={sa(5, 2)} b={sb(5, 4)} t={t} />);
    }
  }

  /* ===== P6 : the whole process ===== */
  {
    const a = sa(6, 0) - 0.2, b = sb(6, 3);
    const o = vis(t, a, b, 0.4, 0.35); if (o > 0) {
      const NODE = [[540, 345, "SCORE"], [845, 650, "SELECT"], [540, 955, "CROSSOVER"], [235, 650, "MUTATE"]] as [number, number, string][];
      const lit = [sa(6, 1) + 0.1, wt(6, "select") - 0.05, sa(6, 2) + 0.05, wt(6, "mutations") - 0.1];
      const arcs = [[0, 1], [1, 2], [2, 3], [3, 0]];
      const lt = sa(6, 3), gen = 1 + Math.floor(40 * eo(prog(t, lt, lt + 4.5)));
      const orb = t > lt ? ((t - lt) * 0.55) % 4 : -1;
      const seg = Math.floor(orb), pp = eio(orb - seg);
      const A = orb >= 0 ? NODE[seg % 4] : null, B2 = orb >= 0 ? NODE[(seg + 1) % 4] : null;
      nodes.push(<g key="p6" opacity={o}>
        {arcs.map(([i, j], k) => {
          const p = eo(prog(t, lit[Math.max(i, j === 0 ? 3 : i)] + 0.2, lit[Math.max(i, j === 0 ? 3 : i)] + 0.6)); const q = k === 3 ? eo(prog(t, lt, lt + 0.5)) : (k < 3 ? eo(prog(t, lit[j] - 0.1, lit[j] + 0.3)) : 0);
          const pr = k === 3 ? q : q;
          const A1 = NODE[i], B1 = NODE[j];
          return <line key={k} x1={A1[0]} y1={A1[1]} x2={lerp(A1[0], B1[0], pr)} y2={lerp(A1[1], B1[1], pr)} stroke={ORG} strokeWidth={7} strokeLinecap="round" opacity={pr > 0 ? 0.9 : 0} />;
        })}
        {NODE.map(([x, y, label], i) => {
          const on = eb(prog(t, lit[i], lit[i] + 0.3)), ap = eb(prog(t, sa(6, 0) + 0.1 + i * 0.12, sa(6, 0) + 0.45 + i * 0.12));
          return <g key={i} opacity={Math.min(1, ap)}><rect x={x - 125} y={y - 44} width={250} height={88} rx={44} fill={t >= lit[i] ? ORG : INK} /><Txt x={x} y={y + 14} size={38} text={label} ls={3} fill={t >= lit[i] ? INK : CT} /></g>;
        })}
        {orb >= 0 && A && B2 && <circle cx={lerp(A[0], B2[0], pp)} cy={lerp(A[1], B2[1], pp)} r={16} fill={INK} stroke={BG} strokeWidth={4} />}
        <Txt x={540} y={640} size={26} text={t > lt ? "GENERATION" : "THE LOOP"} ls={6} op={0.75} />
        {t > lt && <Txt x={540} y={742} size={96} text={String(gen).padStart(2, "0")} fill={ORG} />}
        {t > wt(6, "until") - 0.2 && <Pill x={540} y={1060} w={800} h={92} text="STOP: PERFECT SCORE OR LIMIT" fill={INK} size={36} s={eb(prog(t, wt(6, "until") - 0.2, wt(6, "until") + 0.15))} />}
      </g>);
    }
  }

  /* ===== P7 : real use ===== */
  {
    const a = sa(7, 0) - 0.2, b = sb(7, 2);
    const o = vis(t, a, b, 0.4, 0.35); if (o > 0) {
      const g1 = vis(t, sa(7, 0) - 0.1, sa(7, 1) + 0.2, 0.3, 0.3);
      if (g1 > 0) nodes.push(<g key="p7a" opacity={g1}>
        <Txt x={540} y={480} size={34} text="JUST A WORD GAME" ls={8} op={0.7} />
        <Row x={540 - (4 * 100 + 36) / 2} y={520} w={100} h={120} gap={12} word="CODE" st={1} />
      </g>);
      const g2 = vis(t, sa(7, 1) - 0.05, sa(7, 2) + 0.1, 0.3, 0.35);
      if (g2 > 0) {
        const cnt = Math.floor(1000000 * eo(prog(t, sa(7, 1), sa(7, 1) + 2.2)));
        nodes.push(<g key="p7b" opacity={g2}>
          <Txt x={540} y={400} size={118} text={cnt.toLocaleString("en-US") + (cnt >= 1000000 ? "+" : "")} fill={ORG} />
          <Txt x={540} y={455} size={30} text="POSSIBLE ANSWERS" ls={8} op={0.75} />
          {Array.from({ length: 20 }).map((_, i) => <MiniAntenna key={i} x={150 + (i % 5) * 195} y={640 + Math.floor(i / 5) * 160} seed={i + 1 + Math.floor(t * 2.5)} op={eo(prog(t, sa(7, 1) + 0.2 + i * 0.05, sa(7, 1) + 0.5 + i * 0.05))} />)}
        </g>);
      }
      const g3 = eo(prog(t, sa(7, 2) + 0.1, sa(7, 2) + 0.5)) * (1 - eo(prog(t, sb(7, 2) - 0.3, sb(7, 2))));
      if (g3 > 0) {
        const pts: [number, number][] = [[540, 985], [540, 925], [615, 880], [565, 810], [470, 775], [545, 705], [625, 665], [565, 595], [485, 560], [545, 490], [610, 450]];
        const d = "M" + pts.map((p) => p.join(",")).join(" L");
        const dr = eo(prog(t, wt(7, "nasa") - 0.1, wt(7, "nasa") + 3.2));
        nodes.push(<g key="p7c" opacity={g3}>
          <Pill x={540} y={330} w={700} h={92} text="NASA ST5 ANTENNA" fill={INK} size={44} />
          <Txt x={540} y={410} size={30} text="Space Technology 5" w={600} op={0.7} />
          <ellipse cx={540} cy={1000} rx={210} ry={34} fill={INK} /><ellipse cx={540} cy={992} rx={210} ry={34} fill="#3A372F" />
          <path d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - dr} />
          <path d={d} pathLength={1} fill="none" stroke={ORG} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - dr} />
          <Txt x={540} y={1090} size={34} text="a shape found by evolution" w={600} op={0.8 * eo(prog(t, wt(7, "shape"), wt(7, "shape") + 0.4))} />
        </g>);
      }
    }
  }

  /* ===== P8 + P9 : recap and follow ===== */
  {
    const a = sa(8, 0) - 0.2, b = END + 1.0;
    const o = vis(t, a, b, 0.4, 0.6); if (o > 0) {
      const items = ["Guess and score", "Keep the better ones and mix", "Change a few", "Repeat"];
      const lit = [sa(8, 1) + 0.1, sa(8, 2) + 0.1, sa(8, 3) + 0.1, wt(8, "repeat") - 0.1];
      const listO = 1 - eo(prog(t, sa(8, 4) - 0.1, sa(8, 4) + 0.3));
      nodes.push(<g key="p8" opacity={o}>
        {listO > 0 && <g opacity={listO}>{items.map((it, i) => {
          const y = 380 + i * 150, ap = eb(prog(t, sa(8, 0) + 0.2 + i * 0.15, sa(8, 0) + 0.55 + i * 0.15)), on = t >= lit[i];
          return <g key={i} opacity={Math.min(1, ap)} transform={`translate(0,${(1 - Math.min(1, ap)) * 24})`}>
            <rect x={140} y={y} width={800} height={112} rx={56} fill={on ? ORG : INK} />
            <circle cx={200} cy={y + 56} r={36} fill={on ? INK : ORG} /><Txt x={200} y={y + 70} size={40} text={String(i + 1)} fill={on ? ORG : INK} />
            <Txt x={270} y={y + 72} size={42} text={it} fill={on ? INK : CT} anchor="start" />
          </g>;
        })}</g>}
        {t > sa(8, 4) - 0.1 && <g opacity={eo(prog(t, sa(8, 4) - 0.1, sa(8, 4) + 0.4))}>
          <Helix3D cx={540} y0={520} N={28} sp={22} R={125} k={1.0} t={t} t0={sa(8, 4) - 0.1} />
          <Txt x={540} y={330} size={104} text="GENETIC" />
          <Txt x={540} y={440} size={96} text="ALGORITHM" fill={ORG} />
        </g>}
        {t > sa(9, 0) && <Pill x={540} y={1240} w={620} h={124} text="FOLLOW" fill={ORG} color={INK} size={60} ls={6} s={eb(prog(t, sa(9, 0), sa(9, 0) + 0.4))} />}
      </g>);
    }
  }

  /* ===== captions ===== */
  const caps = plan.capItems as { a: number; b: number; text: string }[];
  const cap = caps.find((c) => t >= c.a && t < c.b);
  const capO = cap ? eo(prog(t, cap.a, cap.a + 0.12)) : 0;
  const capFs = cap ? Math.min(52, 990 / (cap.text.length * 0.54)) : 50;

  /* ===== opening hook ===== */

  return (
    <AbsoluteFill style={{ background: BG }}>
      {!silent && <Audio src={staticFile("dt_ga/voice.mp3")} volume={1} />}
            {!silent && <Audio src={staticFile("dt_ga/sfx_main.wav")} volume={0.18} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs><HelixDefs /></defs>
        {t >= HE && termTxt !== "" && <g opacity={eo(prog(t, HE + 0.1, HE + 0.4))}>
          {prevTxt !== "" && tm < 1 && <Pill x={540} y={150} w={pillW(prevTxt)} h={84} text={prevTxt} size={36} ls={4} op={1 - tm} />}
          <Pill x={540} y={150} w={lerp(prevTxt ? pillW(prevTxt) : pillW(termTxt), pillW(termTxt), tm)} h={84} text={termTxt} size={36} ls={4} op={prevTxt === "" || tm >= 1 ? 1 : tm} />
        </g>}
        {nodes}
        {cap && <text x={540} y={1372} textAnchor="middle" fontSize={capFs} fontWeight={700} fill={INK} opacity={capO} style={FF}>{cap.text}</text>}
      </svg>
    </AbsoluteFill>
  );
};
