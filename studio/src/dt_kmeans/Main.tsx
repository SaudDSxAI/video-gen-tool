import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT, loadFonts } from "../dt_astar/fonts";
import plan from "../../public/dt_kmeans/plan_km.json";
import { KMeansIntro } from "./Intro";

const W = 1080, H = 1920, FPS = 30;
const PL = plan as unknown as { E: Record<string, number>; SS: number[][][]; TOTAL: number; caps: string[][] };
const E = PL.E;
export const KM_MAIN_TOTAL = Math.round(PL.TOTAL * FPS);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const FF: React.CSSProperties = { fontFamily: FONT };

const BLUE = "#5CC8FF", ORANGE = "#FFB84D", GREY = "#8A959C", GREEN = "#6EE7B7";
const COLS = [BLUE, ORANGE];
const PTS: number[][] = [[1, 7], [7, 3], [5, 2], [9, 2], [5, 5], [9, 8], [1, 1], [1, 4]];
const G1 = [0, 1, 1, 1, 1, 1, 1, 0], G2 = [0, 1, 1, 1, 1, 1, 0, 0];
const C0: number[][] = [[1, 7], [5, 2]], C1: number[][] = [[1, 5.5], [6, 3.5]], C2: number[][] = [[1, 4], [7, 4]];
const sx = (x: number) => 180 + 72 * x, sy = (y: number) => 1020 - 72 * y;

/* ------------------------------------------------------------------ state at time t */
const flip1 = (i: number) => {
  if (i === 6) return E.g_flip1;
  const c = C0[G1[i]];
  const d = Math.hypot(PTS[i][0] - c[0], PTS[i][1] - c[1]) / 10;
  return E.all1 + d * 0.8 + i * 0.03;
};
const groupAt = (i: number, t: number) => (t < flip1(i) ? -1 : i === 6 && t >= E.g_flip2 ? G2[i] : G1[i]);
const centreAt = (k: number, t: number): number[] => {
  const a = C0[k], b = C1[k], c = C2[k];
  const tg1 = k === 0 ? E.glideB : E.glideO, tg2 = k === 0 ? E.glide2B : E.glide2O;
  const p1 = eio(prog(t, tg1, tg1 + 1.0)), p2 = eio(prog(t, tg2, tg2 + 1.0));
  const x = t < tg2 ? mix(a[0], b[0], p1) : mix(b[0], c[0], p2), y = t < tg2 ? mix(a[1], b[1], p1) : mix(b[1], c[1], p2);
  return [x, y];
};

/* ------------------------------------------------------------------ ui */
const Card: React.FC<{ children: React.ReactNode; accent?: string; top?: number; o: number }> = ({ children, accent = GREEN, top = 140, o }) => (
  <div style={{ position: "absolute", left: 50, right: 50, top, textAlign: "center", opacity: o, transform: `translateY(${(1 - o) * 14}px)`, ...FF }}>
    <div style={{ display: "inline-block", maxWidth: 900, background: "#fff", border: "5px solid #000", borderRadius: 22, boxShadow: `7px 7px 0 ${accent}`, color: "#000", padding: "12px 28px" }}>{children}</div>
  </div>
);
const Panel: React.FC<{ children: React.ReactNode; color?: string; o: number }> = ({ children, color = "#9AA3A8", o }) => (
  <div style={{ position: "absolute", left: 40, right: 110, top: 1130, opacity: o, background: "#0D1113", border: `4px solid ${color}`, borderRadius: 20, padding: "16px 22px", textAlign: "center", color: "#fff", fontWeight: 700, fontSize: 36, lineHeight: 1.45, ...FF }}>{children}</div>
);
const B = (c: string, s: React.ReactNode) => <span style={{ color: c }}>{s}</span>;

