import React from "react";
import { staticFile } from "remotion";
import { C, CX, FONT, clamp, eio, eo, mix, prog, ws } from "./common";
import { Card, Chip, Cloud, Cross, Kind, Laptop, Pill, Title, Txt, appear, fadeIn, useWin } from "./Parts";

type P = { t: number };

/* ================================================================== S0 opening (0 - 22.3) */
export const S0: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 0, 22.5, 0.01, 0.4);
  const pos: { k: Kind; x: number; y: number; at: number }[] = [
    { k: "CPU", x: 340, y: 780, at: ws(23) }, { k: "GPU", x: 720, y: 780, at: ws(25) },
    { k: "NPU", x: 340, y: 1120, at: ws(27) }, { k: "TPU", x: 720, y: 1120, at: ws(30) },
  ];
  const tin = eo(prog(t, 0.3, 1.1));
  return (
    <g opacity={o}>
      <g opacity={tin} transform={`translate(0,${(1 - tin) * 24})`}>
        <Txt x={CX} y={335} size={98} color={C.ink}>CPU vs GPU</Txt>
        <Txt x={CX} y={445} size={98} color={C.ink}>vs NPU vs TPU</Txt>
      </g>
      <Txt x={CX} y={525} size={40} color={C.mute} weight={500} o={fadeIn(t, 1.8, 0.6)}>Four chips. Four different jobs.</Txt>
      <g opacity={appear(t, 0.9, 0.6) * (1 - eo(prog(t, 5.0, 5.8)))}>
        <Chip kind="CPU" x={CX} y={950} s={300} fill={1} t={t} glow={0} />
        <Txt x={CX} y={1170} size={44} color={C.mute} weight={600}>one chip for everything?</Txt>
      </g>
      {pos.map((p, i) => {
        const out = eo(prog(t, ws(16) + i * 0.1, ws(16) + i * 0.1 + 0.5));
        const f = eo(prog(t, p.at, p.at + 0.7));
        const pulseT = 17.3 + i * 0.75;
        const glow = Math.sin(clamp((t - pulseT) / 0.7) * Math.PI);
        const lab = appear(t, p.at, 0.4);
        const calc = prog(t, 14.6 + i * 0.25, 16.4 + i * 0.25);
        return (
          <g key={p.k}>
            <g opacity={out * (1 - f * 0.0)}>
              <Chip kind={p.k} x={p.x} y={p.y} s={230} o={0.35 + 0.65 * f} fill={f} glow={glow} t={t} />
            </g>
            <Txt x={p.x} y={p.y + 185} size={52} color={C.mint} o={lab} >{p.k}</Txt>
            {calc > 0 && calc < 1 && ["+", "×", "="].map((s, j) => (
              <Txt key={j} x={p.x - 70 + j * 70} y={p.y - 150 - calc * 70 - j * 10} size={44} color={C.warm} o={Math.sin(calc * Math.PI)}>{s}</Txt>
            ))}
          </g>
        );
      })}
    </g>
  );
};

