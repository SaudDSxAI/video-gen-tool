import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, staticFile, useCurrentFrame } from "remotion";
import city from "../../public/dt_astar2/city.json";
import { FONT, loadFonts } from "../dt_astar/fonts";

/* Opening scene: a real A* run on a city map. All search data (order, close times)
   comes from city.json, made by the generator (exact A*, straight-line h). */
const FPS = 30, W = 1080, H = 1920;
type City = {
  pts: number[][]; edges: number[][]; S: number; G: number; order: number[][]; path: number[];
  buildings: (number[] | number)[][]; riverTop: number[][]; riverBot: number[][];
  parks: number[][]; lake: number[]; ct: number[]; T: Record<string, number>;
};
const C_ = city as unknown as City;
const T = C_.T;
export const INTRO_TOTAL = Math.round(T.end * FPS);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));

const COL = {
  bg: "#07090A", road: "#3A4044", avenue: "#565E63", bld: "#15191B", bldLit: "#1F4D33",
  park: "#0C1A10", water: "#0B1824", glow: "#2BFF88", core: "#8DFFC0", hot: "#F2FFF6",
};
const P = C_.pts;
const seg = (a: number, b: number) => `M${P[a][0]},${P[a][1]}L${P[b][0]},${P[b][1]}`;
const N = C_.order.length;
const SPt = P[C_.S], GPt = P[C_.G];

// static layers
const ROADS = C_.edges.filter((e) => e[2] === 0).map((e) => seg(e[0], e[1])).join("");
const AVENUES = C_.edges.filter((e) => e[2] === 1).map((e) => seg(e[0], e[1])).join("");
const BRIDGES = C_.edges.filter((e) => e[2] === 2);
const poly = (b: (number[] | number)[]) => "M" + (b.slice(0, 4) as number[][]).map((q) => `${q[0]},${q[1]}`).join("L") + "Z";
const BLD_ALL = C_.buildings.map(poly).join("");
// buildings light up in groups, when the search reaches them
const LIT_GROUPS = 48;
const litGroups: { t: number; d: string }[] = Array.from({ length: LIT_GROUPS }, () => ({ t: 1e9, d: "" }));
C_.buildings.forEach((b) => {
  const li = b[4] as number;
  if (li < 0) return;
  const g = Math.min(LIT_GROUPS - 1, Math.floor((li / N) * LIT_GROUPS));
  litGroups[g].d += poly(b);
  litGroups[g].t = Math.min(litGroups[g].t, C_.ct[li]);
});
const RIVER = "M" + C_.riverTop.map((p) => `${p[0]},${p[1]}`).join("L") + "L" + [...C_.riverBot].reverse().map((p) => `${p[0]},${p[1]}`).join("L") + "Z";
// tree dots inside parks (fixed pseudo-random)
const TREES: number[][] = [];
{
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  C_.parks.forEach(([cx, cy, a, b, r]) => {
    for (let i = 0; i < 70; i++) {
      const ang = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.85;
      const u = Math.cos(ang) * rr * a, v = Math.sin(ang) * rr * b;
      TREES.push([cx + u * Math.cos(r) - v * Math.sin(r), cy + u * Math.sin(r) + v * Math.cos(r), 3 + rnd() * 4]);
    }
  });
}
// path geometry
const PP = C_.path.map((i) => P[i]);
const CUM = [0];
for (let i = 1; i < PP.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PP[i][0] - PP[i - 1][0], PP[i][1] - PP[i - 1][1]));
const TOTAL = CUM[CUM.length - 1];
const PATH_D = "M" + PP.map((p) => `${p[0]},${p[1]}`).join("L");
const headAt = (p: number) => {
  const L = p * TOTAL;
  for (let i = 1; i < PP.length; i++) if (CUM[i] >= L) { const f = (L - CUM[i - 1]) / (CUM[i] - CUM[i - 1] || 1); return [PP[i - 1][0] + (PP[i][0] - PP[i - 1][0]) * f, PP[i - 1][1] + (PP[i][1] - PP[i - 1][1]) * f]; }
  return PP[PP.length - 1];
};

const Pin: React.FC<{ x: number; y: number; s: number; color: string; label: string; left?: boolean }> = ({ x, y, s, color, label, left }) => (
  <g transform={`translate(${x},${y}) scale(${Math.max(0.0001, s)})`}>
    <circle r={30} fill={color} opacity={0.25} />
    <path d="M0,0 C-8,-14 -22,-26 -22,-42 A22,22 0 1 1 22,-42 C22,-26 8,-14 0,0Z" fill={color} stroke="#000" strokeWidth={4} />
    <circle cx={0} cy={-42} r={8} fill="#000" />
    <g transform={`translate(${left ? -36 : 36},-62)`}>
      <rect x={left ? -124 : 0} y={-26} width={124} height={46} rx={12} fill="#fff" stroke="#000" strokeWidth={4} />
      <text x={left ? -62 : 62} y={7} textAnchor="middle" fontSize={26} fontWeight={700} style={{ fontFamily: FONT }}>{label}</text>
    </g>
  </g>
);