const hullPath = (pts: number[][]) => {
  const P = pts.map((p) => [sx(p[0]), sy(p[1])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: number[][] = [], up: number[][] = [];
  P.forEach((p) => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
  [...P].reverse().forEach((p) => { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
  const h = [...lo.slice(0, -1), ...up.slice(0, -1)];
  return "M" + h.map((p) => p.join(",")).join("L") + "Z";
};

const CAP_ITEMS = (PL as unknown as { capItems: { a: number; b: number; text: string }[] }).capItems;

/* ------------------------------------------------------------------ stage */
const Stage: React.FC<{ t: number }> = ({ t }) => {
  const planeO = eo(prog(t, E.ex + 0.2, E.ex + 0.9));
  const ptsIn = (i: number) => eb(prog(t, E.pts + i * 0.12, E.pts + i * 0.12 + 0.45));
  const centIn = (k: number) => eb(prog(t, k === 0 ? E.cent_b : E.cent_o, (k === 0 ? E.cent_b : E.cent_o) + 0.5));
  const showCent = t >= E.cent_b;
  const cents = [centreAt(0, t), centreAt(1, t)];
  const done = t >= E.done;
  const pass = t >= E.rep3 ? 3 : t >= E.rep2 ? 2 : t >= E.m2 ? 1 : 0;

  // distance helper lines for the bottom-left point
  const gPos = [sx(1), sy(1)];
  const calc1 = t >= E.legs && t < E.g_flip1 + 1.6;
  const calc2 = t >= E.g2 && t < E.g_flip2 + 1.6;
  const calcC = calc1 ? C0 : calc2 ? C1 : null;
  const l1o = calc1 ? eo(prog(t, E.gblue, E.gblue + 0.5)) : calc2 ? eo(prog(t, E.g2 + 0.3, E.g2 + 0.9)) : 0;
  const l2o = calc1 ? eo(prog(t, E.gor, E.gor + 0.5)) : calc2 ? eo(prog(t, E.g2 + 0.9, E.g2 + 1.5)) : 0;
  const g1o = calc1 ? eo(prog(t, E.legs, E.legs + 0.6)) : calc2 ? l1o : 0;
  const g2o = calc1 ? eo(prog(t, E.legsO, E.legsO + 0.6)) : calc2 ? l2o : 0;
  const fmt = (v: number) => String(Math.round(v * 10) / 10);
  const winnerOrange = calc1 ? t >= E.g_flip1 : false;
  const winnerBlue = calc2 ? t >= E.g_flip2 : false;

  // hulls
  const hullO = eo(prog(t, E.split, E.split + 0.8));
  const left = PTS.filter((_, i) => G2[i] === 0), right = PTS.filter((_, i) => G2[i] === 1);

  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="kg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={12} /></filter>
        </defs>
        {/* plane */}
        <g opacity={planeO}>
          {Array.from({ length: 11 }).map((_, i) => <line key={"v" + i} x1={sx(i)} y1={sy(0)} x2={sx(i)} y2={sy(10)} stroke="#fff" strokeWidth={i === 0 ? 3 : 1} opacity={i === 0 ? 0.35 : 0.07} />)}
          {Array.from({ length: 11 }).map((_, i) => <line key={"h" + i} x1={sx(0)} y1={sy(i)} x2={sx(10)} y2={sy(i)} stroke="#fff" strokeWidth={i === 0 ? 3 : 1} opacity={i === 0 ? 0.35 : 0.07} />)}
          {[0, 2, 4, 6, 8, 10].map((i) => <text key={"x" + i} x={sx(i)} y={sy(0) + 40} textAnchor="middle" fontSize={26} fill="#6B747A" style={FF}>{i}</text>)}
          {[2, 4, 6, 8, 10].map((i) => <text key={"y" + i} x={sx(0) - 20} y={sy(i) + 9} textAnchor="end" fontSize={26} fill="#6B747A" style={FF}>{i}</text>)}
          <text x={sx(10)} y={sy(0) + 78} textAnchor="end" fontSize={28} fill="#6B747A" style={FF}>x</text>
          <text x={sx(0) - 52} y={sy(10)} textAnchor="end" fontSize={28} fill="#6B747A" style={FF}>y</text>
        </g>
        {/* final group regions */}
        {hullO > 0 && [[left, BLUE], [right, ORANGE]].map(([g, col], i) => (
          <path key={i} d={hullPath(g as number[][])} fill={col as string} fillOpacity={0.08 * hullO} stroke={col as string} strokeOpacity={0.22 * hullO} strokeWidth={36} strokeLinejoin="round" />
        ))}
        {/* distance legs + lines for the bottom-left point */}
        {calcC && (
          <g>
            {[0, 1].map((k) => {
              const c = calcC[k], cx = sx(c[0]), cy = sy(c[1]);
              const lo = k === 0 ? g1o : g2o, o = k === 0 ? l1o : l2o;
              const win = (k === 1 && winnerOrange) || (k === 0 && winnerBlue);
              const dx = c[0] - 1, dy = c[1] - 1;
              return (
                <g key={k}>
                  <g opacity={lo}>
                    {dx > 0 && <line x1={gPos[0]} y1={gPos[1]} x2={cx} y2={gPos[1]} stroke={COLS[k]} strokeWidth={6} strokeLinecap="round" />}
                    <line x1={cx} y1={gPos[1]} x2={cx} y2={cy} stroke={COLS[k]} strokeWidth={6} strokeLinecap="round" />
                    {dx > 0 && <text x={(gPos[0] + cx) / 2} y={gPos[1] + 46} textAnchor="middle" fontSize={32} fontWeight={700} fill={COLS[k]} stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>across {fmt(dx)}</text>}
                    <text x={cx + 18} y={(gPos[1] + cy) / 2 + 10} textAnchor="start" fontSize={32} fontWeight={700} fill={COLS[k]} stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>up {fmt(dy)}</text>
                  </g>
                  {dx > 0 && <g opacity={o}>
                    <line x1={gPos[0]} y1={gPos[1]} x2={cx} y2={cy} stroke={COLS[k]} strokeWidth={win ? 8 : 4} strokeDasharray={win ? "0" : "12 10"} strokeLinecap="round" />
                    <text x={(gPos[0] + cx) / 2 - 14} y={(gPos[1] + cy) / 2 - 26} textAnchor="end" fontSize={34} fontWeight={700} fill={COLS[k]} stroke="#000" strokeWidth={9} paintOrder="stroke" style={FF}>{calc1 ? "≈ 4.1" : "≈ 5.6"}</text>
                  </g>}
                  {dx === 0 && <g opacity={o}><line x1={gPos[0]} y1={gPos[1]} x2={cx} y2={cy} stroke={COLS[k]} strokeWidth={win ? 8 : 4} strokeLinecap="round" /></g>}
                </g>
              );
            })}
          </g>
        )}
        {/* assign lines (point -> its centre) */}
        {PTS.map((p, i) => {
          const g = groupAt(i, t); if (g < 0) return null;
          const f0 = i === 6 && t >= E.g_flip2 ? E.g_flip2 : flip1(i);
          const age = t - f0; if (age < 0 || age > 1.6) return null;
          const c = cents[g];
          return <line key={i} x1={sx(p[0])} y1={sy(p[1])} x2={sx(c[0])} y2={sy(c[1])} stroke={COLS[g]} strokeWidth={2} opacity={0.5 * (1 - age / 1.6)} />;
        })}
        {/* points */}
        {PTS.map((p, i) => {
          const g = groupAt(i, t), sc = ptsIn(i);
          const f0 = g >= 0 ? (i === 6 && t >= E.g_flip2 ? E.g_flip2 : flip1(i)) : 1e9;
          const flash = g >= 0 && t - f0 < 0.2;
          const col = g < 0 ? GREY : COLS[g];
          const hi = i === 6 && ((t >= E.legs && t < E.g_flip1 + 1.4) || (t >= E.g2 && t < E.g_flip2 + 1.4));
          return (
            <g key={i} transform={`translate(${sx(p[0])},${sy(p[1])}) scale(${Math.max(0.0001, sc)})`}>
              {g >= 0 && <circle r={26} fill={col} opacity={0.3} filter="url(#kg)" />}
              {hi && <circle r={34} fill="none" stroke="#fff" strokeWidth={4} opacity={0.5 + 0.5 * Math.sin(t * 9)} />}
              <circle r={flash ? 22 : 17} fill={flash ? "#fff" : col} stroke="#07090A" strokeWidth={4} />
            </g>
          );
        })}
        {/* centres */}
        {showCent && [0, 1].map((k) => {
          const [x, y] = cents[k], col = COLS[k], dp = centIn(k);
          const t0 = k === 0 ? E.cent_b : E.cent_o, ring = clamp((t - t0) / 0.7);
          const pulse = done && t - E.done < 1.5 ? 1 + 0.12 * Math.sin(Math.PI * prog(t, E.done, E.done + 1.5)) : 1;
          return (
            <g key={k} transform={`translate(${sx(x)},${sy(y)}) scale(${Math.max(0.0001, dp * pulse)})`}>
              <circle r={36} fill={col} opacity={0.22} filter="url(#kg)" />
              {ring < 1 && <circle r={18 + ring * 80} fill="none" stroke={col} strokeWidth={3} opacity={0.9 * (1 - ring)} />}
              <circle r={19} fill="#07090A" stroke={col} strokeWidth={4} />
              <path d="M-30,0H-12M12,0H30M0,-30V-12M0,12V30" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
              <circle r={4.5} fill="#fff" />
            </g>
          );
        })}
        {done && t < E.done + 1.8 && cents.map((c, k) => <circle key={k} cx={sx(c[0])} cy={sy(c[1])} r={30 + ((t - E.done) / 1.8) * 170} fill="none" stroke={COLS[k]} strokeWidth={4} opacity={0.8 * (1 - (t - E.done) / 1.8)} />)}
      </svg>

      {/* pass pill */}
      {pass > 0 && t < E.nobody - 0.3 && (
        <div style={{ position: "absolute", left: 770, top: 262, background: "#0D1113", border: "3px solid #3A4044", borderRadius: 999, padding: "4px 20px", color: "#fff", fontWeight: 700, fontSize: 30, opacity: eo(prog(t, E.m2, E.m2 + 0.4)), ...FF }}>pass {pass}</div>
      )}
      {t >= E.all1 && t < E.rep2 && !(t >= E.meanB) && null}

      {/* top cards */}
      {t >= E.hook && t < E.title && <Card accent={ORANGE} o={eo(prog(t, E.hook, E.hook + 0.4))}><div style={{ fontWeight: 700, fontSize: 56 }}>How do we find groups?</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>nobody tells the computer</div></Card>}
      {t >= E.title && t < E.clus && <Card accent={BLUE} o={eo(prog(t, E.title, E.title + 0.4))}><div style={{ fontWeight: 700, fontSize: 80 }}>K-means</div></Card>}
      {t >= E.clus && t < E.cust && <Card accent={GREEN} o={eo(prog(t, E.clus, E.clus + 0.4))}><div style={{ fontWeight: 700, fontSize: 64 }}>Clustering</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>similar points go into one group</div></Card>}
      {t >= E.cust && t < E.ex && <Card accent={ORANGE} o={eo(prog(t, E.cust, E.cust + 0.4))}><div style={{ fontWeight: 700, fontSize: 48 }}>Used for example to</div><div style={{ fontWeight: 700, fontSize: 40, color: "#333" }}>group customers who shop alike</div></Card>}
      {t >= E.ex && t < E.pts && <Card accent={ORANGE} o={eo(prog(t, E.ex + 0.1, E.ex + 0.6))}><div style={{ fontWeight: 700, fontSize: 58 }}>Let's start with an example</div></Card>}
      {t >= E.pts && t < E.kcard && <Card accent={GREEN} o={eo(prog(t, E.pts, E.pts + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>8 points on a map</div>{t >= E.xy && <div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>each has an x and a y</div>}</Card>}
      {t >= E.kcard && t < E.kchoice && <Card accent={GREEN} o={eo(prog(t, E.kcard, E.kcard + 0.4))}><div style={{ fontWeight: 700, fontSize: 60 }}>K = {t >= E.kcard + 1.5 ? "2" : "?"}</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>in this example</div></Card>}
      {t >= E.kchoice && t < E.three && <Card accent={GREEN} o={eo(prog(t, E.kchoice, E.kchoice + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>K is our choice</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>how many groups we want</div></Card>}
      {t >= E.three && t < E.m1 && <Card accent={BLUE} o={eo(prog(t, E.three, E.three + 0.4))}><div style={{ fontWeight: 700, fontSize: 60 }}>3 steps</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>then repeat</div></Card>}
      {t >= E.m1 && t < E.m2 && <Card accent={BLUE} o={eo(prog(t, E.m1, E.m1 + 0.4))}><div style={{ fontWeight: 700, fontSize: 48 }}>Step 1 · Drop {B("#0A7FB5", "two")} centers</div><div style={{ fontWeight: 500, fontSize: 30, color: "#333" }}>random points from the data</div></Card>}
      {t >= E.m2 && t < E.m3 && <Card accent={ORANGE} o={eo(prog(t, E.m2, E.m2 + 0.4))}><div style={{ fontWeight: 700, fontSize: 48 }}>Step 2 · Join the nearest center</div></Card>}
      {t >= E.m3 && t < E.rep2 && <Card accent={GREEN} o={eo(prog(t, E.m3, E.m3 + 0.4))}><div style={{ fontWeight: 700, fontSize: 44 }}>Step 3 · Move centers to the average</div></Card>}
      {t >= E.rep2 && t < E.rep3 && <Card accent={GREEN} o={eo(prog(t, E.rep2, E.rep2 + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>Repeat steps 2 and 3</div></Card>}
      {t >= E.rep3 && t < E.split && <Card accent={done ? GREEN : GREY} o={eo(prog(t, E.rep3, E.rep3 + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>{done ? "Nothing changed: DONE" : "Repeat once more"}</div></Card>}
      {t >= E.split && t < E.nobody && <Card accent={GREEN} o={eo(prog(t, E.split, E.split + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>{B("#0A7FB5", "3 on the left")} · {B("#B7791F", "5 on the right")}</div></Card>}
      {t >= E.nobody && t < E.diff && <Card accent={GREEN} o={eo(prog(t, E.nobody, E.nobody + 0.4))}><div style={{ fontWeight: 700, fontSize: 46 }}>Nobody told it the groups</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>it found them by itself</div></Card>}
      {t >= E.diff && t < E.recap && <Card accent={ORANGE} o={eo(prog(t, E.diff, E.diff + 0.4))}><div style={{ fontWeight: 700, fontSize: 44 }}>Different random start</div><div style={{ fontWeight: 500, fontSize: 32, color: "#333" }}>can give slightly different groups</div></Card>}
      {t >= E.recap && t < E.cta && <Card accent={BLUE} o={eo(prog(t, E.recap, E.recap + 0.4))}><div style={{ fontWeight: 700, fontSize: 40 }}>drop → join nearest → move → repeat</div></Card>}
      {t >= E.cta && <Card accent={GREEN} o={eo(prog(t, E.cta, E.cta + 0.4))}><div style={{ fontWeight: 700, fontSize: 50 }}>Follow for the next one</div></Card>}
      {t >= E.xy && t < E.kcard && <div style={{ position: "absolute", left: sx(1) + 26, top: sy(7) - 24, color: "#fff", fontWeight: 700, fontSize: 34, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", opacity: eo(prog(t, E.xy, E.xy + 0.4)), ...FF }}>x = 1, y = 7</div>}

      {/* bottom panels */}
      {t >= E.near && t < E.legs && <Panel o={eo(prog(t, E.near, E.near + 0.4))}>nearest = shortest straight line</Panel>}
      {t >= E.formula && t < E.gcalc && <Panel o={eo(prog(t, E.formula, E.formula + 0.4))}>distance = √( across² + up² )</Panel>}
      {t >= E.gcalc && t < E.all1 && <Panel o={eo(prog(t, E.gcalc, E.gcalc + 0.4))} color={t >= E.g_flip1 ? ORANGE : "#9AA3A8"}>{B(BLUE, "to blue:  √(0² + 6²) = 6")}<div style={{ opacity: eo(prog(t, E.gor, E.gor + 0.4)), minHeight: 52 }}>{B(ORANGE, "to orange:  √(4² + 1²) ≈ 4.1")}{t >= E.g_flip1 ? <>  ✓ closer</> : null}</div></Panel>}
      {t >= E.all1 && t < E.meanB && <Panel o={eo(prog(t, E.all1 + 0.8, E.all1 + 1.3))} color={GREEN}>{B(BLUE, "blue: 2 points")}   {B(ORANGE, "orange: 6 points")}</Panel>}
      {t >= E.meanB && t < E.meanO && <Panel o={eo(prog(t, E.meanB, E.meanB + 0.4))} color={BLUE}>{B(BLUE, "blue average")}<br />x: (1 + 1) ÷ 2 = 1     y: (7 + 4) ÷ 2 = 5.5</Panel>}
      {t >= E.meanO && t < E.rep2 && <Panel o={eo(prog(t, E.meanO, E.meanO + 0.4))} color={ORANGE}>{B(ORANGE, "orange average")}<br /><span style={{ fontSize: 32 }}>x: (7+5+9+5+9+1) ÷ 6 = 6<br />y: (3+2+2+5+8+1) ÷ 6 = 3.5</span></Panel>}
      {t >= E.g2 && t < E.mean2 && <Panel o={eo(prog(t, E.g2, E.g2 + 0.4))} color={t >= E.g_flip2 ? BLUE : "#9AA3A8"}>{B(BLUE, "to blue:  4.5")}<br />{B(ORANGE, "to orange:  √(5² + 2.5²) ≈ 5.6")}{t >= E.g_flip2 ? <>  ✓ blue is closer</> : null}</Panel>}
      {t >= E.mean2 && t < E.rep3 && <Panel o={eo(prog(t, E.mean2, E.mean2 + 0.4))} color={GREEN}><span style={{ fontSize: 32 }}>{B(BLUE, "blue:  x (1+1+1) ÷ 3 = 1,  y (7+1+4) ÷ 3 = 4")}<br />{B(ORANGE, "orange:  x (7+5+9+5+9) ÷ 5 = 7,  y (3+2+2+5+8) ÷ 5 = 4")}</span></Panel>}
      {t >= E.rep3 && t < E.split && <Panel o={eo(prog(t, E.rep3 + 0.3, E.rep3 + 0.8))} color={done ? GREEN : "#9AA3A8"}>{t >= E.nochange ? "no point changed group" : "measure every distance again"}{t >= E.done ? <><br />{B(GREEN, "centers stopped → done")}</> : null}</Panel>}
    </AbsoluteFill>
  );
};

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAP_ITEMS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  return <div style={{ position: "absolute", left: 40, right: 110, top: 1345, textAlign: "center", ...FF, fontWeight: 700, fontSize: 54, lineHeight: 1.15, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", opacity: eo(prog(t, c.a, c.a + 0.12)) }}>{c.text}</div>;
};

export const KMeansMain: React.FC = () => {
  loadFonts();
  const t = useCurrentFrame() / FPS;
  const total = PL.TOTAL;
  const fade = 1 - prog(t, total - 0.8, total);
  const bgO = t < 10 ? 0 : 0.32 * eo(prog(t, 10, 10.6)) * (1 - eo(prog(t, E.ex - 0.1, E.ex + 0.5)));
  const wipe = eio(prog(t, E.ex - 0.1, E.ex + 0.55));
  return (
    <AbsoluteFill style={{ background: "#06080B" }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {t < 10.05 && <Sequence from={0} durationInFrames={Math.round(10 * FPS)}><KMeansIntro /></Sequence>}
        {bgO > 0.001 && <AbsoluteFill style={{ opacity: bgO }}><KMeansIntro freeze={8.5} silent bg={false} /></AbsoluteFill>}
        {wipe > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, #12233B 0%, #0A1322 55%, #070B14 100%)", clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }} />}
        {t >= E.hook - 0.3 && <Stage t={t} />}
        {t >= E.hook - 0.2 && <Captions t={t} />}
      </AbsoluteFill>
      <Audio src={staticFile("dt_kmeans/km_voice.mp3")} volume={1} />
      <Audio src={staticFile("dt_kmeans/km_main_sfx.wav")} volume={1} />
    </AbsoluteFill>
  );
};