/* ================================================================== S1 CPU (22.4 - 45.7) */
export const S1: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 22.1, 45.9, 0.4, 0.4);
  const fill = eo(prog(t, 22.9, 24.4));
  const hot = eo(prog(t, 38.4, 39.4)) * (1 - eo(prog(t, 42.0, 43.0)) * 0.5);
  const sideO = 1 - eo(prog(t, 37.9, 38.6));
  const app = (i: number) => appear(t, 33.15 + i * 0.35, 0.35);
  const chain = [ws(101), ws(103), ws(106)];
  return (
    <g opacity={o}>
      <Title y={235} big="CPU" bigColor={C.mint} size={110} />
      <Txt x={CX} y={305} size={42} color={C.mute} weight={500} o={fadeIn(t, ws(58), 0.5)}>Central Processing Unit</Txt>
      <Chip kind="CPU" x={CX} y={720} s={420} fill={fill} glow={hot} hot={hot} t={t} o={eo(prog(t, 22.6, 23.3))} />
      <Pill x={CX} y={1035} text="ALL-ROUNDER" size={38} o={appear(t, ws(66) - 0.1, 0.4)} />
      {/* side items */}
      <g opacity={sideO}>
        {[0, 1, 2].map((i) => (
          <g key={i} opacity={app(i)} transform={`translate(150,${640 + i * 120}) scale(${0.6 + 0.4 * app(i)})`}>
            <rect x={-48} y={-40} width={96} height={80} rx={14} fill={C.card} stroke={C.mint} strokeWidth={4} />
            <rect x={-48} y={-40} width={96} height={20} rx={10} fill={C.mint} opacity={0.55} />
            <line x1={-30} y1={0} x2={30} y2={0} stroke={C.line} strokeWidth={5} strokeLinecap="round" />
            <line x1={-30} y1={18} x2={10} y2={18} stroke={C.line} strokeWidth={5} strokeLinecap="round" />
          </g>
        ))}
        <Txt x={150} y={995} size={32} color={C.mute} weight={600} o={app(0)}>Apps</Txt>
        <g opacity={appear(t, ws(80) - 0.1, 0.4)} transform={`translate(905,730)`}>
          <path d="M0 -62 L62 0 L0 62 L-62 0 Z" fill={C.card} stroke={C.warm} strokeWidth={5} />
          <Txt x={0} y={14} size={44} color={C.warm}>?</Txt>
        </g>
        <Txt x={905} y={850} size={32} color={C.mute} weight={600} o={appear(t, ws(80) - 0.1, 0.4)}>Decisions</Txt>
        <g opacity={appear(t, ws(83) - 0.1, 0.4)}>
          {[0, 1, 2].map((i) => <rect key={i} x={845} y={930 + i * 36} width={120} height={28} rx={8} fill={C.card} stroke={C.mint} strokeWidth={3.5} opacity={1 - i * 0.2} />)}
        </g>
        <Txt x={905} y={1080} size={32} color={C.mute} weight={600} o={appear(t, ws(83) - 0.1, 0.4)}>OS</Txt>
      </g>
      {/* dependency chain */}
      <g opacity={fadeIn(t, ws(100) - 0.1, 0.4)}>
        {[0, 1, 2].map((i) => {
          const lit = eo(prog(t, chain[i] - 0.1, chain[i] + 0.3));
          const x = 230 + i * 300;
          return (
            <g key={i}>
              <rect x={x - 100} y={1140} width={200} height={110} rx={22} fill={C.card} stroke={lit > 0.5 ? C.warm : C.line} strokeWidth={5} />
              <rect x={x - 100} y={1140} width={200} height={110} rx={22} fill={C.warm} opacity={lit * 0.18} />
              <Txt x={x} y={1210} size={56} color={lit > 0.5 ? C.warm : C.mute}>{i + 1}</Txt>
              {i < 2 && <path d={`M${x + 110} 1195 L${x + 190} 1195 M${x + 172} 1177 L${x + 192} 1195 L${x + 172} 1213`} fill="none" stroke={C.mute} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
            </g>
          );
        })}
      </g>
    </g>
  );
};

