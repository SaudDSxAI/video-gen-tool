import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { MONO } from "../fonts";
import { AMBER, BG, CYAN, CYAN2, DIM, GREEN, MAGENTA, RED, SUN, TEXT, clamp, eio, eo, lerp, prog, pop, pulse, rnd, wordAt as w } from "./common";
import { Bg, Chip, CropTop, FULL, FullPhoto, Tag, Title, WeedTop, useT } from "./Parts";
import { RobotTop, Bar } from "./Scenes2";

/* ============================================================ S7: one core, different fields */
export const s7Times = () => ({
  not: w(7, "not"), every: w(7, "every"), needs: w(7, "needs"),
  rows: w(7, "regular"), between: w(7, "between"), targets: w(7, "targets"), close: w(7, "close"),
  look: w(7, "look"), special: w(7, "special"), training: w(7, "training"), exact: w(7, "exact"), nozzle: w(7, "nozzle"), ground: w(7, "ground"),
  sports: w(7, "sports"), even: w(7, "even"), ai: w(7, "ai", 2), grass: w(7, "grass", 1), weeds: w(7, "weeds", 2), simpler: w(7, "simpler"),
  wide: w(7, "wide"), soft: w(7, "soft"), damage: w(7, "damage"),
  orchards: w(7, "orchards"), narrower: w(7, "narrower"), trees: w(7, "trees"), leaves: w(7, "leaves"), less: w(7, "less"), bigger: w(7, "bigger"), charge: w(7, "charge"),
  tall: w(7, "tall"), raised: w(7, "raised"), drives: w(7, "drives"), touching: w(7, "touching"),
  core: w(7, "core"), only: w(7, "only"), body: w(7, "body", 1), sensors: w(7, "sensors"), aitrain: w(7, "training", 1), layout: w(7, "layout"), match: w(7, "match"),
});
const win = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) => clamp((t - a) / fi) * (1 - clamp((t - (b - fo)) / fo));

/** a callout inside a photo (native 1536 x 1024 coordinates) */
export const Tip: React.FC<{ x: number; y: number; text: string; color?: string; s?: number; size?: number; align?: "l" | "c" | "r" }> = ({ x, y, text, color = AMBER, s = 1, size = 24, align = "l" }) => {
  if (s <= 0.01) return null;
  const wd = text.length * size * 0.62 + 34, h = size + 22;
  const ox = align === "c" ? -wd / 2 : align === "r" ? -wd : 0;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={ox} y={-h / 2} width={wd} height={h} rx={8} fill="rgba(15,20,24,0.86)" stroke={color} strokeWidth={2.5} />
      <text x={ox + wd / 2} y={size * 0.36} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={size} letterSpacing={1.5} fill={color}>{text}</text>
    </g>
  );
};

/* ---------- progress strip: which field are we on ---------- */
const FIELDS = ["ROW CROPS", "LOOK-ALIKE CROPS", "SPORTS GROUND", "ORCHARD", "TALL CROPS"];
const Strip: React.FC<{ t: number; idx: number; o: number }> = ({ t, idx, o }) => (
  <svg width={1920} height={1080} style={{ ...FULL, opacity: o, pointerEvents: "none" }}>
    <g transform="translate(960,70)">
      {FIELDS.map((f, i) => {
        const wd = 268, x = (i - 2) * (wd + 10);
        const on = i === idx;
        return (
          <g key={f} transform={`translate(${x},0)`}>
            <rect x={-wd / 2} y={-22} width={wd} height={44} rx={22} fill={on ? "rgba(255,176,32,0.18)" : "rgba(15,20,24,0.7)"} stroke={on ? AMBER : "#2a3a44"} strokeWidth={on ? 3 : 2} />
            <text y={7} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} letterSpacing={2} fill={on ? AMBER : "#5b6e79"}>{f}</text>
          </g>
        );
      })}
    </g>
  </svg>
);

