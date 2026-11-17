import React from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import data from "../../public/dt_knn/knn_open.json";

/* Opening (sonar): lime and pink colonies on a radar. A white newcomer sends a sonar ripple; the ripple lights the dots
   it touches, nearest first, until 5 are caught. They vote, the newcomer takes the winning colour.
   Then a radar sweep classifies the whole map and the boundary lights up. All votes come from knn_open.json. */
const FPS = 30, W = 1080, H = 1920;
export const KNN_INTRO_TOTAL = 10 * FPS;
type Arr = { x: number; y: number; t: number; sp: number; nb: number[]; r: number; v: number[]; c: number };
const D = data as unknown as { train: number[][]; arr: Arr[]; flood: { cols: number; rows: number; step: number; x0: number; y0: number; lab: number[] } };
const COLS = ["#B8FF3C", "#FF3FA0"], RIP = "#BFFFF2";
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(2))(clamp(p));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FF: React.CSSProperties = { fontFamily: "DtPoppins, Poppins, sans-serif" };

const AT = [1.9, 3.4, 4.6], AS = [0.85, 0.95, 1.05];
D.arr.forEach((a, i) => { if (i < 3) { a.t = AT[i]; a.sp = AS[i]; } else { a.t = 5.9 + (i - 3) * 0.08; a.sp = 2.0; } });
const TR = D.train, N = TR.length;
const APPEAR = TR.map((_, i) => 0.05 + rnd(i) * 1.6);
const SIZE = TR.map((_, i) => (rnd(i + 9) > 0.8 ? 7.2 : 5.2));
const F = D.flood, FN = F.lab.length;
const FT = 7.3, FD = 1.25, CX = 540, CY = 960;
const fpos = (k: number) => [F.x0 + (k % F.cols) * F.step, F.y0 + Math.floor(k / F.cols) * F.step];
const ang = (k: number) => { const [x, y] = fpos(k); let a = Math.atan2(y - CY, x - CX) + Math.PI / 2; if (a < 0) a += 2 * Math.PI; return a; };
const fT = (k: number) => FT + (ang(k) / (2 * Math.PI)) * FD + rnd(k + 5) * 0.06;
const edge = (k: number) => {
  const i = k % F.cols, j = Math.floor(k / F.cols), l = F.lab[k];
  return [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].some(([a, b]) => a >= 0 && a < F.cols && b >= 0 && b < F.rows && F.lab[b * F.cols + a] !== l);
};
const EDGE = F.lab.map((_, k) => edge(k));