/* ================================================================== S2 GPU (45.9 - 83.9) */
const Game: React.FC<{ t: number; o: number }> = ({ t, o }) => {
  const light = eo(prog(t, ws(121) - 0.1, ws(121) + 0.6));
  const shad = eo(prog(t, ws(122) - 0.1, ws(122) + 0.6));
  const tex = eo(prog(t, ws(123) - 0.1, ws(123) + 0.6));
  const col = eo(prog(t, ws(125) - 0.1, ws(125) + 0.6));
  const g = "#2b3b43";
  const x0 = 100, y0 = 470, w = 860, h = 484;
  return (
    <g opacity={o}>
      <clipPath id="gm"><rect x={x0} y={y0} width={w} height={h} rx={26} /></clipPath>
      <g clipPath="url(#gm)">
        <rect x={x0} y={y0} width={w} height={h} fill={col > 0.5 ? "#1b4252" : "#17262e"} />
        <polygon points={`${x0},${y0 + 320} ${x0 + 220},${y0 + 150} ${x0 + 420},${y0 + 320}`} fill={col > 0.5 ? "#2f7f78" : g} />
        <polygon points={`${x0 + 300},${y0 + 320} ${x0 + 560},${y0 + 110} ${x0 + 820},${y0 + 320}`} fill={col > 0.5 ? "#3aa59a" : "#33454d"} />
        <rect x={x0} y={y0 + 320} width={w} height={h - 320} fill={col > 0.5 ? "#154a44" : "#1d2d35"} />
        {tex > 0 && Array.from({ length: 9 }).map((_, i) => <line key={i} x1={x0} y1={y0 + 340 + i * 18} x2={x0 + w} y2={y0 + 340 + i * 18} stroke="#2a6f69" strokeWidth={3} opacity={tex * 0.8} />)}
        {light > 0 && <circle cx={x0 + 690} cy={y0 + 90} r={150 * light} fill={C.warm} opacity={0.16 * light} />}
        <circle cx={x0 + 690} cy={y0 + 90} r={44} fill={light > 0.3 ? C.warm : "#3a4a52"} />
        {shad > 0 && <ellipse cx={x0 + 420} cy={y0 + 420} rx={110 * shad} ry={18} fill="#000" opacity={0.45 * shad} />}
        <rect x={x0 + 370} y={y0 + 300} width={100} height={110} rx={18} fill={col > 0.5 ? C.mint : "#4b5d65"} />
        <circle cx={x0 + 405} cy={y0 + 340} r={8} fill={C.bg} /><circle cx={x0 + 440} cy={y0 + 340} r={8} fill={C.bg} />
      </g>
      <rect x={x0} y={y0} width={w} height={h} rx={26} fill="none" stroke={C.mint} strokeWidth={5} />
    </g>
  );
};

const gridCells = (cols: number, rows: number, x0: number, y0: number, w: number, h: number) => {
  const cw = w / cols, ch = h / rows;
  const out: { x: number; y: number; w: number; h: number; i: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * cw, y: y0 + r * ch, w: cw - 3, h: ch - 3, i: r * cols + c });
  return out;
};

const PX = gridCells(30, 17, 100, 560, 860, 487);
const GP = gridCells(34, 9, 125, 735, 810, 360);

