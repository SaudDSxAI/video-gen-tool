import React from "react";
import { Easing } from "remotion";
import city from "../../public/dt_astar2/city.json";
import { FONT } from "../dt_astar/fonts";

export const W = 1080, H = 1920, FPS = 30;
export type City = {
  pts: number[][]; edges: number[][]; S: number; G: number; order: number[][]; dord: number[][]; path: number[];
  buildings: (number[] | number)[][]; riverTop: number[][]; riverBot: number[][];
  parks: number[][]; lake: number[]; ct: number[]; T: Record<string, number>; routes: number[][]; cost: number;
  nAstar: number; nDijkstra: number; nMap: number;
};
export const CT = city as unknown as City;
export const P = CT.pts;
export const N = CT.order.length;
export const SPt = P[CT.S], GPt = P[CT.G];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
export const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
export const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

export const COL = {
  bg: "#07090A", road: "#3A4044", avenue: "#565E63", bld: "#15191B", bldLit: "#1F4D33",
  park: "#0C1A10", water: "#0B1824", glow: "#2BFF88", core: "#8DFFC0", hot: "#F2FFF6",
  g: "#4D9BFF", h: "#FF8A2A", red: "#FF4D2E", white: "#FFFFFF", ink: "#000000", dij: "#4DB8FF", gold: "#FFD23F",
};
export const FF: React.CSSProperties = { fontFamily: FONT };

export const seg = (a: number, b: number) => `M${P[a][0]},${P[a][1]}L${P[b][0]},${P[b][1]}`;
export const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// adjacency
export const ADJ: number[][] = Array.from({ length: P.length }, () => []);
CT.edges.forEach(([a, b]) => { ADJ[a].push(b); ADJ[b].push(a); });

const ROADS = CT.edges.filter((e) => e[2] === 0).map((e) => seg(e[0], e[1])).join("");
const AVENUES = CT.edges.filter((e) => e[2] === 1).map((e) => seg(e[0], e[1])).join("");
export const BRIDGES = CT.edges.filter((e) => e[2] === 2);
const poly = (b: (number[] | number)[]) => "M" + (b.slice(0, 4) as number[][]).map((q) => `${q[0]},${q[1]}`).join("L") + "Z";
const BLD_ALL = CT.buildings.map(poly).join("");
const RIVER = "M" + CT.riverTop.map((p) => `${p[0]},${p[1]}`).join("L") + "L" + [...CT.riverBot].reverse().map((p) => `${p[0]},${p[1]}`).join("L") + "Z";
const TREES: number[][] = [];
{
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  CT.parks.forEach(([cx, cy, a, b, r]) => {
    for (let i = 0; i < 70; i++) {
      const ang = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.85;
      const u = Math.cos(ang) * rr * a, v = Math.sin(ang) * rr * b;
      TREES.push([cx + u * Math.cos(r) - v * Math.sin(r), cy + u * Math.sin(r) + v * Math.cos(r), 3 + rnd() * 4]);
    }
  });
}
// lit building groups (by Astar closing index)
export const LIT_GROUPS = 48;
export const litGroups: { k: number; d: string }[] = Array.from({ length: LIT_GROUPS }, (_, i) => ({ k: Math.floor((i / LIT_GROUPS) * N), d: "" }));
CT.buildings.forEach((b) => {
  const li = b[4] as number;
  if (li < 0) return;
  litGroups[Math.min(LIT_GROUPS - 1, Math.floor((li / N) * LIT_GROUPS))].d += poly(b);
});

