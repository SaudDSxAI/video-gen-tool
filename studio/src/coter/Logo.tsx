import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import { WHITE, BLUE, LOGO_W, LOGO_H } from "./logoPaths";
import { FONT, loadFonts } from "./fonts";

const FPS = 30, W = 1080, H = 1920;
export const LOGO_TOTAL = 12 * FPS;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const ei = (p: number) => Easing.in(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.6))(clamp(p));

/* brand + UAE flag colours (the 4th flag colour, black, is the background itself) */
const C = { bg: "#000000", white: "#F8F8F8", blue: "#68D1FF", red: "#EF2B3A", green: "#16B25E", flagGreen: "#00732F" };
const RED = C.red, GREEN = C.green, WHT = C.white;
const FF: React.CSSProperties = { fontFamily: FONT };

/* timeline (seconds) */
const T = {
  widen0: 4.5, widen1: 4.95, xf0: 4.95, xf1: 5.5,
  fly0: 5.4, land: 6.2, shine0: 6.55, shine1: 7.35, word0: 6.4, tag0: 7.7, flag0: 8.2,
};

/* logo geometry */
const RC = [109, 149];                       // centre of the ring (logo units)
const ARROW_C = BLUE.reduce((a, p) => [a[0] + p[0] / BLUE.length, a[1] + p[1] / BLUE.length], [0, 0]);
const poly = (p: number[][]) => "M" + p.map((q) => `${q[0]},${q[1]}`).join("L") + "Z";
const WHITE_D = poly(WHITE), BLUE_D = poly(BLUE);
const A0 = 248, A1 = 23;                     // ring runs from 248deg down to 23deg (y down)
const LOGO_C = [LOGO_W / 2, LOGO_H / 2];

/* seeded random */
const rnd = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DUST = Array.from({ length: 46 }, (_, i) => { const r = rnd(100 + i); return { x: r() * W, y: r() * H, s: 1 + r() * 2.4, sp: 6 + r() * 14, o: 0.12 + r() * 0.3 }; });