export const S2: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 45.5, 84.2, 0.4, 0.4);
  const gameO = eo(prog(t, 45.9, 46.5)) * (1 - eo(prog(t, 54.3, 54.9)));
  const tags: [string, number, number][] = [["lighting", 190, ws(121)], ["shadows", 410, ws(122)], ["textures", 640, ws(123)], ["colors", 860, ws(125)]];
  const pixO = eo(prog(t, 54.6, 55.2)) * (1 - eo(prog(t, 63.8, 64.5)));
  const cnt = Math.round(2073600 * eio(prog(t, 54.7, 56.6)));
  const flash = t >= 55.8 && t < 59.3;
  const slow = t >= 59.8;
  const scanN = Math.floor(Math.max(0, t - 60.4) * 3.2);
  const cmpO = eo(prog(t, ws(155) - 0.2, ws(155) + 0.3)) * (1 - eo(prog(t, 83.6, 84.0)));
  const gpuAll = eo(prog(t, ws(169), ws(169) + 0.8));
  const sync = t > ws(172) && t < 77.4 ? 0.5 + 0.5 * Math.sin((t - ws(172)) * 9) : 0;
  const aiMix = eo(prog(t, 75.7, 77.0));
  const gpuTitle = eo(prog(t, 64.4, 65.0)) * (1 - eo(prog(t, ws(155) - 0.3, ws(155) + 0.1)));
  return (
    <g opacity={o}>
      {/* video game */}
      <Txt x={CX} y={375} size={62} color={C.ink} o={gameO * (1 - 0)}>Rendering a video game</Txt>
      <Game t={t} o={gameO} />
      {tags.map(([s, x, at]) => <Pill key={s} x={x} y={1045} text={s} size={30} o={appear(t, at - 0.1, 0.35) * gameO} />)}

      {/* pixels */}
      <g opacity={pixO}>
        <Txt x={CX} y={470} size={94} color={C.warm}>{cnt.toLocaleString("en-US")}</Txt>
        <Txt x={CX} y={1115} size={38} color={C.mute} weight={500}>pixels  ·  1920 × 1080</Txt>
        {PX.map((c) => {
          let fillC = C.mintd, op = 0.7;
          if (flash) { const k = Math.floor(t * 6 + c.i * 0.37) % 4; fillC = [C.mint, C.warm, C.mintd, "#3aa59a"][k]; op = 0.9; }
          if (slow) { const done = c.i < scanN; fillC = done ? C.warm : "#18303a"; op = done ? 1 : 0.8; }
          if (!flash && !slow && t > 54.9) { const p = prog(t, 54.7, 56.4); op = 0.25 + 0.7 * clamp(p * 1.5 - c.i / 600); }
          return <rect key={c.i} x={c.x} y={c.y} width={c.w} height={c.h} rx={4} fill={fillC} opacity={op} />;
        })}
        {flash && (
          <g transform={`translate(${CX},1205) rotate(${(t - 55.8) * 220})`}>
            <path d="M0 -42 A42 42 0 1 1 -36 22" fill="none" stroke={C.mint} strokeWidth={8} strokeLinecap="round" />
            <polygon points="-52,10 -22,30 -40,42" fill={C.mint} />
          </g>
        )}
        {flash && <Txt x={CX} y={1295} size={40} color={C.ink} weight={600} o={fadeIn(t, 56.2, 0.3)}>again and again</Txt>}
        {slow && <Txt x={CX} y={1185} size={46} color={C.ink} weight={600} o={fadeIn(t, ws(140), 0.4)}>One calculation at a time</Txt>}
        {slow && <g opacity={fadeIn(t, ws(147) - 0.1, 0.4)}>
          <rect x={100} y={1215} width={860} height={22} rx={11} fill={C.card} stroke={C.line} strokeWidth={3} />
          <rect x={100} y={1215} width={Math.max(18, 860 * Math.min(0.06, scanN / 510 * 0.9))} height={22} rx={11} fill={C.warm} />
          <Txt x={CX} y={1300} size={46} color={C.warm} o={fadeIn(t, ws(147) - 0.1, 0.4)}>Very slow</Txt>
        </g>}
      </g>

      {/* GPU title */}
      <Txt x={CX} y={300} size={130} color={C.warm} o={gpuTitle}>GPU</Txt>
      <g opacity={gpuTitle}><Chip kind="GPU" x={CX} y={760} s={420} fill={1} hot={1} t={t} /></g>

      {/* compare cards */}
      <g opacity={cmpO}>
        <Title y={225} big="CPU vs GPU" bigColor={C.ink} size={62} o={1} />
        <Card x={90} y={290} w={880} h={260} />
        <Txt x={130} y={365} size={52} color={C.mint} anchor="start">CPU</Txt>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={140 + i * 150} y={395} width={115} height={115} rx={22} fill={C.mint} opacity={appear(t, ws(157) + i * 0.06, 0.35) * (i === 0 ? 1 : 0.6)} />)}
        <Card x={90} y={590} w={880} h={560} stroke={C.warm} />
        <Txt x={130} y={665} size={52} color={C.warm} anchor="start" o={appear(t, ws(159) - 0.1, 0.35)}>GPU</Txt>
        <g opacity={appear(t, ws(161), 0.3)}>
          {GP.map((c) => {
            const reveal = prog(t, ws(161), ws(165)) * 1.3 - (c.i % 34) / 34 * 0.3;
            const base = 0.35 + 0.4 * ((c.i * 7) % 5) / 4;
            const op = clamp(reveal) * (gpuAll > 0 ? mix(base, 1, gpuAll) : base);
            const f = mix(0, 1, aiMix);
            const colr = f > 0.5 ? C.mint : C.warm;
            return <rect key={c.i} x={c.x + 0} y={c.y} width={c.w} height={c.h * 0.8} rx={4} fill={colr} opacity={clamp(op * (1 - sync * 0.35 * (gpuAll > 0.5 ? 1 : 0)) + sync * 0.3)} />;
          })}
        </g>
        <Pill x={850} y={650} text="AI" size={36} color={C.mint} fillBg o={appear(t, ws(175) - 0.1, 0.4)} />
        <Txt x={CX} y={1235} size={44} color={C.ink} weight={600} o={fadeIn(t, ws(171), 0.4) * (1 - fadeIn(t, 79.0, 0.3))}>thousands of calculations at once</Txt>
        <Pill x={190} y={1235} text="Training" size={32} o={appear(t, ws(191) - 0.1, 0.3)} />
        <Pill x={410} y={1235} text="Running" size={32} o={appear(t, ws(193) - 0.1, 0.3)} />
        <Pill x={740} y={1235} text="Large AI models" size={32} o={appear(t, ws(194) - 0.1, 0.3)} />
      </g>
    </g>
  );
};