/** The static city: water, parks, buildings, roads. */
export const CityBase: React.FC<{ litK?: number; opacity?: number; litOp?: number }> = ({ litK = 0, opacity = 1, litOp = 0.7 }) => (
  <g opacity={opacity}>
    <path d={RIVER} fill={COL.water} />
    <ellipse cx={CT.lake[0]} cy={CT.lake[1]} rx={CT.lake[2] - 6} ry={CT.lake[3] - 6} fill={COL.water} />
    {CT.parks.map(([cx, cy, a, b, r], i) => (
      <ellipse key={i} cx={cx} cy={cy} rx={a - 4} ry={b - 4} transform={`rotate(${(r * 180) / Math.PI},${cx},${cy})`} fill={COL.park} />
    ))}
    {TREES.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={q[2]} fill="#14301C" />)}
    <path d={BLD_ALL} fill={COL.bld} />
    {litK > 0 && litGroups.map((g, i) => g.d && litK > g.k ? <path key={i} d={g.d} fill={COL.bldLit} opacity={litOp} /> : null)}
    <path d={ROADS} stroke={COL.road} strokeWidth={1.4} fill="none" strokeLinecap="round" />
    <path d={AVENUES} stroke={COL.avenue} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    {BRIDGES.map((e, i) => <path key={i} d={seg(e[0], e[1])} stroke="#6B747A" strokeWidth={7} fill="none" />)}
  </g>
);

/** Glowing search network (order = [node,parent][]), first k entries. */
export const SearchGlow: React.FC<{ order: number[][]; k: number; color: string; core: string; hotN?: number; opacity?: number; breathe?: number }> = ({ order, k, color, core, hotN = 0, opacity = 1, breathe = 1 }) => {
  let settled = "", hot = "";
  for (let i = 1; i < k; i++) {
    const [u, p] = order[i];
    if (p < 0) continue;
    if (i >= k - hotN) hot += seg(p, u); else settled += seg(p, u);
  }
  const all = settled + hot;
  if (!all) return null;
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={opacity}>
      <path d={all} stroke={color} strokeWidth={16} fill="none" strokeLinecap="round" filter="url(#bigGlow)" opacity={0.32 * breathe} />
      <path d={all} stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" filter="url(#halo)" opacity={0.75} />
      <path d={settled} stroke={core} strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d={hot} stroke={COL.hot} strokeWidth={3.2} fill="none" strokeLinecap="round" />
    </g>
  );
};

export const GlowDefs: React.FC = () => (
  <defs>
    <filter id="bigGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={26} /></filter>
    <filter id="halo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation={5} /></filter>
    <filter id="pathGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={10} /></filter>
  </defs>
);

// path geometry (A* shortest path)
export const PP = CT.path.map((i) => P[i]);
export const CUM = [0];
for (let i = 1; i < PP.length; i++) CUM.push(CUM[i - 1] + dist(PP[i], PP[i - 1]));
export const TOTAL = CUM[CUM.length - 1];
export const PATH_D = "M" + PP.map((p) => `${p[0]},${p[1]}`).join("L");
export const pathHead = (arr: number[][], cum: number[], tot: number, p: number) => {
  const L = p * tot;
  for (let i = 1; i < arr.length; i++) if (cum[i] >= L) { const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [arr[i - 1][0] + (arr[i][0] - arr[i - 1][0]) * f, arr[i - 1][1] + (arr[i][1] - arr[i - 1][1]) * f]; }
  return arr[arr.length - 1];
};

export const Pin: React.FC<{ x: number; y: number; s: number; color: string; label: string; left?: boolean; k?: number }> = ({ x, y, s, color, label, left, k = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${Math.max(0.0001, s * k)})`}>
    <circle r={30} fill={color} opacity={0.25} />
    <path d="M0,0 C-8,-14 -22,-26 -22,-42 A22,22 0 1 1 22,-42 C22,-26 8,-14 0,0Z" fill={color} stroke="#000" strokeWidth={4} />
    <circle cx={0} cy={-42} r={8} fill="#000" />
    <g transform={`translate(${left ? -36 : 36},-62)`}>
      <rect x={left ? -124 : 0} y={-26} width={124} height={46} rx={12} fill="#fff" stroke="#000" strokeWidth={4} />
      <text x={left ? -62 : 62} y={7} textAnchor="middle" fontSize={26} fontWeight={700} style={FF}>{label}</text>
    </g>
  </g>
);