/* ---- three comet lines in the UAE colours: cross the screen, loop back, spiral in and become the ring ---- */
const LS0 = 2.25, LX0 = 540, LY0 = 610;
const RCS = [LX0 + (RC[0] - LOGO_C[0]) * LS0, LY0 + (RC[1] - LOGO_C[1]) * LS0]; // ring centre on screen
const R_ARC = 65.5 * LS0, W_ARC = 44 * LS0;   // a little wider than the ring: the real logo shape trims it exactly
const ARC_EXT = 8;
const D2R = Math.PI / 180;
const ARC_SPAN = (A0 - A1 + 2 * ARC_EXT) / 3;             // each line becomes one third of the ring
const LINES = [
  { col: RED, y: 640, top: 160, start: 0.15, sweepTurns: 2 },
  { col: GREEN, y: 840, top: 250, start: 0.40, sweepTurns: 2 },
  { col: WHT, y: 1040, top: 340, start: 0.65, sweepTurns: 2 },
].map((ln, i) => {
  const arc0 = A0 + ARC_EXT - i * ARC_SPAN;                       // degrees, ring angle where this line's arc starts
  const thEnd = (arc0 - 360 * ln.sweepTurns - (i === 0 ? 0 : 0)) ;
  const pts: number[][] = [];
  const push = (x: number, y: number) => pts.push([x, y]);
  // 1. straight, left -> right, across and out of the screen
  for (let x = -420; x <= 1500; x += 12) push(x, ln.y);
  // 2. U-turn outside the screen (counter-clockwise), coming back heading left
  const cy = (ln.y + ln.top) / 2, ru = (ln.y - ln.top) / 2;
  for (let k = 0; k <= 60; k++) { const ph = (90 - 180 * (k / 60)) * D2R; push(1500 + ru * Math.cos(ph), cy + ru * Math.sin(ph)); }
  // 3. straight left, above the ring
  for (let x = 1500; x >= RCS[0]; x -= 12) push(x, ln.top);
  // 4. spiral inwards (counter-clockwise), radius shrinks to the ring radius
  const rs = RCS[1] - ln.top, total = -90 - thEnd;
  for (let k = 1; k <= 480; k++) {
    const u = k / 480, th = (-90 - total * u) * D2R, f = 0.5 * (1 + Math.cos(Math.PI * u));
    const rad = R_ARC + (rs - R_ARC) * f;
    push(RCS[0] + rad * Math.cos(th), RCS[1] + rad * Math.sin(th));
  }
  // 5. the arc of the ring this line becomes
  const arcStart = pts.length;
  for (let k = 1; k <= 60; k++) { const th = (thEnd - ARC_SPAN * (k / 60)) * D2R; push(RCS[0] + R_ARC * Math.cos(th), RCS[1] + R_ARC * Math.sin(th)); }
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { ...ln, pts, cum, S: cum[cum.length - 1], arcLen: cum[cum.length - 1] - cum[arcStart - 1] };
});
const FLY_COLS = [RED, GREEN, WHT, RED, GREEN, WHT, "#68D1FF"];
const inPoly = (x: number, y: number, P: number[][]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; } return c; };
/* colour flakes that sit on the WHOLE logo (ring + arrow) and fall off when the arrow hits it */
const BURST = Array.from({ length: 120 }, (_, i) => {
  const r = rnd(300 + i); let x: number, y: number;
  if (i % 4 === 3) { // arrow
    let q: number[]; do { q = [60 + r() * 150, 20 + r() * 110]; } while (!inPoly(q[0], q[1], BLUE));
    [x, y] = [LX0 + (q[0] - LOGO_C[0]) * LS0, LY0 + (q[1] - LOGO_C[1]) * LS0];
  } else { // ring
    const an = (23 + r() * 225) * D2R, rad = (65 + (r() - 0.5) * 24) * LS0;
    [x, y] = [RCS[0] + rad * Math.cos(an), RCS[1] + rad * Math.sin(an)];
  }
  const ARR = [LX0 + (ARROW_C[0] - LOGO_C[0]) * LS0, LY0 + (ARROW_C[1] - LOGO_C[1]) * LS0];
  const dist = Math.hypot(x - ARR[0], y - ARR[1]), ang = Math.atan2(y - ARR[1], x - ARR[0]);
  return { x, y, dist, ang, rel: dist / 1400 + r() * 0.05, imp: 60 + 420 * Math.exp(-dist / 380) * (0.5 + r()), a0: r() * 6.28, w: (r() - 0.5) * 18, f0: r() * 6.28, fw: 3 + r() * 9, s: 5 + r() * 9, col: FLY_COLS[i % FLY_COLS.length], pop: 0.3 + r() * 0.35 };
});
const posAt = (ln: (typeof LINES)[number], s: number) => {
  if (s <= 0) return ln.pts[0];
  if (s >= ln.S) return ln.pts[ln.pts.length - 1];
  let lo = 0, hi = ln.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (ln.cum[mid] <= s) lo = mid; else hi = mid; }
  const f = (s - ln.cum[lo]) / (ln.cum[hi] - ln.cum[lo] || 1);
  return [ln.pts[lo][0] + (ln.pts[hi][0] - ln.pts[lo][0]) * f, ln.pts[lo][1] + (ln.pts[hi][1] - ln.pts[lo][1]) * f];
};
const winPts = (ln: (typeof LINES)[number], s0: number, s1: number, n: number) =>
  Array.from({ length: n + 1 }, (_, k) => posAt(ln, s0 + (s1 - s0) * (k / n)));
/* smooth ribbon (one filled shape, variable width) -> truly continuous light ray */
const ribbon = (pts: number[][], wf: (f: number) => number) => {
  const n = pts.length, L: number[][] = [], R: number[][] = [];
  let tx = 1, ty = 0;
  for (let k = 0; k < n; k++) {
    const a = pts[Math.max(0, k - 2)], b = pts[Math.min(n - 1, k + 2)];
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
    if (d > 1e-6) { tx = dx / d; ty = dy / d; }
    const w = wf(k / (n - 1)) / 2;
    L.push([pts[k][0] - ty * w, pts[k][1] + tx * w]); R.push([pts[k][0] + ty * w, pts[k][1] - tx * w]);
  }
  return "M" + L.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L") + "L" + R.reverse().map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L") + "Z";
};
const pathOf = (p: number[][]) => "M" + p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L");