/* ================================================================== S3 NPU (84.0 - 113.5) */
const Mat: React.FC<{ x: number; y: number; vals: number[][]; col: string; reveal?: (r: number, c: number) => number; o?: number }> = ({ x, y, vals, col, reveal, o = 1 }) => (
  <g opacity={o}>
    {vals.map((row, r) => row.map((v, c) => {
      const a = reveal ? reveal(r, c) : 1;
      return (
        <g key={r * 3 + c} opacity={a}>
          <rect x={x + c * 83} y={y + r * 83} width={78} height={78} rx={13} fill={C.card} stroke={col} strokeWidth={3.5} />
          <Txt x={x + c * 83 + 39} y={y + r * 83 + 52} size={38} color={col}>{v}</Txt>
        </g>
      );
    }))}
  </g>
);

export const S3: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 83.8, 113.8, 0.4, 0.4);
  const lapO = eo(prog(t, 84.1, 84.7)) * (1 - eo(prog(t, 96.6, 97.3)));
  const cloudO = appear(t, ws(211) - 0.1, 0.4) * (1 - 0.65 * eo(prog(t, 89.8, 90.3)));
  const crossO = eo(prog(t, ws(214) - 0.1, ws(214) + 0.3));
  const A = [[1, 2, 0], [0, 1, 3], [2, 0, 1]], Bm = [[1, 0, 2], [3, 1, 0], [0, 2, 1]], Cm = [[7, 2, 2], [3, 7, 3], [2, 2, 5]];
  const mO = eo(prog(t, 97.4, 98.0)) * (1 - eo(prog(t, 104.0, 104.6)));
  const cReveal = (r: number, c: number) => eo(prog(t, 100.0 + (r * 3 + c) * 0.14, 100.0 + (r * 3 + c) * 0.14 + 0.2));
  const pw = eo(prog(t, 102.4, 103.0)) * (1 - eo(prog(t, 104.0, 104.6)));
  const cardO = eo(prog(t, 104.6, 105.2));
  const tops = Math.round(40e12 * eio(prog(t, ws(264), ws(264) + 2.0)));
  const nameT = (i: number) => fadeIn(t, [ws(227), ws(228), ws(229)][i] - 0.1, 0.3);
  const titleO = eo(prog(t, ws(221) - 0.1, ws(221) + 0.5)) * (1 - cardO);
  return (
    <g opacity={o}>
      <g opacity={lapO}>
        <Laptop x={CX} y={730} s={1.25} glow={eo(prog(t, 87.0, 87.6))}
          screen={
            <g>
              <Txt x={0} y={25} size={110} color={C.mint} o={appear(t, ws(204) - 0.1, 0.4) * (1 - appear(t, ws(221) - 0.1, 0.3))}>AI</Txt>
              <Chip kind="NPU" x={0} y={-10} s={150} o={appear(t, ws(221) - 0.1, 0.4)} fill={1} t={t} hot={1} />
            </g>
          } />
        <g opacity={cloudO}>
          <Cloud x={250} y={380} s={0.9} color={C.mute} />
          <line x1={290} y1={450} x2={430} y2={540} stroke={C.mute} strokeWidth={6} strokeDasharray="14 12" />
          <Cross x={360} y={495} s={32} o={crossO} />
        </g>
        <Txt x={CX} y={1075} size={42} color={C.mute} weight={500} o={fadeIn(t, ws(209) - 0.2, 0.5)}>AI on your own laptop</Txt>
      </g>
      {/* NPU title */}
      <g opacity={titleO}>
        <Txt x={CX} y={225} size={116} color={C.mint}>NPU</Txt>
        <text x={CX} y={300} textAnchor="middle" fontFamily={FONT} fontWeight={500} fontSize={44} fill={C.mute}>
          <tspan fillOpacity={nameT(0)}><tspan fill={C.mint}>N</tspan>eural </tspan>
          <tspan fillOpacity={nameT(1)}><tspan fill={C.mint}>P</tspan>rocessing </tspan>
          <tspan fillOpacity={nameT(2)}><tspan fill={C.mint}>U</tspan>nit</tspan>
        </text>
      </g>
      {/* matrix */}
      <g opacity={mO}>
        <Mat x={96} y={600} vals={A} col={C.mint} />
        <Txt x={372} y={725} size={54} color={C.mute}>×</Txt>
        <Mat x={420} y={600} vals={Bm} col={C.mint} />
        <Txt x={696} y={725} size={54} color={C.mute}>=</Txt>
        <Mat x={725} y={600} vals={Cm} col={C.warm} reveal={cReveal} />
        <Txt x={CX} y={920} size={42} color={C.ink} weight={600} o={fadeIn(t, ws(240) - 0.4, 0.4)}>matrix multiplication</Txt>
      </g>
      <g opacity={pw}>
        <rect x={385} y={1010} width={290} height={100} rx={18} fill={C.card} stroke={C.mint} strokeWidth={6} />
        <rect x={675} y={1040} width={22} height={40} rx={6} fill={C.mint} />
        <rect x={399} y={1024} width={64 * eo(prog(t, 102.5, 103.3)) + 6} height={72} rx={10} fill={C.mint} />
        <Txt x={CX} y={1200} size={46} color={C.ink} weight={600}>Power efficient</Txt>
      </g>
      {/* copilot+ requirement */}
      <g opacity={cardO}>
        <Card x={90} y={400} w={880} h={760} stroke={C.mint} />
        <Txt x={CX} y={535} size={76} color={C.ink} o={fadeIn(t, ws(250) - 0.2, 0.5)}>Copilot+ PC</Txt>
        <Txt x={CX} y={615} size={40} color={C.mute} weight={500} o={fadeIn(t, ws(254), 0.5)}>asks for an NPU of at least</Txt>
        <Txt x={CX} y={860} size={230} color={C.warm} o={appear(t, ws(264) - 0.1, 0.5)}>40</Txt>
        <Txt x={CX} y={950} size={42} color={C.ink} weight={600} o={fadeIn(t, ws(265) - 0.1, 0.5)}>trillion operations per second</Txt>
        <Txt x={CX} y={1050} size={40} color={C.mint} weight={600} o={fadeIn(t, ws(264) + 0.4, 0.5)}>{tops.toLocaleString("en-US")}</Txt>
      </g>
    </g>
  );
};