export const KnnIntro: React.FC<{ freeze?: number; silent?: boolean }> = ({ freeze, silent }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const fadeOut = freeze !== undefined ? 1 : 1 - eo(prog(t, 9.5, 10.0));
  const trainO = 1 - 0.55 * eo(prog(t, FT, FT + 1.4));

  const g: Record<string, string> = {};
  for (let i = 0; i < N; i++) {
    const ap = eo(prog(t, APPEAR[i], APPEAR[i] + 0.4)); if (ap <= 0.01) continue;
    const key = TR[i][2] + (SIZE[i] > 5 ? "L" : "S");
    g[key] = (g[key] || "") + `M${TR[i][0]},${TR[i][1]}h0`;
  }
  const fg: Record<number, string> = { 0: "", 1: "" };
  const fAnim: number[] = [];
  for (let k = 0; k < FN; k++) {
    const tf = fT(k); if (t < tf) continue;
    if (t - tf < 0.3) fAnim.push(k); else { const [x, y] = fpos(k); fg[F.lab[k]] += `M${x},${y}h0`; }
  }
  const sweepA = t > FT - 0.05 && t < FT + FD + 0.05 ? clamp((t - FT) / FD) * 2 * Math.PI : -1;
  const pulse = 0.55 + 0.45 * Math.sin((t - 8.7) * 7);

  let zz = 1, zax = 0, zay = 0, zb = 0;
  D.arr.slice(0, 3).forEach((a) => {
    const u = (t - a.t) * a.sp; if (u < -0.05 || u > 2.3) return;
    const b = eo(prog(u, -0.05, 0.3)) * (1 - eo(prog(u, 1.7, 2.3)));
    if (b > zb) { zb = b; zax = a.x; zay = a.y; zz = 1 + 1.6 * b; }
  });
  const ZT = `translate(${(540 - zax) * zb + zax},${(900 - zay) * zb + zay}) scale(${zz}) translate(${-zax},${-zay})`;
  const arrNodes: React.ReactNode[] = [];
  D.arr.forEach((a, ai) => {
    const u = (t - a.t) * a.sp; if (u < 0) return;
    const col = COLS[a.c];
    const drop = eo(u / 0.25), y0 = a.y - (1 - drop) * 300;
    const flip = u >= 1.0, big = ai < 3;
    const RMAX = a.r + 6, rp = prog(u, 0.25, 0.9), R = RMAX * rp;
    const dist = a.nb.map((ni) => Math.hypot(TR[ni][0] - a.x, TR[ni][1] - a.y));
    const lit = dist.filter((d) => R >= d - 0.5).length;
    const fade = 1 - prog(u, 1.2, 1.5);
    arrNodes.push(
      <g key={ai} opacity={flip ? fade : 1}>
        {u >= 0.25 && u < 1.2 && [0, 1, 2].map((e) => {
          const rr = R - e * RMAX * 0.12; if (rr <= 0) return null;
          return <circle key={e} cx={a.x} cy={a.y} r={rr} fill="none" stroke={RIP} strokeWidth={(big ? 5 - e : 2.5 - e * 0.6) / (zz > 1 ? 1.4 : 1)} opacity={(0.95 - e * 0.3) * (1 - 0.5 * rp)} />;
        })}
        {a.nb.map((ni, i) => {
          const n = TR[ni], d = dist[i]; if (R < d - 0.5 || u >= 1.2) return null;
          const since = (R - d) / (RMAX * 0.5);
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={n[0]} y2={n[1]} stroke={COLS[n[2]]} strokeWidth={2.5} opacity={0.75} />
              <circle cx={n[0]} cy={n[1]} r={(big ? 15 : 11) / (1 + 0.6 * (zz - 1))} fill={COLS[n[2]]} stroke="#fff" strokeWidth={(big ? 4 : 3) / zz} />
              <circle cx={n[0]} cy={n[1]} r={((big ? 15 : 11) + 30 * clamp(since * 2)) / (1 + 0.6 * (zz - 1))} fill="none" stroke={COLS[n[2]]} strokeWidth={3} opacity={0.9 * (1 - clamp(since * 2))} />
            </g>
          );
        })}
        <g transform={`translate(${a.x},${y0}) scale(${(0.5 + 0.5 * drop) / (1 + 0.55 * (zz - 1))})`}>
          <circle r={30} fill={flip ? col : "#fff"} opacity={0.35} filter="url(#kg)" />
          {flip && u < 1.18 && <circle r={14 + 24 * prog(u, 1.0, 1.18)} fill="#fff" opacity={0.9 * (1 - prog(u, 1.0, 1.18))} />}
          <circle r={flip ? 13 : 15} fill={flip ? col : "#fff"} stroke="#03100F" strokeWidth={4} />
        </g>
        {flip && u < 1.8 && <circle cx={a.x} cy={a.y} r={20 + 110 * prog(u, 1.0, 1.8)} fill="none" stroke={col} strokeWidth={3.5} opacity={0.85 * (1 - prog(u, 1.0, 1.8))} />}
        {big && u >= 0.3 && u < 1.0 && lit > 0 && (
          <text x={a.x} y={a.y - 66 / zz} textAnchor="middle" fontSize={64 / zz} fontWeight={800} fill="#fff" stroke="#000" strokeWidth={10 / zz} paintOrder="stroke" style={FF}>{lit}</text>
        )}
        {big && u >= 0.9 && u < 2.2 && (
          <text x={a.x} y={a.y - 62 / zz} textAnchor="middle" fontSize={34 / zz} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={9} paintOrder="stroke" opacity={eo(prog(u, 0.9, 1.1)) * (1 - prog(u, 1.9, 2.2))} style={FF}>
            <tspan fill={COLS[0]}>{a.v[0]} lime</tspan><tspan> · </tspan><tspan fill={COLS[1]}>{a.v[1]} pink</tspan>
          </text>
        )}
        {ai === 0 && u >= 0.4 && u < 2.0 && (
          <text x={a.x} y={a.y + RMAX + 54 / zz} textAnchor="middle" fontSize={32 / zz} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={9} paintOrder="stroke" opacity={eo(prog(u, 0.4, 0.6)) * (1 - prog(u, 1.7, 2.0))} style={FF}>5 nearest</text>
        )}
      </g>
    );
  });

  return (
    <AbsoluteFill style={{ background: "#03100F", opacity: fadeOut }}>
      {!silent && <Audio src={staticFile("dt_knn/knn_open_sfx.wav")} volume={1} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="kg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={10} /></filter>
          <filter id="kg2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={8} /></filter>
        </defs>
        {[160, 320, 480, 640, 800, 960, 1120].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="#5FFFE0" strokeWidth={1.2} opacity={0.07} />)}
        <line x1={CX} y1={0} x2={CX} y2={H} stroke="#5FFFE0" strokeWidth={1.2} opacity={0.07} /><line x1={0} y1={CY} x2={W} y2={CY} stroke="#5FFFE0" strokeWidth={1.2} opacity={0.07} />
        <g transform={ZT}>
        <g opacity={trainO}>
          <g opacity={0.5}>{Object.entries(g).map(([k, d]) => <path key={k} d={d} stroke={COLS[Number(k[0])]} strokeWidth={k[1] === "L" ? 14 : 10} strokeLinecap="round" fill="none" filter="url(#kg2)" />)}</g>
          {Object.entries(g).map(([k, d]) => <path key={k} d={d} stroke={COLS[Number(k[0])]} strokeWidth={k[1] === "L" ? 7.2 : 5.2} strokeLinecap="round" fill="none" />)}
        </g>
        {/* flood: the whole map gets classified */}
        {[0, 1].map((c) => fg[c] ? <path key={c} d={fg[c]} stroke={COLS[c]} strokeWidth={8} strokeLinecap="round" fill="none" opacity={0.8} /> : null)}
        {fAnim.map((k) => { const [x, y] = fpos(k), p = prog(t, fT(k), fT(k) + 0.35); return <circle key={k} cx={x} cy={y} r={4 + 6 * eb(p)} fill={p < 0.15 ? "#fff" : COLS[F.lab[k]]} />; })}
        {t > 8.65 && EDGE.map((e, k) => { if (!e) return null; const [x, y] = fpos(k); return <circle key={k} cx={x} cy={y} r={6} fill="#fff" opacity={pulse * eo(prog(t, 8.65, 9.0))} />; })}
        {sweepA >= 0 && (() => { const L = 1500, a0 = sweepA - Math.PI / 2, pt = (aa: number) => `${CX + L * Math.cos(aa)},${CY + L * Math.sin(aa)}`;
          return <g><polygon points={`${CX},${CY} ${pt(a0 - 0.55)} ${pt(a0 - 0.28)} ${pt(a0)}`} fill="#BFFFF2" opacity={0.16} filter="url(#kg2)" /><line x1={CX} y1={CY} x2={CX + L * Math.cos(a0)} y2={CY + L * Math.sin(a0)} stroke="#DFFFF8" strokeWidth={4} opacity={0.95} /></g>; })()}
        {arrNodes}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