export const CoterLogo: React.FC<{ sfxVol?: number; bare?: boolean; speed?: number; sfxSrc?: string }> = ({ sfxVol = 1, bare = false, speed = 1, sfxSrc = "coter/logo_sfx.wav" }) => {
  loadFonts();
  const t = (useCurrentFrame() / FPS) * speed;

  // logo placement: big in the middle first, then up and smaller
  const LS = LS0, LX = LX0, LY = LY0;

  // impact shake
  const dl = t - T.land;
  const shake = dl > 0 ? Math.exp(-dl * 9) : 0;
  const sx = Math.sin(t * 95) * 11 * shake, sy = Math.cos(t * 80) * 9 * shake;

  // comet lines: cross the screen, loop back, spiral in
  const END = 4.5;
  const widen = eio(prog(t, T.widen0, T.widen1));
  const xf = eio(prog(t, T.xf0, T.xf1));
  const LW = 24;                                           // line thickness (not too thick, not too thin)
  const lineState = (i: number) => {
    const ln = LINES[i];
    const p = Easing.inOut(Easing.poly(2.4))(prog(t, ln.start, END));
    const sh = ln.S * p;
    const len = 560 + (ln.arcLen - 560) * eo(prog(p, 0.82, 1));
    return { ln, sh, len, p };
  };

  // arrow flight
  const fp = prog(t, T.fly0, T.land);
  const FROM = [330, -430];
  const arrowAt = (p: number) => { const q = ei(p); return [FROM[0] * (1 - q), FROM[1] * (1 - q), 14 * (1 - q)]; };
  const [ax, ay, ar] = arrowAt(fp);
  const arrowVis = t >= T.fly0;

  // moments
  const flash = dl > 0 ? Math.max(0, 0.08 * (1 - dl / 0.2)) : 0;
  const shock = dl > 0 ? prog(dl, 0, 1.0) : 0;
  const arrowS = [LX0 + (ARROW_C[0] - LOGO_C[0]) * LS0, LY0 + (ARROW_C[1] - LOGO_C[1]) * LS0];
  const glow = 0.55 + 0.25 * Math.sin(t * 3.2);
  const bloom = Math.exp(-Math.pow((t - (T.xf0 + 0.3)) / 0.4, 2));
  const shineP = prog(t, T.shine0, T.shine1);
  const shineX = -90 + 330 * eio(shineP);

  // little 3D camera: starts tilted, settles flat, gentle sway, small jolt on impact
  const settle = 1 - eio(prog(t, 3.0, 5.6));
  const ry = 16 * settle + 1.5 * Math.sin(t * 1.3) * (1 - settle);
  const rx = -7 * settle + 0.9 * Math.sin(t * 1.7 + 1) * (1 - settle) + (dl > 0 ? 4.5 * Math.exp(-dl * 5) * Math.cos(dl * 24) : 0);
  const ex = -ry * 0.5, ey = rx * 0.5;
  const camStyle: React.CSSProperties = { position: "absolute", inset: 0, transformOrigin: "540px 760px", transform: `perspective(1800px) rotateX(${rx}deg) rotateY(${ry}deg)` };

  // text
  const letters = "COTER".split("");
  const global = "GLOBAL".split("");
  const tagO = eo(prog(t, T.tag0, T.tag0 + 0.8));
  const flagO = eb(prog(t, T.flag0, T.flag0 + 0.6));

  return (
    <AbsoluteFill style={{ background: bare ? "transparent" : C.bg, ...FF }}>

      <div style={camStyle}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <filter id="blur" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="9" /></filter>
          <filter id="blur2" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="3" /></filter>
          <filter id="blur3" filterUnits="userSpaceOnUse" x="-120" y="-120" width="1320" height="2160"><feGaussianBlur stdDeviation="22" /></filter>
          <clipPath id="ringClipS"><path d={WHITE_D} transform={`translate(${LX0},${LY0}) scale(${LS0}) translate(${-LOGO_C[0]},${-LOGO_C[1]})`} /></clipPath>
          <clipPath id="logoClip"><path d={WHITE_D} /><path d={BLUE_D} /></clipPath>
          <radialGradient id="auraG"><stop offset="0" stopColor="#BFEAFF" stopOpacity="0.55" /><stop offset="0.45" stopColor="#68D1FF" stopOpacity="0.2" /><stop offset="1" stopColor="#68D1FF" stopOpacity="0" /></radialGradient>
          <radialGradient id="flareG"><stop offset="0" stopColor="#FFFFFF" stopOpacity="1" /><stop offset="0.22" stopColor="#CFF0FF" stopOpacity="0.75" /><stop offset="0.6" stopColor="#68D1FF" stopOpacity="0.22" /><stop offset="1" stopColor="#68D1FF" stopOpacity="0" /></radialGradient>
          <linearGradient id="streakG" x1="0" x2="1"><stop offset="0" stopColor="#68D1FF" stopOpacity="0" /><stop offset="0.5" stopColor="#FFFFFF" stopOpacity="1" /><stop offset="1" stopColor="#68D1FF" stopOpacity="0" /></linearGradient>
          {LINES.map((l, i) => <radialGradient key={i} id={`lg${i}`}><stop offset="0" stopColor={l.col} stopOpacity="0.95" /><stop offset="0.35" stopColor={l.col} stopOpacity="0.35" /><stop offset="1" stopColor={l.col} stopOpacity="0" /></radialGradient>)}
          <radialGradient id="headG"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="0.35" stopColor="#fff" stopOpacity="0.85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <linearGradient id="shineG" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        </defs>

        {/* the three light-ray lines (UAE flag colours), each lighting its surroundings in its own colour */}
        {xf < 1 && (
          <g transform={`translate(${sx},${sy})`}>
            {LINES.map((_, i) => {
              const { ln, sh, len, p } = lineState(i);
              if (p <= 0) return null;
              const w = LW + (W_ARC - LW) * widen;
              const tm = 1 - eo(prog(p, 0.86, 1));
              const head = posAt(ln, sh);
              const pts = winPts(ln, Math.max(0, sh - len), sh, 110);
              const profL = (f: number) => LW * (tm * (0.03 + 0.97 * Math.pow(f, 0.85)) + (1 - tm));
              const prof = (f: number) => w * (tm * (0.03 + 0.97 * Math.pow(f, 0.85)) + (1 - tm));
              const lit = (1 - 0.75 * widen) * (1 - xf);
              const fadeIn = prog(t, ln.start, ln.start + 0.25);
              return (
                <g key={i} opacity={fadeIn}>
                  <g style={{ mixBlendMode: "screen" }}>
                    <path d={ribbon(pts, (f) => profL(f) * 9)} fill={ln.col} opacity={0.17 * lit} filter="url(#blur3)" />
                    <path d={ribbon(pts, (f) => profL(f) * 3.2)} fill={ln.col} opacity={0.5 * lit} filter="url(#blur)" />
                    <circle cx={head[0]} cy={head[1]} r={380} fill={`url(#lg${i})`} opacity={0.5 * lit} />
                  </g>
                  <g clipPath={widen > 0.001 ? "url(#ringClipS)" : undefined}><path d={ribbon(pts, prof)} fill={ln.col} /></g>
                  <path d={ribbon(pts, (f) => prof(f) * 0.36)} fill="#fff" opacity={0.92 * (1 - widen)} />
                  {p < 0.97 && <circle cx={head[0]} cy={head[1]} r={LW * 1.15} fill="url(#headG)" opacity={0.9 * lit} />}
                </g>
              );
            })}
          </g>
        )}

        {/* (waves removed: lights are drawn inside the logo group) */}

        {/* the logo */}
        <g transform={`translate(${sx},${sy})`}>
          <g transform={`translate(${LX},${LY}) scale(${LS}) translate(${-LOGO_C[0]},${-LOGO_C[1]})`}>
            {xf > 0 && <g style={{ mixBlendMode: "screen" }}>
              <ellipse cx={LOGO_C[0]} cy={LOGO_C[1]} rx={165} ry={185} fill="url(#auraG)" opacity={xf * (0.2 + 0.05 * Math.sin(t * 2.4)) + bloom * 0.4} />
              <circle cx={RC[0]} cy={RC[1]} r={150} fill="url(#flareG)" opacity={bloom * 0.45} />
            </g>}
            {xf > 0 && <g filter="url(#blur)" opacity={glow * xf}>
              <path d={WHITE_D} fill={C.blue} />
              {t >= T.land && <path d={BLUE_D} fill={C.blue} />}
            </g>}
            {xf >= 1 && [7, 6, 5, 4, 3, 2, 1].map((k) => <path key={"ex" + k} d={WHITE_D} fill={`rgb(${60 + 12 * (7 - k)},${80 + 14 * (7 - k)},${98 + 14 * (7 - k)})`} opacity={eo(prog(t, T.xf1, T.xf1 + 0.5))} transform={`translate(${ex * k / 7},${ey * k / 7})`} />)}
            {xf > 0 && <path d={WHITE_D} fill={C.white} opacity={xf} />}
            {t >= T.land && [7, 6, 5, 4, 3, 2, 1].map((k) => <path key={"eb" + k} d={BLUE_D} fill={`rgb(${20 + 6 * (7 - k)},${95 + 12 * (7 - k)},${140 + 12 * (7 - k)})`} transform={`translate(${ex * k / 7},${ey * k / 7})`} />)}
            {arrowVis && t < T.land && [5, 4, 3, 2, 1].map((k) => {
              const [tx, ty, tr] = arrowAt(Math.max(0, fp - k * 0.045));
              return <path key={k} d={BLUE_D} fill={C.blue} opacity={0.11 * (6 - k)} transform={`translate(${tx},${ty}) rotate(${tr} ${ARROW_C[0]} ${ARROW_C[1]})`} />;
            })}
            {arrowVis && <path d={BLUE_D} fill={C.blue} transform={`translate(${ax},${ay}) rotate(${ar} ${ARROW_C[0]} ${ARROW_C[1]})`} />}
            {shineP > 0 && shineP < 1 && <g clipPath="url(#logoClip)">
              <rect x={shineX} y={-20} width={46} height={330} fill="url(#shineG)" transform={`rotate(20 ${shineX + 23} 135)`} />
            </g>}
          </g>
        </g>

        {/* impact: shockwave + sparks */}
        {dl > 0 && dl < 1.2 && <g>
          <g style={{ mixBlendMode: "screen" }}>
            <circle cx={arrowS[0]} cy={arrowS[1]} r={120 + 190 * eo(prog(dl, 0, 0.5))} fill="url(#flareG)" opacity={Math.exp(-dl * 4.2)} />
            <ellipse cx={arrowS[0]} cy={arrowS[1]} rx={140 + 520 * eo(prog(dl, 0, 0.35))} ry={7} fill="url(#streakG)" opacity={Math.exp(-dl * 4.5)} />
            <ellipse cx={arrowS[0]} cy={arrowS[1]} rx={5} ry={90 + 190 * eo(prog(dl, 0, 0.35))} fill="url(#streakG)" opacity={0.6 * Math.exp(-dl * 5.5)} transform={`rotate(90 ${arrowS[0]} ${arrowS[1]}) rotate(-90 ${arrowS[0]} ${arrowS[1]})`} />
          </g>
          {null}
          </g>}
        {dl > 0 && dl < 3 && (() => {
          const G = 2400, K = 0.9;
          const at = (b: (typeof BURST)[number], u: number) => {            // u = seconds since it let go
            if (u <= 0) return [b.x, b.y];
            const e = (1 - Math.exp(-K * u)) / K;
            return [b.x + Math.cos(b.ang) * b.imp * e, b.y + Math.sin(b.ang) * b.imp * e - 90 * e + G * (u - e) / K];
          };
          return <g>
            {BURST.map((b, i) => {
              const u = dl - b.rel;
              const appear = prog(u, 0, 0.05);
              if (u <= 0) return null;
              if (u > 1.6) return null;
              const shiver = u <= 0 && dl > -0.05 && dl > b.rel - 0.12 ? Math.sin(t * 140 + i) * 1.6 : 0;   // loosens just before it falls
              const ghosts = u > 0 ? [0, 0.011] : [0];
              return ghosts.map((gh, gi) => {
                const uu = u - gh; const [px, py] = at(b, uu);
                const ang = (b.a0 + b.w * Math.max(0, uu)) * 57.3, flip = Math.cos(b.f0 + b.fw * Math.max(0, uu));
                const op = appear * (gi === 0 ? 1 : 0.3);
                return <g key={i + "_" + gi} transform={`translate(${px + shiver},${py}) rotate(${ang}) scale(1,${0.25 + 0.75 * Math.abs(flip)})`} opacity={op}>
                  <rect x={-b.s * 0.9} y={-b.s * 0.5} width={b.s * 1.8} height={b.s} rx={b.s * 0.22} fill={b.col} />
                </g>;
              });
            })}
          </g>;
        })()}
        {flash > 0 && <rect x={0} y={0} width={W} height={H} fill="#fff" opacity={flash} />}
      </svg>

      {/* company name */}
      <div style={{ position: "absolute", left: 0, width: W, top: 1010, textAlign: "center", color: C.white, fontWeight: 700, fontSize: 168, letterSpacing: 14, lineHeight: 1, paddingLeft: 14 }}>
        {letters.map((l, i) => {
          const p = eo(prog(t, T.word0 + i * 0.09, T.word0 + 0.8 + i * 0.09));
          return <span key={i} style={{ display: "inline-block", opacity: p, transform: `translate3d(0,${(1 - p) * 50}px,0)`, willChange: "transform, opacity" }}>{l}</span>;
        })}
      </div>
      <div style={{ position: "absolute", left: 0, width: W, top: 1200, textAlign: "center", color: C.blue, fontWeight: 500, fontSize: 78, lineHeight: 1 }}>
        {global.map((l, i) => {
          const p = eo(prog(t, T.word0 + 0.55 + i * 0.07, T.word0 + 1.2 + i * 0.07));
          return <span key={i} style={{ display: "inline-block", opacity: p, letterSpacing: 6, marginRight: 22, transform: `translate3d(0,${(1 - p) * 30}px,0)`, willChange: "transform, opacity" }}>{l}</span>;
        })}
      </div>
      <div style={{ position: "absolute", left: 60, width: W - 120, top: 1330, height: 3, background: `linear-gradient(90deg, rgba(104,209,255,0), ${C.blue}, rgba(104,209,255,0))`, opacity: tagO, transform: `scaleX(${tagO})` }} />
      <div style={{ position: "absolute", left: 0, width: W, top: 1370, textAlign: "center", color: C.white, fontWeight: 500, fontSize: 40, letterSpacing: 9, opacity: tagO, transform: `translate3d(0,${(1 - tagO) * 16}px,0)` }}>
        FROM ABU DHABI TO THE WORLD
      </div>

      <div style={{ position: "absolute", left: 0, width: W, top: 1480, display: "flex", justifyContent: "center", alignItems: "center", gap: 26, opacity: flagO, transform: `scale(${0.7 + 0.3 * flagO})` }}>
        <div style={{ width: 120, height: 80, borderRadius: 10, overflow: "hidden", display: "flex", boxShadow: "0 6px 24px rgba(0,0,0,.5)", border: "2px solid rgba(255,255,255,.35)" }}>
          <div style={{ width: 30, background: RED }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            <div style={{ flex: 1, background: C.flagGreen }} /><div style={{ flex: 1, background: "#fff" }} /><div style={{ flex: 1, background: "#000" }} />
          </div>
        </div>
        <div style={{ color: C.white, fontWeight: 500, fontSize: 36, letterSpacing: 5 }}>ABU DHABI · UAE</div>
      </div>

      </div>
      <Audio src={staticFile(sfxSrc)} volume={sfxVol} />
    </AbsoluteFill>
  );
};
