import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import data from "../../public/dt_kmeans/km_open.json";

/* Opening: a real K-means run (K = 4) on 2,587 dots. Every assignment and centre
   position comes from km_open.json, made by the generator (exact Lloyd iterations). */
const FPS = 30, W = 1080, H = 1920;
export const KM_INTRO_TOTAL = 10 * FPS;
const D = data as unknown as { pts: number[][]; cent: number[][][]; asg: number[][] };
const P = D.pts, N = P.length, NIT = D.cent.length;
const COLS = ["#5CC8FF", "#FFB84D", "#B79CFF", "#6EE7B7"];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));

const T0 = 2.3, T1 = 8.0, TIT = (T1 - T0) / NIT;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const APPEAR = P.map((_, i) => 0.05 + rnd(i) * 1.5);
const SIZE = P.map((_, i) => (rnd(i + 9) > 0.8 ? 6.2 : 4.2));
// ripple delay: nearest dots to their (new) centre flip first
const DELAY: number[][] = D.asg.map((a, it) => a.map((c, i) => {
  const cc = D.cent[it][c];
  return clamp(Math.hypot(P[i][0] - cc[0], P[i][1] - cc[1]) / 700) * 0.5 + rnd(i + it * 31) * 0.08;
}));
const FLIP_AT = (it: number, i: number) => T0 + it * TIT + DELAY[it][i];

const centreAt = (t: number, c: number): [number, number] => {
  // initial centres drop at 1.6; after pass it's assignment, centres glide to the next centres
  let it = clamp(Math.floor((t - T0) / TIT), -1, NIT - 1);
  if (t < T0) return D.cent[0][c] as [number, number];
  const base = D.cent[it][c];
  if (it >= NIT - 1) return base as [number, number];
  const nxt = D.cent[it + 1][c];
  const p = eio(prog(t, T0 + it * TIT + 0.62, T0 + (it + 1) * TIT - 0.05));
  return [base[0] + (nxt[0] - base[0]) * p, base[1] + (nxt[1] - base[1]) * p];
};

export const KMeansIntro: React.FC<{ freeze?: number; silent?: boolean; bg?: boolean }> = ({ freeze, silent, bg }) => {
  const f = useCurrentFrame(), t = freeze !== undefined ? freeze : f / FPS;
  const fadeOut = freeze !== undefined ? 1 : 1 - eo(prog(t, 9.4, 10.0));

  // per-colour path strings (round-capped zero-length segments = dots)
  const { paths, flash } = useMemo(() => ({ paths: [] as string[], flash: "" }), []);
  void paths; void flash;
  const groups: Record<string, string> = {};
  let flashS = "";
  const lines: Record<number, string> = {};
  for (let i = 0; i < N; i++) {
    const ap = eo(prog(t, APPEAR[i], APPEAR[i] + 0.4));
    if (ap <= 0.01) continue;
    // current group
    let c = -1, last = -1;
    for (let it = 0; it < NIT; it++) { if (t >= FLIP_AT(it, i)) { c = D.asg[it][i]; last = it; } else break; }
    const sz = SIZE[i] * (0.4 + 0.6 * ap);
    const key = (c < 0 ? "g" : String(c)) + (SIZE[i] > 5 ? "L" : "S");
    if (last >= 0 && t - FLIP_AT(last, i) < 0.16 && (last === 0 || D.asg[last][i] !== D.asg[last - 1][i])) {
      flashS += `M${P[i][0]},${P[i][1]}h0`;
      if (i % 5 === 0) { const cc = centreAt(FLIP_AT(last, i) - 0.0, D.asg[last][i]); lines[D.asg[last][i]] = (lines[D.asg[last][i]] || "") + `M${cc[0]},${cc[1]}L${P[i][0]},${P[i][1]}`; }
      continue;
    }
    groups[key] = (groups[key] || "") + `M${P[i][0]},${P[i][1]}h0`;
  }
  const cDrop = (c: number) => eo(prog(t, 1.5 + c * 0.14, 1.95 + c * 0.14));
  const settled = t > T1;
  const pulse = settled ? 1 + 0.06 * Math.sin((t - T1) * 5) : 1;
  const finalRing = t > T1 ? (t - T1) / 1.8 : -1;

  return (
    <AbsoluteFill style={{ background: bg === false ? "transparent" : "#06080B", opacity: fadeOut }}>
      {!silent && <Audio src={staticFile("dt_kmeans/km_open_sfx.wav")} volume={1} />}
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="kmGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={9} /></filter>
          <filter id="kmGlow2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={14} /></filter>
        </defs>
        {Array.from({ length: 13 }).map((_, i) => <line key={"v" + i} x1={i * 90} y1={0} x2={i * 90} y2={H} stroke="#fff" strokeWidth={1} opacity={0.035} />)}
        {Array.from({ length: 22 }).map((_, i) => <line key={"h" + i} x1={0} y1={i * 90} x2={W} y2={i * 90} stroke="#fff" strokeWidth={1} opacity={0.035} />)}
        {/* soft glow layer */}
        <g style={{ mixBlendMode: "screen" }} opacity={0.5}>
          {Object.entries(groups).map(([k, d]) => {
            const col = k[0] === "g" ? "#8A959C" : COLS[Number(k[0])];
            return <path key={k} d={d} stroke={col} strokeWidth={k[1] === "L" ? 11 : 8} strokeLinecap="round" fill="none" filter="url(#kmGlow)" />;
          })}
        </g>
        {/* dots */}
        {Object.entries(groups).map(([k, d]) => {
          const col = k[0] === "g" ? "#8A959C" : COLS[Number(k[0])];
          return <path key={k} d={d} stroke={col} strokeWidth={k[1] === "L" ? 6.2 : 4.2} strokeLinecap="round" fill="none" opacity={k[0] === "g" ? 0.9 : 1} />;
        })}
        {[0, 1, 2, 3].map((c) => lines[c] ? <path key={c} d={lines[c]} stroke={COLS[c]} strokeWidth={1.2} opacity={0.35} fill="none" /> : null)}
        {flashS && <path d={flashS} stroke="#fff" strokeWidth={5.5} strokeLinecap="round" fill="none" />}

        {/* centres */}
        {[0, 1, 2, 3].map((c) => {
          const dp = cDrop(c);
          if (dp <= 0) return null;
          const [x, y] = centreAt(t, c);
          const col = COLS[c];
          const ring = clamp((t - (1.5 + c * 0.14)) / 0.7);
          return (
            <g key={c} transform={`translate(${x},${y}) scale(${dp * pulse})`}>
              <circle r={34} fill={col} opacity={0.22} filter="url(#kmGlow2)" />
              {ring < 1 && <circle r={16 + ring * 70} fill="none" stroke={col} strokeWidth={2.5} opacity={0.9 * (1 - ring)} />}
              <circle r={17} fill="#07090A" stroke={col} strokeWidth={3.5} />
              <path d="M-27,0H-11M11,0H27M0,-27V-11M0,11V27" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.9} />
              <circle r={4} fill="#fff" />
            </g>
          );
        })}
        {finalRing >= 0 && finalRing < 1 && [0, 1, 2, 3].map((c) => {
          const [x, y] = centreAt(t, c);
          return <circle key={c} cx={x} cy={y} r={30 + finalRing * 190} fill="none" stroke={COLS[c]} strokeWidth={3} opacity={0.8 * (1 - finalRing)} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