/* ---------- mini field tiles for the opening ---------- */
const Tile: React.FC<{ kind: number; w: number; h: number }> = ({ kind, w: ww, h }) => (
  <g>
    <clipPath id={`tc${kind}`}><rect width={ww} height={h} rx={14} /></clipPath>
    <g clipPath={`url(#tc${kind})`}>
      {kind === 0 && <g><rect width={ww} height={h} fill="#2b1f18" />{[0, 1, 2, 3].map((r) => <g key={r}><rect y={36 + r * 62} width={ww} height={22} fill="#3a291f" />{Array.from({ length: 5 }).map((_, j) => <CropTop key={j} x={30 + j * 62} y={47 + r * 62} s={0.55} rot={rnd(j + r) * 60} />)}</g>)}<WeedTop x={78} y={92} s={0.7} /><WeedTop x={208} y={216} s={0.7} /></g>}
      {kind === 1 && <g><rect width={ww} height={h} fill="#2b1f18" />{[[70, 80], [200, 140], [110, 200], [250, 70]].map(([x, y], j) => <g key={j}><CropTop x={x} y={y} s={0.9} rot={j * 40} /></g>)}{[[160, 90], [260, 190], [50, 140]].map(([x, y], j) => <WeedTop key={j} x={x} y={y} s={0.85} rot={j * 70} color={GREEN} />)}</g>}
      {kind === 2 && <g><rect width={ww} height={h} fill="#2a6a35" />{[0, 1, 2, 3, 4, 5].map((r) => <rect key={r} y={r * 44} width={ww} height={22} fill="#2f7a3c" />)}<path d="M0 150 H320" stroke="#fff" strokeWidth={3} opacity={0.7} /><WeedTop x={90} y={80} s={0.7} /><WeedTop x={230} y={200} s={0.7} /></g>}
      {kind === 3 && <g><rect width={ww} height={h} fill="#2c4a2a" />{[0, 1].map((c) => [0, 1, 2].map((r) => <g key={`${c}${r}`}><circle cx={60 + c * 200} cy={55 + r * 80} r={32} fill="#2f6a34" stroke="#79e09f" strokeWidth={2} /><circle cx={60 + c * 200} cy={55 + r * 80} r={10} fill="#8c5a2b" /></g>))}<path d="M160 0 V260" stroke="#4a362a" strokeWidth={26} opacity={0.6} /></g>}
      {kind === 4 && <g><rect width={ww} height={h} fill="#2b1f18" />{Array.from({ length: 12 }).map((_, j) => <g key={j} transform={`translate(${30 + (j % 4) * 80},${50 + Math.floor(j / 4) * 80}) rotate(${rnd(j) * 40})`}>{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 0 Q 10 -20 0 -44 Q -10 -20 0 0" fill="#3fa862" stroke="#79e09f" strokeWidth={1.4} transform={`rotate(${a})`} />)}</g>)}</g>}
    </g>
    <rect width={ww} height={h} rx={14} fill="none" stroke="#2a3a44" strokeWidth={3} />
  </g>
);

/* ---------- mini robot silhouettes with the shared core ---------- */
const Mini: React.FC<{ kind: number; t: number; fl: { body: number; sens: number; ai: number; noz: number }; ring: number }> = ({ kind, t, fl, ring }) => {
  const cfg = [
    { bw: 230, bh: 64, wr: 34, roof: 0, bar: 118, legs: 0 },
    { bw: 230, bh: 64, wr: 34, roof: 0, bar: 138, legs: 0 },
    { bw: 290, bh: 56, wr: 42, roof: 0, bar: 124, legs: 0 },
    { bw: 170, bh: 64, wr: 30, roof: 0, bar: 120, legs: 0 },
    { bw: 230, bh: 56, wr: 34, roof: 0, bar: 96, legs: 52 },
  ][kind];
  const gy = 220, wy = gy - cfg.wr - 2, by = wy - cfg.wr - cfg.bh - 4 - cfg.legs + 30 - 8;
  const bodyCol = fl.body > 0 ? CYAN : AMBER;
  const wheels = kind === 4 ? [-cfg.bw / 2 + 20, cfg.bw / 2 - 20] : [-cfg.bw / 2 + 28, cfg.bw / 2 - 28];
  return (
    <g>
      <path d="M-170 220 H170" stroke="#2c3d47" strokeWidth={3} strokeDasharray="10 8" />
      {/* legs for the tall one */}
      {cfg.legs > 0 && wheels.map((wx, i) => <path key={i} d={`M ${wx} ${by + cfg.bh} V ${wy}`} stroke={bodyCol} strokeWidth={9} strokeLinecap="round" />)}
      {wheels.map((wx, i) => (
        <g key={i} transform={`translate(${wx},${wy})`}>
          <circle r={cfg.wr} fill="#14191d" stroke={bodyCol} strokeWidth={5} /><circle r={cfg.wr * 0.38} fill="#10161a" stroke={bodyCol} strokeWidth={3} />
        </g>
      ))}
      {/* body */}
      <rect x={-cfg.bw / 2} y={by} width={cfg.bw} height={cfg.bh} rx={14} fill="rgba(255,176,32,0.08)" stroke={bodyCol} strokeWidth={5} />
      <path d={`M ${-cfg.bw / 2 + 10} ${by - 14} H ${cfg.bw / 2 - 10} L ${cfg.bw / 2 - 2} ${by} H ${-cfg.bw / 2 + 2} Z`} fill="#0e2a46" stroke={SUN} strokeWidth={3} />
      {/* the shared core: battery + chip (identical in all five) */}
      <g transform={`translate(0,${by + cfg.bh / 2})`}>
        {ring > 0 && <rect x={-62} y={-26} width={124} height={52} rx={12} fill="none" stroke={SUN} strokeWidth={4} opacity={ring * (0.5 + 0.5 * Math.sin(t * 6))} />}
        <rect x={-50} y={-16} width={64} height={32} rx={5} fill="rgba(255,216,77,0.15)" stroke={SUN} strokeWidth={3.5} />
        {[0, 1, 2].map((i) => <rect key={i} x={-44 + i * 20} y={-10} width={15} height={20} rx={2} fill={SUN} opacity={0.8} />)}
        <rect x={24} y={-14} width={28} height={28} rx={5} fill={fl.ai > 0 ? "rgba(79,216,255,0.4)" : "rgba(79,216,255,0.1)"} stroke={fl.ai > 0 ? CYAN2 : CYAN} strokeWidth={3.5} />
      </g>
      {/* sensors */}
      <g opacity={1}>
        <ellipse cx={0} cy={by - 20} rx={16} ry={6} fill="#10161a" stroke={fl.sens > 0 ? CYAN2 : AMBER} strokeWidth={4} />
        {fl.sens > 0 && <circle cx={0} cy={by - 20} r={22 + 8 * Math.sin(t * 8)} fill="none" stroke={CYAN2} strokeWidth={2.5} opacity={0.8} />}
        <circle cx={cfg.bw / 2 - 12} cy={by + 22} r={7} fill="#10161a" stroke={fl.sens > 0 ? CYAN2 : CYAN} strokeWidth={3} />
      </g>
      {/* nozzle bar */}
      <g>
        <rect x={-cfg.bw / 2 + 36} y={by + cfg.bh + 4 + (cfg.bar - 118) * 0.3} width={cfg.bw - 72} height={8} rx={3} fill="#10161a" stroke={fl.noz > 0 ? CYAN2 : AMBER} strokeWidth={3} />
        {Array.from({ length: kind === 2 ? 5 : kind === 3 ? 3 : 4 }).map((_, i, a) => {
          const nx = lerp(-cfg.bw / 2 + 52, cfg.bw / 2 - 52, a.length === 1 ? 0.5 : i / (a.length - 1));
          return <path key={i} d={`M ${nx} ${by + cfg.bh + 12 + (cfg.bar - 118) * 0.3} v ${kind === 1 ? 26 : 16}`} stroke={fl.noz > 0 ? CYAN2 : AMBER} strokeWidth={5} strokeLinecap="round" />;
        })}
      </g>
    </g>
  );
};

/* ============================================================ the scene */
export const S7: React.FC = () => {
  const t = useT();
  const k = s7Times();

  const V0 = win(t, 0, k.rows - 1.2, 0.01, 0.6);
  const V1 = win(t, k.rows - 1.4, k.look - 0.3, 0.7, 0.5);
  const V2a = win(t, k.look - 0.3, k.special - 0.3, 0.5, 0.4);
  const V2b = win(t, k.special - 0.3, k.nozzle - 0.3, 0.5, 0.4);
  const V2c = win(t, k.nozzle - 0.3, k.sports - 0.5, 0.5, 0.6);
  const V3a = win(t, k.sports - 0.5, k.simpler + 0.3, 0.6, 0.4);
  const V3b = win(t, k.simpler + 0.3, k.orchards - 0.5, 0.5, 0.6);
  const V4a = win(t, k.orchards - 0.5, k.leaves - 0.3, 0.6, 0.4);
  const V4b = win(t, k.leaves - 0.3, k.tall - 0.4, 0.5, 0.5);
  const V5 = win(t, k.tall - 0.5, k.core - 0.4, 0.6, 0.5);
  const V6 = win(t, k.core - 0.5, 1e9, 0.6, 0.01);
  const strip = Math.max(V1, V2a, V2b, V2c) * 0 + (t > k.rows - 1.4 && t < k.core - 0.4 ? clamp((t - (k.rows - 1.4)) / 0.6) * (1 - clamp((t - (k.core - 0.9)) / 0.5)) : 0);
  const idx = t < k.look - 0.3 ? 0 : t < k.sports - 0.5 ? 1 : t < k.orchards - 0.5 ? 2 : t < k.tall - 0.5 ? 3 : 4;

  return (
    <AbsoluteFill>
      <Bg t={t} />

      {/* ---------------- V0: not every field is the same ---------------- */}
      {V0 > 0.01 && (
        <AbsoluteFill style={{ opacity: V0 }}>
          <Title x={960} y={170} text="Not every field is the same" align="center" size={70} o={prog(t, k.every - 0.9, k.every - 0.2)} />
          <svg width={1920} height={1080} style={FULL}>
            {FIELDS.map((f, i) => {
              const a = k.every + i * 0.25;
              const o = prog(t, a, a + 0.5, eo);
              const x = 100 + i * 355, y = 360;
              return (
                <g key={f} transform={`translate(${x},${y + (1 - o) * 40})`} opacity={o}>
                  <Tile kind={i} w={320} h={260} />
                  <text x={160} y={310} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={21} letterSpacing={2} fill={TEXT}>{f}</text>
                </g>
              );
            })}
          </svg>
          <Chip x={960} y={840} text="ONE ROBOT FOR EVERY FIELD?" color={RED} size={34} align="center" s={pop(t, k.needs + 0.6)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V1: row crops ---------------- */}
      {V1 > 0.01 && (
        <AbsoluteFill style={{ opacity: V1 }}>
          {(() => {
            const sc = Math.max(0, t - (k.between - 1.5)) * 120;
            const rowsY = [260, 375, 490, 605, 720];
            const crops: [number, number][] = [];
            rowsY.forEach((y, r) => { for (let j = 0; j < 22; j++) crops.push([j * 150 + (r % 2) * 40, y]); });
            const wrap = (x: number) => (((x - sc) % 3300) + 3300) % 3300 - 200;
            const weeds = crops.filter((_, i) => i % 5 === 2 || i % 7 === 3).map(([x, y], i) => ({ x: x + 36 + rnd(i) * 10, y: y + (rnd(i + 7) > 0.5 ? 30 : -30), i }));
            const frontX = 780;
            return (
              <svg width={1920} height={1080} style={FULL}>
                <rect x={100} y={170} width={1720} height={700} rx={18} fill="#2b1f18" />
                {rowsY.map((y) => <rect key={y} x={100} y={y - 22} width={1720} height={44} fill="#3a291f" />)}
                <g clipPath="url(#fieldclip)">
                  <clipPath id="fieldclip"><rect x={100} y={170} width={1720} height={700} rx={18} /></clipPath>
                  {crops.map(([x, y], i) => { const xx = wrap(x) + 100; return xx > 80 && xx < 1840 ? <CropTop key={i} x={xx} y={y} s={0.8} rot={rnd(i) * 60} /> : null; })}
                  {weeds.map((wd) => {
                    const xx = wrap(wd.x - 0) + 100;
                    if (xx < 80 || xx > 1840) return null;
                    const hit = xx < frontX + 60 && xx > frontX - 60;
                    const done = xx < frontX - 60;
                    return (
                      <g key={wd.i}>
                        <WeedTop x={xx} y={wd.y} s={0.9} rot={rnd(wd.i) * 360} o={done ? 0.25 : 1} />
                        {!done && xx < frontX + 520 && xx > frontX && <circle cx={xx} cy={wd.y} r={26} fill="none" stroke={MAGENTA} strokeWidth={3} opacity={prog(t, k.targets - 0.1, k.targets + 0.5)} />}
                        {hit && <circle cx={xx} cy={wd.y} r={26 + (frontX + 60 - xx) * 0.3} fill={CYAN} opacity={0.35} />}
                      </g>
                    );
                  })}
                </g>
                {/* the robot straddles the middle row */}
                <RobotTop x={560} y={490} s={1.5} rot={0} />
                <rect x={780} y={310} width={14} height={360} rx={5} fill="#10161a" stroke={AMBER} strokeWidth={4} />
                {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={795} cy={330 + i * 40} r={8} fill="#10161a" stroke={CYAN} strokeWidth={3} />)}
                {/* guide lines between the rows */}
                {[432, 547].map((y) => <path key={y} d={`M 120 ${y} H 760`} stroke={CYAN} strokeWidth={3} strokeDasharray="12 12" opacity={0.6 * prog(t, k.between, k.between + 0.6)} />)}
              </svg>
            );
          })()}
          <Chip x={140} y={915} text="BETWEEN THE ROWS" color={CYAN} size={28} s={pop(t, k.between)} />
          <Chip x={560} y={915} text="WEEDS CLOSE TO THE PLANTS" color={MAGENTA} size={28} s={pop(t, k.close - 0.3)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V2a: they look the same ---------------- */}
      {V2a > 0.01 && (
        <AbsoluteFill style={{ opacity: V2a }}>
          <FullPhoto file="top_lookalike.png" t={t} from={k.look - 0.3} to={k.special} z0={1.0} z1={1.1}>
            {[[520, 500, "CROP?"], [1050, 545, "WEED?"]].map(([cx, cy, lab], i) => {
              const s = pop(t, k.look + 0.1 + i * 0.35);
              return (
                <g key={i} transform={`translate(${cx},${cy}) scale(${s})`}>
                  <circle r={215} fill="none" stroke={TEXT} strokeWidth={5} strokeDasharray="22 14" opacity={0.85} />
                  <text y={8} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={64} fill={TEXT} opacity={0.9}>?</text>
                </g>
              );
            })}
          </FullPhoto>
          <Chip x={960} y={900} text="YOUNG CROPS CAN LOOK JUST LIKE WEEDS" color={AMBER} size={34} align="center" s={pop(t, k.look)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V2b: special training + exact aiming ---------------- */}
      {V2b > 0.01 && (
        <AbsoluteFill style={{ opacity: V2b }}>
          <svg width={1920} height={1080} style={FULL}>
            <defs>
              {[0, 1].map((p) => <clipPath key={p} id={`tp${p}`}><rect width={200} height={200} rx={12} /></clipPath>)}
            </defs>
            {/* training pictures */}
            {Array.from({ length: 12 }).map((_, i) => {
              const col = i % 4, row = Math.floor(i / 4), isWeed = i % 2 === 1;
              const a = k.training - 0.6 + i * 0.12;
              const o = prog(t, a, a + 0.35);
              const px = 110 + col * 230, py = 230 + row * 230;
              const img = (
                <g clipPath={`url(#tp${isWeed ? 1 : 0})`}>
                  <image href={staticFile("weedbot/top_lookalike.png")} x={isWeed ? -330 - (i % 3) * 20 : -60 - (i % 3) * 20} y={-130 + (i % 4) * 14} width={680} height={453} preserveAspectRatio="none" transform={`rotate(${(i - 5) * 9} 100 100) scale(${1 + (i % 3) * 0.12})`} style={{ filter: i % 3 === 1 ? "brightness(1.25)" : i % 3 === 2 ? "brightness(0.8) saturate(1.2)" : "none" }} />
                </g>
              );
              return (
                <g key={i} transform={`translate(${px},${py + (1 - o) * 20})`} opacity={o}>
                  <rect width={200} height={200} rx={12} fill="#10161a" />
                  {img}
                  <rect width={200} height={200} rx={12} fill="none" stroke={isWeed ? MAGENTA : GREEN} strokeWidth={5} />
                  <rect x={0} y={162} width={200} height={38} fill={isWeed ? MAGENTA : GREEN} opacity={0.9} />
                  <text x={100} y={190} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={3} fill={BG}>{isWeed ? "WEED" : "CROP"}</text>
                </g>
              );
            })}
            {/* aiming view */}
            {(() => {
              const ap = prog(t, k.exact - 0.3, k.exact + 0.6);
              const lock = prog(t, k.exact + 0.2, k.exact + 1.6);
              return (
                <g transform="translate(1440,470)" opacity={ap}>
                  <circle r={300} fill="#2b1f18" stroke="#3b2c22" strokeWidth={6} />
                  <CropTop x={-150} y={70} s={3.3} rot={20} />
                  <WeedTop x={150} y={-30} s={4.2} rot={40} />
                  <circle cx={150} cy={-30} r={lerp(200, 70, lock)} fill="none" stroke={CYAN} strokeWidth={5} />
                  <path d={`M ${150 - 130} -30 H ${150 - 40} M ${150 + 40} -30 H ${150 + 130} M 150 ${-30 - 130} V ${-30 - 40} M 150 ${-30 + 40} V ${-30 + 130}`} stroke={CYAN} strokeWidth={5} opacity={0.6 + 0.4 * lock} />
                  <circle cx={150} cy={-30} r={9} fill={CYAN2} opacity={lock} />
                  <circle r={300} fill="none" stroke={CYAN} strokeWidth={4} opacity={0.5} />
                </g>
              );
            })()}
          </svg>
          <Chip x={560} y={150} text="THE AI NEEDS SPECIAL TRAINING" color={GREEN} size={30} align="center" s={pop(t, k.special)} />
          <Chip x={1440} y={150} text="MORE EXACT AIMING" color={CYAN} size={30} align="center" s={pop(t, k.exact)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V2c: nozzle close to the ground ---------------- */}
      {V2c > 0.01 && (
        <AbsoluteFill style={{ opacity: V2c }}>
          <FullPhoto file="robot_precision.png" t={t} from={k.nozzle - 0.3} to={k.sports - 0.5} z0={1.0} z1={1.08} x0={0} x1={-30}>
            <circle cx={950} cy={715} r={64 * pop(t, k.ground - 0.2)} fill="none" stroke={MAGENTA} strokeWidth={5} />
            <path d="M 940 600 V 700" stroke={CYAN2} strokeWidth={5} markerEnd="" opacity={pop(t, k.nozzle)} />
            <path d="M 925 612 L 940 592 L 955 612 M 925 690 L 940 710 L 955 690" fill="none" stroke={CYAN2} strokeWidth={4} opacity={pop(t, k.nozzle)} />
            <Tip x={880} y={455} text="NOZZLES CLOSE TO THE GROUND" color={CYAN} s={pop(t, k.nozzle)} size={26} />
            <path d="M 940 478 L 940 585" stroke={CYAN} strokeWidth={3} opacity={pop(t, k.nozzle)} />
            <Tip x={1000} y={830} text="TINY SPRAY, EXACT AIM" color={MAGENTA} s={pop(t, k.ground)} size={26} />
          </FullPhoto>
        </AbsoluteFill>
      )}

      {/* ---------------- V3a: sports ground ---------------- */}
      {V3a > 0.01 && (
        <AbsoluteFill style={{ opacity: V3a }}>
          {t < k.grass - 0.5 ? (
            <FullPhoto file="sports_ground.png" t={t} from={k.sports - 0.5} to={k.grass - 0.5} z0={1.0} z1={1.06} y0={0} y1={0}>
              <Tip x={768} y={300} text="CRICKET OR FOOTBALL GROUND" color={AMBER} s={pop(t, k.sports)} size={30} align="c" />
              <Tip x={768} y={470} text="EVEN GRASS" color={GREEN} s={pop(t, k.even)} size={28} align="c" />
            </FullPhoto>
          ) : (
            <FullPhoto file="sports_ground.png" t={t} from={k.grass - 0.5} to={k.simpler + 0.3} z0={1.06} z1={1.18} y0={0} y1={-220}>
              {[[450, 830], [1155, 860], [858, 915], [1195, 950], [1355, 740]].map(([cx, cy], i) => (
                <g key={i} opacity={pop(t, k.weeds + i * 0.12 - 0.2)}>
                  <circle cx={cx} cy={cy} r={48} fill="none" stroke={MAGENTA} strokeWidth={4} />
                </g>
              ))}
              <Tip x={768} y={600} text="THE AI JOB: GRASS OR WEED?" color={MAGENTA} s={pop(t, k.grass - 0.3)} size={30} align="c" />
            </FullPhoto>
          )}
          <Chip x={960} y={925} text="SO THE ROBOT CAN BE SIMPLER" color={CYAN} size={30} align="center" s={pop(t, k.simpler - 0.2)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V3b: wide, light, soft tyres ---------------- */}
      {V3b > 0.01 && (
        <AbsoluteFill style={{ opacity: V3b }}>
          <FullPhoto file="robot_sports.png" t={t} from={k.simpler + 0.3} to={k.orchards - 0.5} z0={1.0} z1={1.07}>
            <path d="M 60 805 H 1250" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.wide)} />
            <path d="M 80 787 L 55 805 L 80 823 M 1230 787 L 1255 805 L 1230 823" fill="none" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.wide)} />
            <Tip x={650} y={755} text="WIDE AND LIGHT" color={AMBER} s={pop(t, k.wide)} size={30} align="c" />
            <circle cx={338} cy={715} r={150 * pop(t, k.soft)} fill="none" stroke={CYAN} strokeWidth={5} />
            <Tip x={330} y={520} text="SOFT TIRES" color={CYAN} s={pop(t, k.soft)} size={30} align="c" />
            <Tip x={650} y={860} text="NO DAMAGE TO THE SURFACE" color={GREEN} s={pop(t, k.damage)} size={28} align="c" />
          </FullPhoto>
        </AbsoluteFill>
      )}

      {/* ---------------- V4a: orchard, narrower body ---------------- */}
      {V4a > 0.01 && (
        <AbsoluteFill style={{ opacity: V4a }}>
          <FullPhoto file="robot_orchard.png" t={t} from={k.orchards - 0.5} to={k.leaves} z0={1.0} z1={1.08} x0={0} x1={-30}>
            <path d="M 205 835 H 1170" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.narrower)} />
            <path d="M 225 817 L 200 835 L 225 853 M 1150 817 L 1175 835 L 1150 853" fill="none" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.narrower)} />
            <Tip x={690} y={785} text="NARROW BODY" color={AMBER} s={pop(t, k.narrower)} size={30} align="c" />
            <path d="M 95 140 V 960 M 1400 140 V 960" stroke={GREEN} strokeWidth={3} strokeDasharray="14 12" opacity={pop(t, k.trees)} />
            <Tip x={750} y={200} text="FITS BETWEEN THE TREES OR VINES" color={GREEN} s={pop(t, k.trees - 0.3)} size={28} align="c" />
          </FullPhoto>
        </AbsoluteFill>
      )}

      {/* ---------------- V4b: less sun under the leaves -> bigger battery ---------------- */}
      {V4b > 0.01 && (
        <AbsoluteFill style={{ opacity: V4b }}>
          <FullPhoto file="robot_orchard.png" t={t} from={k.leaves - 0.3} to={k.tall - 0.4} z0={1.08} z1={1.14} x0={-30} x1={-60} dim={0.15 + 0.2 * prog(t, k.less - 0.3, k.less + 0.8)} />
          <svg width={1920} height={1080} style={FULL}>
            {/* sun meter */}
            <g transform="translate(1480,230)" opacity={prog(t, k.leaves, k.leaves + 0.5)}>
              <rect x={-30} y={-120} width={380} height={290} rx={16} fill="rgba(15,20,24,0.88)" stroke="#2a3a44" strokeWidth={3} />
              <circle cx={50} cy={-40} r={26} fill={SUN} /><g>{Array.from({ length: 8 }).map((_, i) => <path key={i} d="M 36 0 H 48" stroke={SUN} strokeWidth={5} strokeLinecap="round" transform={`translate(50,-40) rotate(${i * 45})`} />)}</g>
              <Bar x={120} y={-30} w={210} v={lerp(0.9, 0.25, prog(t, k.less - 0.2, k.less + 0.8))} label="SUNLIGHT" color={SUN} />
              <Bar x={0} y={90} w={330} v={lerp(0.5, 0.5, 0)} label="BATTERY" color={AMBER} o={0} />
              <text x={160} y={150} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={20} letterSpacing={2} fill={DIM}>UNDER THE LEAVES</text>
            </g>
            {/* battery small -> big */}
            {(() => {
              const b = prog(t, k.bigger - 0.1, k.bigger + 0.8);
              const bw = lerp(150, 330, b);
              return (
                <g transform="translate(160,700)" opacity={prog(t, k.bigger - 0.5, k.bigger + 0.1)}>
                  <rect x={-20} y={-90} width={560} height={240} rx={16} fill="rgba(15,20,24,0.88)" stroke="#2a3a44" strokeWidth={3} />
                  <rect x={0} y={-40} width={bw} height={100} rx={12} fill="rgba(255,216,77,0.1)" stroke={SUN} strokeWidth={6} />
                  <path d={`M ${bw} -10 H ${bw + 16} V 30 H ${bw}`} fill="none" stroke={SUN} strokeWidth={5} />
                  {Array.from({ length: Math.round(lerp(3, 7, b)) }).map((_, i) => <rect key={i} x={10 + i * 46} y={-30} width={36} height={80} rx={4} fill={SUN} opacity={0.8} />)}
                  <text x={0} y={-62} fontFamily={MONO} fontWeight={700} fontSize={22} letterSpacing={3} fill={DIM}>BATTERY</text>
                  <text x={bw + 40} y={20} fontFamily={MONO} fontWeight={700} fontSize={40} fill={SUN} opacity={b}>BIGGER</text>
                </g>
              );
            })()}
            {/* charge time */}
            {(() => {
              const c = prog(t, k.charge - 0.2, k.charge + 0.6);
              const fill = prog(t, k.charge, k.charge + 3.2, (x) => x);
              return (
                <g transform="translate(900,730)" opacity={c}>
                  <rect x={-20} y={-90} width={430} height={240} rx={16} fill="rgba(15,20,24,0.88)" stroke="#2a3a44" strokeWidth={3} />
                  <circle cx={80} cy={20} r={52} fill="none" stroke={CYAN} strokeWidth={6} />
                  <path d={`M 80 20 V -18 M 80 20 L ${80 + 30 * Math.cos(fill * 6 - 1.4)} ${20 + 30 * Math.sin(fill * 6 - 1.4)}`} stroke={CYAN} strokeWidth={6} strokeLinecap="round" />
                  <text x={160} y={-8} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={2} fill={CYAN}>MORE TIME</text>
                  <text x={160} y={26} fontFamily={MONO} fontWeight={700} fontSize={24} letterSpacing={2} fill={CYAN}>TO CHARGE</text>
                  <rect x={160} y={50} width={220} height={22} rx={11} fill="#0b1115" stroke="#2a3a44" strokeWidth={2} /><rect x={163} y={53} width={Math.max(8, 214 * fill)} height={16} rx={8} fill={SUN} />
                </g>
              );
            })()}
          </svg>
          <Chip x={960} y={150} text="UNDER THE LEAVES: LESS SUNSHINE" color={SUN} size={32} align="center" s={pop(t, k.leaves)} />
        </AbsoluteFill>
      )}

      {/* ---------------- V5: tall crops, raised design ---------------- */}
      {V5 > 0.01 && (
        <AbsoluteFill style={{ opacity: V5 }}>
          <FullPhoto file="robot_tall.png" t={t} from={k.tall - 0.5} to={k.core - 0.4} z0={1.0} z1={1.08} x0={0} x1={-30}>
            <path d="M 1000 300 V 590" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.raised)} strokeDasharray="12 10" />
            <path d="M 980 322 L 1000 298 L 1020 322 M 980 568 L 1000 592 L 1020 568" fill="none" stroke={AMBER} strokeWidth={4} opacity={pop(t, k.raised)} />
            <Tip x={970} y={450} text="RAISED BODY" color={AMBER} s={pop(t, k.raised)} size={30} align="r" />
            <Tip x={760} y={760} text="DRIVES OVER THE PLANTS" color={GREEN} s={pop(t, k.drives)} size={30} align="c" />
            <Tip x={760} y={820} text="WITHOUT TOUCHING THEM" color={CYAN} s={pop(t, k.touching - 0.2)} size={30} align="c" />
          </FullPhoto>
        </AbsoluteFill>
      )}

      {/* ---------------- V6: the same core, only four things change ---------------- */}
      {V6 > 0.01 && (
        <AbsoluteFill style={{ opacity: V6 }}>
          <Title x={960} y={120} text="The core idea stays the same" align="center" size={62} o={prog(t, k.core - 0.3, k.core + 0.4)} />
          <svg width={1920} height={1080} style={FULL}>
            {[0, 1, 2, 3, 4].map((i) => {
              const a = k.core + 0.2 + i * 0.2;
              const o = prog(t, a, a + 0.5, eo);
              const fl = {
                body: pulse(t, k.body - 0.1, k.body + 1.0) > 0.05 ? 1 : 0,
                sens: pulse(t, k.sensors - 0.1, k.sensors + 0.9) > 0.05 ? 1 : 0,
                ai: pulse(t, k.aitrain - 0.1, k.aitrain + 0.9) > 0.05 ? 1 : 0,
                noz: pulse(t, k.layout - 0.1, k.layout + 1.2) > 0.05 ? 1 : 0,
              };
              return (
                <g key={i} transform={`translate(${960 + (i - 2) * 372},${290 + (1 - o) * 30}) scale(0.96)`} opacity={o}>
                  <rect x={-180} y={-40} width={360} height={310} rx={20} fill="rgba(15,20,24,0.7)" stroke="#2a3a44" strokeWidth={3} />
                  <Mini kind={i} t={t} fl={fl} ring={prog(t, k.core, k.core + 0.6) * (1 - prog(t, k.only - 0.1, k.only + 0.3))} />
                  <text x={0} y={310} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={19} letterSpacing={2} fill={DIM}>{FIELDS[i]}</text>
                </g>
              );
            })}
          </svg>
          <Chip x={960} y={760} text="THE SAME CORE: SOLAR, BATTERY, AI CHIP, SELF-DRIVING" color={SUN} size={26} align="center" s={pop(t, k.core + 0.5) * (1 - prog(t, k.only - 0.1, k.only + 0.3))} />
          <Chip x={960} y={700} text="ONLY THESE CHANGE" color={TEXT} size={28} align="center" s={pop(t, k.only)} />
          <Chip x={360} y={800} text="BODY" color={AMBER} size={32} align="center" s={pop(t, k.body)} />
          <Chip x={740} y={800} text="SENSORS" color={CYAN2} size={32} align="center" s={pop(t, k.sensors)} />
          <Chip x={1180} y={800} text="AI TRAINING" color={CYAN} size={32} align="center" s={pop(t, k.aitrain)} />
          <Chip x={1600} y={800} text="NOZZLE LAYOUT" color={CYAN2} size={32} align="center" s={pop(t, k.layout - 0.2)} />
        </AbsoluteFill>
      )}

      <Strip t={t} idx={idx} o={strip} />
      <Tag />
    </AbsoluteFill>
  );
};