/* ================================================================== S4 TPU (113.6 - 144.4) */
export const S4: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 113.4, 144.6, 0.4, 0.4);
  const upO = eo(prog(t, 113.9, 114.5)) * (1 - eo(prog(t, 117.7, 118.2)));
  const chipIn = eo(prog(t, 118.4, 119.1));
  const zoom = eio(prog(t, 128.0, 129.4));
  const unzoom = eio(prog(t, 138.0, 138.7));
  const sc = mix(1.16, 2, zoom);
  const showChip = chipIn * (1 - unzoom);
  const topO = chipIn * (1 - eo(prog(t, 127.6, 128.1)));
  const pillsO = 1 - eo(prog(t, 127.0, 127.6));
  const sysO = eo(prog(t, ws(309) - 0.2, ws(309) + 0.4)) * (1 - unzoom);
  const memO = eo(prog(t, ws(321) - 0.1, ws(321) + 0.5)) * (1 - unzoom);
  const splitO = eo(prog(t, 138.4, 139.0));
  const hot = eo(prog(t, ws(311) - 0.1, ws(311) + 0.3));
  return (
    <g opacity={o}>
      {/* level up */}
      <g opacity={upO}>
        <Txt x={CX} y={260} size={86} color={C.ink} o={fadeIn(t, ws(275) - 0.3, 0.5)}>Next level</Txt>
        <Laptop x={250} y={760} s={0.5} />
        <path d="M430 760 L600 760 M575 735 L605 760 L575 785" fill="none" stroke={C.mint} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(790,760)">
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={appear(t, 114.9 + i * 0.25, 0.4)}>
              <rect x={-110} y={-130 + i * 90} width={220} height={74} rx={14} fill={C.card} stroke={C.mint} strokeWidth={5} />
              <circle cx={-75} cy={-93 + i * 90} r={9} fill={C.warm} /><circle cx={-45} cy={-93 + i * 90} r={9} fill={C.mint} />
            </g>
          ))}
        </g>
      </g>
      {/* TPU hero */}
      <g opacity={topO}>
        <Txt x={CX} y={235} size={116} color={C.mint}>TPU</Txt>
        <Txt x={CX} y={305} size={44} color={C.mute} weight={500} o={fadeIn(t, ws(281) - 0.1, 0.5)}>Tensor Processing Unit</Txt>
      </g>
      <g opacity={pillsO * chipIn}>
        <Pill x={CX} y={1085} text="Built by Google" size={36} o={appear(t, ws(286) - 0.1, 0.4)} />
        <Pill x={CX} y={1190} text="Machine learning" size={36} color={C.warm} o={appear(t, ws(294) - 0.1, 0.4)} />
      </g>
      <g opacity={showChip}>
        <g transform={`translate(${CX},${mix(740, 650, zoom)}) scale(${sc})`}>
          <Chip kind="TPU" x={0} y={0} s={380} t={t} hot={hot} fill={1} glow={0} />
        </g>
      </g>
      <g opacity={sysO}>
        <Txt x={CX} y={190} size={74} color={C.mint} o={1}>Systolic array</Txt>
      </g>
      <g opacity={memO}>
        <rect x={345} y={1150} width={370} height={96} rx={20} fill={C.card} stroke={C.line} strokeWidth={4} strokeDasharray="10 8" />
        <Txt x={CX} y={1213} size={44} color={C.mute}>Memory</Txt>
        {[430, 530, 630].map((x) => <line key={x} x1={x} y1={1075} x2={x} y2={1145} stroke={C.mute} strokeWidth={5} strokeDasharray="10 9" />)}
        <Cross x={CX} y={1110} s={24} o={appear(t, ws(322) - 0.1, 0.3)} />
      </g>
      {/* laptop NPU vs Google cloud */}
      <g opacity={splitO}>
        <Laptop x={280} y={730} s={0.7} screen={<Chip kind="NPU" x={0} y={-10} s={130} fill={1} hot={1} t={t} />} />
        <Txt x={280} y={960} size={42} color={C.ink} weight={600} o={appear(t, ws(329) - 0.1, 0.4)}>Laptop NPU</Txt>
        <Cloud x={775} y={720} s={1.6} color={C.mint} />
        <Chip kind="TPU" x={780} y={750} s={130} fill={1} hot={1} t={t} />
        <Txt x={775} y={960} size={42} color={C.ink} weight={600} o={appear(t, ws(336) - 0.1, 0.4)}>Google Cloud</Txt>
      </g>
    </g>
  );
};