export const AStarIntro: React.FC<{ silent?: boolean }> = ({ silent }) => {
  loadFonts();
  const t = useCurrentFrame() / FPS;

  // how many points are checked (closed) at this moment
  let k = 0;
  { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (C_.ct[m] <= t) lo = m + 1; else hi = m; } k = lo; }

  const { settled, hot } = useMemo(() => {
    let settled = "", hot = "";
    for (let i = 1; i < k; i++) {
      const [u, p] = C_.order[i];
      if (p < 0) continue;
      if (t - C_.ct[i] < 0.35) hot += seg(p, u); else settled += seg(p, u);
    }
    return { settled, hot };
  }, [k, t]);
  const glowAll = settled + hot;

  const mapIn = eo(prog(t, T.mapIn, T.mapIn + 0.8));
  const zoom = 1.07 - 0.07 * eio(prog(t, 0, T.end));
  const pinS = eb(prog(t, T.pinS, T.pinS + 0.45)), pinG = eb(prog(t, T.pinG, T.pinG + 0.45));
  const pp = eio(prog(t, T.p0, T.p1));
  const head = headAt(pp);
  const cur = k > 0 && k < N ? P[C_.order[k - 1][0]] : null;
  const breathe = t > T.p1 ? 0.85 + 0.15 * Math.sin((t - T.p1) * 3) : 1;
  const ring = t > T.goal && t < T.goal + 1.6 ? (t - T.goal) / 1.6 : -1;

  return (
    <AbsoluteFill style={{ background: COL.bg }}>
      {!silent && <Audio src={staticFile("dt_astar2/intro_sfx.wav")} volume={1} />}
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <filter id="bigGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={26} /></filter>
            <filter id="halo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={5} /></filter>
            <filter id="pathGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={10} /></filter>
          </defs>
          <g opacity={mapIn}>
            {/* water, parks, buildings */}
            <path d={RIVER} fill={COL.water} />
            <ellipse cx={C_.lake[0]} cy={C_.lake[1]} rx={C_.lake[2] - 6} ry={C_.lake[3] - 6} fill={COL.water} />
            {C_.parks.map(([cx, cy, a, b, r], i) => (
              <ellipse key={i} cx={cx} cy={cy} rx={a - 4} ry={b - 4} transform={`rotate(${(r * 180) / Math.PI},${cx},${cy})`} fill={COL.park} />
            ))}
            {TREES.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={q[2]} fill="#14301C" />)}
            <path d={BLD_ALL} fill={COL.bld} />
            {/* buildings light up when the search reaches them */}
            {litGroups.map((g, i) => g.d && t > g.t ? <path key={i} d={g.d} fill={COL.bldLit} opacity={0.75 * eo(prog(t, g.t, g.t + 0.6))} /> : null)}
            {/* roads */}
            <path d={ROADS} stroke={COL.road} strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d={AVENUES} stroke={COL.avenue} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            {BRIDGES.map((e, i) => <path key={i} d={seg(e[0], e[1])} stroke="#6B747A" strokeWidth={7} fill="none" strokeLinecap="butt" />)}
          </g>

          {/* the search: every checked road glows and lights the map around it */}
          {k > 1 && <g style={{ mixBlendMode: "screen" }}>
            <path d={glowAll} stroke={COL.glow} strokeWidth={16} fill="none" strokeLinecap="round" filter="url(#bigGlow)" opacity={0.32 * breathe} />
            <path d={glowAll} stroke={COL.glow} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#halo)" opacity={0.75} />
            <path d={settled} stroke={COL.core} strokeWidth={2} fill="none" strokeLinecap="round" />
            <path d={hot} stroke={COL.hot} strokeWidth={3.2} fill="none" strokeLinecap="round" />
          </g>}
          {cur && t < T.s1 && <circle cx={cur[0]} cy={cur[1]} r={7} fill="#fff" />}

          {/* shortest path: drawn from START to GOAL */}
          {pp > 0 && <g>
            <path d={PATH_D} stroke="#FFFFFF" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#pathGlow)" opacity={0.7} strokeDasharray={`${pp * TOTAL} ${TOTAL + 10}`} />
            <path d={PATH_D} stroke="#000" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${pp * TOTAL} ${TOTAL + 10}`} />
            <path d={PATH_D} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${pp * TOTAL} ${TOTAL + 10}`} />
            {pp < 1 && <circle cx={head[0]} cy={head[1]} r={12} fill="#fff" stroke="#000" strokeWidth={4} />}
          </g>}

          {ring >= 0 && <circle cx={GPt[0]} cy={GPt[1] - 42} r={24 + ring * 110} fill="none" stroke={COL.glow} strokeWidth={6} opacity={1 - ring} />}
          <Pin x={SPt[0]} y={SPt[1]} s={pinS} color="#FFFFFF" label="START" />
          <Pin x={GPt[0]} y={GPt[1]} s={pinG} color="#FF4D2E" label="GOAL" left />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