/* ================================================================== S5 recap (144.5 - 164.2) */
export const S5: React.FC<P> = ({ t }) => {
  const { o } = useWin(t, 144.2, 164.4, 0.4, 0.4);
  const rows: { k: Kind; at: number; lines: string[]; col: string }[] = [
    { k: "CPU", at: ws(344), lines: ["Does everything"], col: C.mint },
    { k: "GPU", at: ws(348), lines: ["Thousands of similar", "jobs at once"], col: C.warm },
    { k: "NPU", at: ws(357), lines: ["Runs AI on", "your device"], col: C.mint },
    { k: "TPU", at: ws(365), lines: ["Google's chip for large-scale", "machine learning"], col: C.mint },
  ];
  const all = Math.sin(clamp((t - ws(374)) / 3.0) * Math.PI);
  return (
    <g opacity={o}>
      <Txt x={CX} y={230} size={60} color={C.ink} o={fadeIn(t, 144.4, 0.5)}>Remember it like this</Txt>
      {rows.map((r, i) => {
        const a = appear(t, r.at - 0.1, 0.45);
        const y = 300 + i * 235;
        const hl = clamp(1 - Math.abs(t - (r.at + 1.4)) / 1.6);
        return (
          <g key={r.k} opacity={a} transform={`translate(${(1 - a) * 40},0)`}>
            <Card x={90} y={y} w={880} h={205} stroke={all > 0.2 ? C.warm : hl > 0.2 ? r.col : C.line} />
            <Chip kind={r.k} x={215} y={y + 102} s={126} fill={1} t={t} hot={1} />
            <Txt x={345} y={y + 90} size={62} color={r.col} anchor="start">{r.k}</Txt>
            {r.lines.map((l, j) => <Txt key={j} x={345} y={y + 128 + j * 44} size={36} color={C.ink} weight={500} anchor="start">{l}</Txt>)}
          </g>
        );
      })}
    </g>
  );
};

/* ================================================================== S6 question (164.3 - end) */
export const S6: React.FC<P & { end: number }> = ({ t, end }) => {
  const { o } = useWin(t, 164.0, end, 0.4, 0.01);
  const q = appear(t, ws(379) - 0.1, 0.5);
  const lines = ["If all four process information,", "why can't we just use", "one processor for everything?"];
  const a = ws(383), b = ws(397) + 0.7;
  const rev = clamp((t - a) / (b - a));
  const total = lines.join(" ").length;
  let shown = Math.floor(rev * total);
  const fin = eo(prog(t, 177.5, 178.2)); const fout = 1 - eo(prog(t, 176.9, 177.45));
  const rowK: Kind[] = ["CPU", "GPU", "NPU", "TPU"];
  return (
    <g opacity={o}>
      <g opacity={fout}>
        <Txt x={CX} y={460} size={250} color={C.mint} o={q} >?</Txt>
        <g opacity={eo(prog(t, a - 0.1, a + 0.4))}>
          <Card x={90} y={540} w={880} h={330} stroke={C.mint} />
          {lines.map((l, i) => {
            const before = lines.slice(0, i).join(" ").length + (i ? 1 : 0);
            const vis = clamp((shown - before) / l.length);
            const n = Math.floor(vis * l.length);
            return (
              <text key={i} x={CX} y={630 + i * 82} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={50} fill={C.ink}>
                {l.slice(0, n)}<tspan fillOpacity={0}>{l.slice(n)}</tspan>
              </text>
            );
          })}
        </g>
        {rowK.map((k, i) => <Chip key={k} kind={k} x={CX + (i - 1.5) * 205} y={1050} s={112} fill={1} hot={1} t={t} o={0.9} />)}
        <g opacity={appear(t, ws(407) - 0.1, 0.4)}>
          <Pill x={330} y={1225} text="Comment" size={38} />
        </g>
        <g opacity={appear(t, ws(409) - 0.1, 0.4)}>
          <Pill x={740} y={1225} text="Subscribe" size={38} color={C.mint} fillBg />
        </g>
      </g>
      <g opacity={fin} transform={`translate(0,${(1 - fin) * 16})`}>
        <image href={staticFile("dt_cgnt/logo.png")} x={CX - 230} y={450} width={460} height={412} />
        <Txt x={CX} y={1000} size={80} color={C.ink}>LearnDigit</Txt>
      </g>
    </g>
  );
};
