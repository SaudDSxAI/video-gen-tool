import React from "react";
import { AbsoluteFill, useCurrentFrame, delayRender, continueRender, staticFile, Audio } from "remotion";
import plan from "../../public/dt_reg3/plan.json";

export const REG3_TOTAL = Math.ceil((plan as any).TOTAL * 30);

const BG = "#17181A", INK = "#F2F0E8", G = "#9BE15D", B = "#5CC2FF", R = "#FF5C5C", M = "#716F67", CARD = "#1E1F22";
const FONT = "PoppinsReg3";
type Tok = { clip: string; w: string; t0: number; t1: number };
const TOK: Tok[] = (plan as any).tokens;
const CLIPS: { id: string; start: number; dur: number }[] = (plan as any).clips;
const VOICE_END: number = (plan as any).voice_end;

const nrm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const c = cl(x); return c * c * (3 - 2 * c); };
const win = (t: number, a: number, d: number) => sm((t - a) / d);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const back = (x: number) => { const c = cl(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2); };
const cs = (id: string) => CLIPS.find((c) => c.id === id)!.start;
const ce = (id: string) => { const c = CLIPS.find((x) => x.id === id)!; return c.start + c.dur; };
// start time of the nth spoken occurrence of a word in a clip. Pictures lead the voice by 0.12 s.
const at = (id: string, word: string, nth = 0, lead = 0.12) => {
  const w = nrm(word); let k = 0;
  for (const t of TOK) if (t.clip === id && nrm(t.w) === w) { if (k === nth) return Math.max(cs(id), t.t0 - lead); k++; }
  return cs(id) + 0.6;
};

function rng(seed: number) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function polyfit(xs: number[], ys: number[], deg: number) {
  const n = deg + 1; const A: number[][] = Array.from({ length: n }, () => Array(n + 1).fill(0));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = xs.reduce((s, x) => s + Math.pow(x, i + j), 0); A[i][n] = xs.reduce((s, x, k) => s + Math.pow(x, i) * ys[k], 0); }
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } }
  const co = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * co[j]; co[i] = s / A[i][i]; }
  return (x: number) => co.reduce((s, c, i) => s + c * Math.pow(x, i), 0);
}

// ---------- shared pieces ----------
const fx = (x: number) => 170 + x * 780;
const mkFy = (yb: number, yt: number) => (y: number) => yb - 30 - y * (yb - yt - 60);

const Draw: React.FC<{ d: string; p: number; color: string; w?: number; dash?: string }> = ({ d, p, color, w = 14, dash }) =>
  p <= 0.001 ? null : dash ? <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={dash} opacity={cl(p * 3)} />
  : <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} />;

const Axes: React.FC<{ t: number; a: number; yb: number; yt: number; xl?: string; yl?: string; xlAt?: number; ylAt?: number }> = ({ t, a, yb, yt, xl, yl, xlAt, ylAt }) => {
  const p = win(t, a, 0.7);
  return (
    <g>
      <line x1={130} y1={yb} x2={130 + 830 * p} y2={yb} stroke={M} strokeWidth={6} strokeLinecap="round" />
      <line x1={130} y1={yb} x2={130} y2={yb - (yb - yt) * p} stroke={M} strokeWidth={6} strokeLinecap="round" />
      {xl && <text x={960} y={yb + 56} fontSize={36} fontWeight={600} fill={M} textAnchor="end" opacity={win(t, xlAt ?? a, 0.4)}>{xl}</text>}
      {yl && <text x={130} y={yt - 24} fontSize={36} fontWeight={600} fill={M} opacity={win(t, ylAt ?? a, 0.4)}>{yl}</text>}
    </g>
  );
};

const Dots: React.FC<{ pts: number[][]; t: number; start: number; gap: number; r?: number; color: string; fy: (y: number) => number }> = ({ pts, t, start, gap, r = 22, color, fy }) => (
  <g>{pts.map(([x, y], i) => { const p = back((t - (start + i * gap)) / 0.35); return p <= 0 ? null : <circle key={i} cx={fx(x)} cy={fy(y)} r={r * p} fill={color} />; })}</g>
);

const Pill: React.FC<{ t: number; a: number; x: number; y: number; w: number; h?: number; fill?: string; children: React.ReactNode }> = ({ t, a, x, y, w, h = 96, fill = CARD, children }) => {
  const p = back((t - a) / 0.4);
  if (p <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${p})`} opacity={cl(p * 2)}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={fill} />
      {children}
    </g>
  );
};

const Head: React.FC<{ id: string; t: number; tag: string; title: string }> = ({ id, t, tag, title }) => {
  const a = cs(id);
  const fs = Math.min(84, 880 / (title.length * 0.6));
  return (
    <g>
      <text x={540} y={230} fontSize={40} fontWeight={600} fill={M} textAnchor="middle" letterSpacing={6} opacity={win(t, a, 0.4)}>{tag}</text>
      <text x={540} y={332} fontSize={fs} fontWeight={700} fill={INK} textAnchor="middle" opacity={win(t, a + 0.1, 0.4)} transform={`translate(0,${(1 - win(t, a + 0.1, 0.4)) * 18})`}>{title}</text>
    </g>
  );
};

const Scene: React.FC<{ id: string; t: number; last?: boolean; children: React.ReactNode }> = ({ id, t, last, children }) => {
  const a = win(t, cs(id) - 0.2, 0.3);
  const o = last ? 1 : 1 - win(t, ce(id) + 0.05, 0.3);
  const v = Math.min(a, o);
  return v <= 0 ? null : <g opacity={v}>{children}</g>;
};

// formula pieces
const Eq: React.FC<{ t: number; mA: number; bA: number }> = ({ t, mA, bA }) => {
  const mp = 1 + 0.25 * Math.sin(cl((t - mA) / 0.8) * Math.PI), bp = 1 + 0.25 * Math.sin(cl((t - bA) / 0.8) * Math.PI);
  return (
    <text x={0} y={20} fontSize={56} fontWeight={700} fill={INK} textAnchor="middle">
      y = <tspan fill={G} fontSize={56 * mp}>m</tspan>x + <tspan fill={B} fontSize={56 * bp}>b</tspan>
    </text>
  );
};

// ---------- captions ----------
type Chunk = { start: number; end: number; text: string };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  for (const c of CLIPS) {
    const ts = TOK.filter((x) => x.clip === c.id);
    let cur: Tok[] = [];
    const flush = () => { if (cur.length) { out.push({ start: cur[0].t0, end: 0, text: cur.map((w) => w.w).join(" ").replace(/[.,]$/, "") }); (out[out.length - 1] as any).lastEnd = Math.max(cur[cur.length - 1].t1, cur[cur.length - 1].t0 + 0.35); cur = []; } };
    for (const w of ts) {
      const next = [...cur, w].map((x) => x.w).join(" ");
      if (cur.length && (cur.length >= 5 || next.length > 26)) flush();
      cur.push(w);
      if (/[.?!]$/.test(w.w)) flush();
    }
    flush();
  }
  for (let i = 0; i < out.length; i++) {
    const nx = out[i + 1];
    const le = (out[i] as any).lastEnd as number;
    out[i].end = nx && nx.start - le < 0.45 ? nx.start : le + 0.15;
  }
  return out;
})();

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const w = Math.min(900, c.text.length * 28 + 84);
  return (
    <g>
      <rect x={540 - w / 2} y={1345 - 56} width={w} height={90} rx={45} fill={CARD} />
      <text x={540} y={1345 + 10} fontSize={48} fontWeight={600} fill={INK} textAnchor="middle">{c.text}</text>
    </g>
  );
};

// ---------- scene data ----------
const rnd = rng(7);
const linPts = Array.from({ length: 9 }, (_, i) => { const x = (i + 0.5) / 9.2; return [x, Math.min(0.97, Math.max(0.05, 0.12 + 0.74 * x + (rnd() - 0.5) * 0.16))]; });
const linFit = polyfit(linPts.map((p) => p[0]), linPts.map((p) => p[1]), 1);
const rnd3 = rng(21);
const curvePts = Array.from({ length: 10 }, (_, i) => { const x = (i + 0.4) / 10.2; const y = 0.1 + 0.82 * (1 - Math.exp(-3.4 * x)) / (1 - Math.exp(-3.4)) + (rnd3() - 0.5) * 0.1; return [x, Math.min(0.97, Math.max(0.04, y))]; });
const linFit3 = polyfit(curvePts.map((p) => p[0]), curvePts.map((p) => p[1]), 1);
const quadFit3 = polyfit(curvePts.map((p) => p[0]), curvePts.map((p) => p[1]), 2);
const rnd4 = rng(5);
const ovPts = Array.from({ length: 9 }, (_, i) => { const x = (i + 0.5) / 9.3; const y = 0.2 + 0.6 * Math.sin(x * 2.4) + (rnd4() - 0.5) * 0.3; return [x, Math.min(0.95, Math.max(0.05, y))]; });
const ovSmooth = polyfit(ovPts.map((p) => p[0]), ovPts.map((p) => p[1]), 2);
const rnd6 = rng(3);
const logPts = Array.from({ length: 14 }, (_, i) => { const x = (i + 0.5) / 14.2; const yes = rnd6() < 1 / (1 + Math.exp(-9 * (x - 0.5))); return [x, yes ? 1 : 0]; });
const sig = (x: number) => 1 / (1 + Math.exp(-11 * (x - 0.5)));
const rnd7 = rng(11);
const STEP_X = [0.3, 0.56, 0.8], STEP_V = [0.25, 0.72, 0.42, 0.86];
const stepTrue = (x: number) => (x < STEP_X[0] ? STEP_V[0] : x < STEP_X[1] ? STEP_V[1] : x < STEP_X[2] ? STEP_V[2] : STEP_V[3]);
const treePts = Array.from({ length: 22 }, (_, i) => { const x = (i + 0.5) / 22.2; return [x, Math.min(0.97, Math.max(0.03, stepTrue(x) + (rnd7() - 0.5) * 0.2))]; });
const fitTree = (pts: number[][], splits: number[]) => { const edges = [0, ...splits, 1]; return edges.slice(0, -1).map((e, k) => { const ys = pts.filter((p) => p[0] >= e && p[0] < edges[k + 1]).map((p) => p[1]); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 0.5; }); };
const treeEval = (splits: number[], vals: number[], x: number) => { let k = 0; while (k < splits.length && x >= splits[k]) k++; return vals[k]; };
const polyPath = (f: (x: number) => number, fy: (y: number) => number, n = 60, x0 = 0.02, x1 = 0.99) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return `${i ? "L" : "M"}${fx(x).toFixed(1)} ${fy(f(x)).toFixed(1)}`; }).join(" ");
const stepPath = (splits: number[], vals: number[], fy: (y: number) => number) => { const edges = [0.02, ...splits, 0.99]; return vals.map((v, k) => `${k ? "L" : "M"}${fx(edges[k]).toFixed(1)} ${fy(v).toFixed(1)} L${fx(edges[k + 1]).toFixed(1)} ${fy(v).toFixed(1)}`).join(" "); };
const crPath = (pts: number[][], fy: (y: number) => number) => {
  const P = pts.map(([x, y]) => [fx(x), fy(y)]); let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < P.length - 1; i++) { const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 4} ${p1[1] + (p2[1] - p0[1]) / 4} ${p2[0] - (p3[0] - p1[0]) / 4} ${p2[1] - (p3[1] - p1[1]) / 4} ${p2[0]} ${p2[1]}`; }
  return d;
};
const FEAT = (() => { const r = rng(9); return Array.from({ length: 50 }, (_, i) => (i === 7 ? 1 : i === 23 ? 0.78 : i === 41 ? 0.6 : 0.04 + r() * 0.09)); })();
const BIG = new Set([7, 23, 41]);

// ---------- scenes ----------
const S1: React.FC<{ t: number }> = ({ t }) => {
  const id = "p1", yb = 1090, yt = 470, fy = mkFy(yb, yt);
  const lineP = win(t, at(id, "draws"), at(id, "best", 0, -0.2) - at(id, "draws"));
  const gx = 0.72, gy = linFit(gx), gp = win(t, at(id, "Know"), 1.2);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="LINEAR REGRESSION" title="Predict a house price" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} xl="size" yl="price" xlAt={at(id, "size")} ylAt={at(id, "sold")} />
      <Dots pts={linPts} t={t} start={at(id, "size")} gap={0.3} color={B} fy={fy} />
      <Draw d={polyPath(linFit, fy, 20, 0.03, 0.98)} p={lineP} color={G} />
      <g opacity={gp > 0 ? 1 : 0}>
        <Draw d={`M${fx(gx)} ${yb} L${fx(gx)} ${fy(gy)}`} p={win(t, at(id, "Know"), 0.6)} color={R} w={6} dash="4 16" />
        <Draw d={`M${fx(gx)} ${fy(gy)} L130 ${fy(gy)}`} p={win(t, at(id, "Know") + 0.6, 0.6)} color={R} w={6} dash="4 16" />
        <circle cx={fx(gx)} cy={fy(gy)} r={26 * back((t - at(id, "Know") - 0.5) / 0.35)} fill="none" stroke={R} strokeWidth={9} />
        <text x={fx(gx)} y={yb - 24 - 0} fontSize={34} fontWeight={600} fill={R} textAnchor="middle" opacity={win(t, at(id, "Know"), 0.4)} dy={-60}>new house</text>
      </g>
      <Pill t={t} a={at(id, "equals")} x={540} y={1190} w={560}><Eq t={t} mA={at(id, "m")} bA={at(id, "b")} /></Pill>
    </Scene>
  );
};

const S2: React.FC<{ t: number }> = ({ t }) => {
  const id = "p2";
  const rows = [{ n: "size", c: G, w: 0.85, a: cs(id) + 0.3 }, { n: "bedrooms", c: B, w: 0.5, a: at(id, "Bedrooms") }, { n: "age", c: R, w: 0.3, a: at(id, "age") }];
  const wA = at(id, "weight");
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="MULTIPLE LINEAR" title="More inputs, more weights" />
      <text x={735} y={470} fontSize={36} fontWeight={600} fill={M} textAnchor="middle" opacity={win(t, wA, 0.4)}>weight</text>
      {rows.map((r, i) => {
        const y = 580 + i * 170, p = back((t - r.a) / 0.4), bp = win(t, wA + i * 0.25, 0.7);
        return (
          <g key={i}>
            {p > 0 && <g transform={`translate(0,${y}) scale(${p})`} style={{ transformOrigin: "310px 0px" }} opacity={cl(p * 2)}>
              <rect x={130} y={-50} width={360} height={100} rx={50} fill={CARD} />
              <circle cx={190} cy={0} r={18} fill={r.c} />
              <text x={226} y={14} fontSize={44} fontWeight={600} fill={INK}>{r.n}</text>
            </g>}
            <rect x={540} y={y - 20} width={390} height={40} rx={20} fill={CARD} opacity={win(t, wA, 0.4)} />
            <rect x={540} y={y - 20} width={Math.max(0.01, 390 * r.w * bp)} height={40} rx={20} fill={r.c} />
          </g>
        );
      })}
      <Pill t={t} a={at(id, "plane", 0, 0.3)} x={540} y={1130} w={860} h={110}>
        <text x={0} y={16} fontSize={42} fontWeight={700} fill={INK} textAnchor="middle">price = <tspan fill={G}>w₁</tspan> size + <tspan fill={B}>w₂</tspan> beds + <tspan fill={R}>w₃</tspan> age + b</text>
      </Pill>
    </Scene>
  );
};

const S3: React.FC<{ t: number }> = ({ t }) => {
  const id = "p3", yb = 1090, yt = 470, fy = mkFy(yb, yt);
  const missA = at(id, "misses"), addA = at(id, "add");
  const lineOp = 1 - win(t, addA + 0.1, 0.5);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="POLYNOMIAL" title="When the pattern bends" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} xl="size" yl="price" />
      <Dots pts={curvePts} t={t} start={cs(id) + 0.5} gap={0.22} color={B} fy={fy} />
      <g opacity={lineOp}>
        <Draw d={polyPath(linFit3, fy, 20, 0.03, 0.98)} p={win(t, at(id, "straight", 1), 1.0)} color={R} />
        {curvePts.map(([x, y], i) => <line key={i} x1={fx(x)} x2={fx(x)} y1={fy(y)} y2={fy(linFit3(x))} stroke={R} strokeWidth={5} strokeLinecap="round" opacity={win(t, missA + i * 0.05, 0.3) * 0.9} />)}
      </g>
      <Pill t={t} a={at(id, "squared")} x={540} y={1190} w={620}><text x={0} y={18} fontSize={50} fontWeight={700} fill={INK} textAnchor="middle">y = a<tspan fill={G}>x²</tspan> + bx + c</text></Pill>
      <Draw d={polyPath(quadFit3, fy, 50, 0.02, 0.99)} p={win(t, at(id, "curve"), 1.4)} color={G} />
    </Scene>
  );
};

const S4: React.FC<{ t: number }> = ({ t }) => {
  const id = "p4", yb = 960, yt = 470, fy = mkFy(yb, yt);
  const wigA = at(id, "wiggles"), ridgeA = at(id, "Ridge"), punA = at(id, "punishes");
  const sh = win(t, punA, 1.2);
  const wts = [0.95, 0.7, 1.0, 0.8, 0.9];
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="RIDGE" title="Tame the wiggles" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} />
      <Dots pts={ovPts} t={t} start={cs(id) + 0.5} gap={0.2} color={B} fy={fy} />
      <g opacity={1 - win(t, ridgeA, 0.5)}><Draw d={crPath(ovPts, fy)} p={win(t, wigA, 1.5)} color={R} /></g>
      <g opacity={1 - win(t, ridgeA, 0.3)}><Pill t={t} a={at(id, "overfitting")} x={540} y={1030} w={380} h={80} fill={R}><text x={0} y={14} fontSize={42} fontWeight={700} fill={BG} textAnchor="middle">overfitting</text></Pill></g>
      <Draw d={polyPath(ovSmooth, fy, 50, 0.03, 0.98)} p={win(t, ridgeA, 1.2)} color={G} />
      <text x={130} y={1130} fontSize={36} fontWeight={600} fill={M} opacity={win(t, punA - 0.5, 0.4)}>weights</text>
      {wts.map((w, i) => { const h = 100 * w * (1 - 0.7 * sh); return <rect key={i} x={330 + i * 120} y={1260 - h} width={70} height={h} rx={12} fill={sh > 0.5 ? G : R} opacity={win(t, punA - 0.5, 0.4)} />; })}
      <line x1={310} x2={940} y1={1264} y2={1264} stroke={M} strokeWidth={4} strokeLinecap="round" opacity={win(t, punA - 0.5, 0.4)} />
    </Scene>
  );
};

const S5: React.FC<{ t: number }> = ({ t }) => {
  const id = "p5";
  const rA = at(id, "Ridge"), lA = at(id, "Lasso"), zA = at(id, "zero");
  const rows = [
    { y: 600, name: "50 features", a: cs(id) + 0.2, f: (v: number, big: boolean) => v, c: (big: boolean) => (big ? G : B) },
    { y: 880, name: "Ridge", a: rA, f: (v: number) => Math.max(0.035, v * 0.7), c: (big: boolean) => (big ? G : B) },
    { y: 1160, name: "Lasso", a: lA, f: (v: number, big: boolean) => (big ? v * 0.92 : 0), c: (big: boolean) => (big ? G : B) },
  ];
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="LASSO" title="Drop the useless inputs" />
      {rows.map((r, ri) => {
        const rp = win(t, r.a, 0.5);
        return (
          <g key={ri} opacity={rp}>
            <text x={130} y={r.y - 190} fontSize={40} fontWeight={700} fill={ri === 0 ? M : INK}>{r.name}</text>
            <line x1={130} x2={950} y1={r.y} y2={r.y} stroke={M} strokeWidth={4} strokeLinecap="round" />
            {FEAT.map((v, i) => {
              const big = BIG.has(i), grow = win(t, r.a + i * 0.012, 0.6);
              const val = ri === 0 ? v : lerp(v, r.f(v, big), win(t, r.a + 0.1, 0.9));
              const h = Math.max(0, val * 170 * grow);
              const isZero = ri === 2 && !big;
              return <rect key={i} x={135 + i * 16.4} y={r.y - h - 3} width={11} height={h} rx={4} fill={isZero ? R : big ? G : B} opacity={isZero ? 1 - 0.0 : 1} />;
            })}
            {ri === 2 && <text x={950} y={r.y + 64} fontSize={36} fontWeight={600} fill={R} textAnchor="end" opacity={win(t, zA, 0.4)}>exactly zero</text>}
          </g>
        );
      })}
    </Scene>
  );
};

const S6: React.FC<{ t: number }> = ({ t }) => {
  const id = "p6", yb = 1090, yt = 520, fy = mkFy(yb, yt);
  const sA = at(id, "S"), pA = at(id, "probability");
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="LOGISTIC" title="Yes or no answers" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} />
      <g opacity={win(t, pA, 0.4)}>
        {[[0, "0"], [0.5, "0.5"], [1, "1"]].map(([v, l]) => <text key={String(l)} x={108} y={fy(v as number) + 12} fontSize={34} fontWeight={600} fill={M} textAnchor="end">{l}</text>)}
        <text x={130} y={yt - 24} fontSize={36} fontWeight={600} fill={M}>probability</text>
        <line x1={130} x2={960} y1={fy(0.5)} y2={fy(0.5)} stroke={M} strokeWidth={4} strokeDasharray="3 16" strokeLinecap="round" />
      </g>
      <Dots pts={logPts.filter((p) => p[1] === 0)} t={t} start={at(id, "yes")} gap={0.12} color={R} fy={fy} r={20} />
      <Dots pts={logPts.filter((p) => p[1] === 1)} t={t} start={at(id, "yes") + 0.1} gap={0.12} color={G} fy={fy} r={20} />
      <Pill t={t} a={at(id, "customer")} x={330} y={470} w={400} h={80}><text x={0} y={14} fontSize={36} fontWeight={600} fill={INK} textAnchor="middle">will they leave?</text></Pill>
      <Pill t={t} a={at(id, "spam")} x={760} y={470} w={300} h={80}><text x={0} y={14} fontSize={36} fontWeight={600} fill={INK} textAnchor="middle">spam?</text></Pill>
      <Draw d={polyPath(sig, fy, 60, 0.02, 0.99)} p={win(t, sA, at(id, "sigmoid", 0, -0.3) - sA)} color={INK} />
      <Pill t={t} a={at(id, "squeezes")} x={540} y={1215} w={640} h={90}><text x={0} y={16} fontSize={44} fontWeight={700} fill={INK} textAnchor="middle"><tspan fill={G}>m</tspan>x + <tspan fill={B}>b</tspan> → sigmoid → <tspan fill={G}>p</tspan></text></Pill>
    </Scene>
  );
};

const S7: React.FC<{ t: number }> = ({ t }) => {
  const id = "p7", yb = 1090, yt = 470, fy = mkFy(yb, yt);
  const sa = [at(id, "questions"), at(id, "again", 0), at(id, "again", 1)];
  const order = [1, 0, 2]; // first split in the middle
  const avgA = at(id, "average");
  const edges = [0.02, ...STEP_X, 0.99];
  const vals = fitTree(treePts, STEP_X);
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="DECISION TREE" title="Split, then average" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} xl="size" yl="price" />
      <Dots pts={treePts} t={t} start={cs(id) + 0.5} gap={0.1} color={B} fy={fy} r={19} />
      {order.map((si, k) => <Draw key={k} d={`M${fx(STEP_X[si])} ${yb} L${fx(STEP_X[si])} ${yt + 10}`} p={win(t, sa[k], 0.6)} color={INK} w={6} dash="4 16" />)}
      <Pill t={t} a={at(id, "bigger")} x={fx(STEP_X[1]) + 10} y={yt - 4} w={420} h={78} fill={CARD}><text x={0} y={14} fontSize={36} fontWeight={600} fill={INK} textAnchor="middle">bigger than this?</text></Pill>
      {vals.map((v, k) => <Draw key={k} d={`M${fx(edges[k])} ${fy(v)} L${fx(edges[k + 1])} ${fy(v)}`} p={win(t, avgA + k * 0.35, 0.5)} color={G} w={14} />)}
    </Scene>
  );
};

const FOREST = (() => { const r = rng(33); return Array.from({ length: 6 }, () => {
  const boot = Array.from({ length: treePts.length }, () => treePts[Math.floor(r() * treePts.length)]);
  const sp = STEP_X.map((s) => s + (r() - 0.5) * 0.14);
  return { sp, vals: fitTree(boot, sp) };
}); })();
const S8: React.FC<{ t: number }> = ({ t }) => {
  const id = "p8", yb = 1090, yt = 470, fy = mkFy(yb, yt);
  const gA = at(id, "grows"), aA = at(id, "averages");
  const avg = (x: number) => FOREST.reduce((s, f) => s + treeEval(f.sp, f.vals, x), 0) / FOREST.length;
  return (
    <Scene id={id} t={t}>
      <Head id={id} t={t} tag="RANDOM FOREST" title="Many trees, one answer" />
      <Axes t={t} a={cs(id) + 0.2} yb={yb} yt={yt} xl="size" yl="price" />
      <Dots pts={treePts} t={t} start={cs(id) + 0.4} gap={0.06} color={B} fy={fy} r={19} />
      {FOREST.map((f, i) => <Draw key={i} d={stepPath(f.sp, f.vals, fy)} p={win(t, gA + i * 0.3, 0.7)} color={R} w={6} />)}
      <Pill t={t} a={at(id, "jagged")} x={540} y={yt - 10} w={330} h={78}><text x={0} y={14} fontSize={36} fontWeight={600} fill={R} textAnchor="middle">each tree: jagged</text></Pill>
      <g opacity={1}><Draw d={polyPath(avg, fy, 80, 0.02, 0.99)} p={win(t, aA, 1.3)} color={G} w={16} /></g>
      <Pill t={t} a={at(id, "smooth")} x={540} y={1190} w={560} h={90}><text x={0} y={16} fontSize={44} fontWeight={700} fill={G} textAnchor="middle">the average: smooth</text></Pill>
    </Scene>
  );
};

const ROWS = [
  { n: "Linear", u: "a straight pattern", k: "straight", nth: 0 },
  { n: "Multiple linear", u: "several inputs", k: "Several", nth: 0 },
  { n: "Polynomial", u: "a curve", k: "curve", nth: 0 },
  { n: "Ridge", u: "overfitting", k: "Overfitting", nth: 0 },
  { n: "Lasso", u: "drop useless inputs", k: "lasso", nth: 0 },
  { n: "Logistic", u: "yes or no", k: "Yes", nth: 0 },
  { n: "Decision tree", u: "blocky data", k: "Blocky", nth: 0 },
  { n: "Random forest", u: "steadier tree", k: "forest", nth: 0 },
];
const S9: React.FC<{ t: number }> = ({ t }) => {
  const id = "p9";
  return (
    <Scene id={id} t={t} last>
      <Head id={id} t={t} tag="THE CHEAT SHEET" title="Which one do you pick?" />
      {ROWS.map((r, i) => {
        const a = at(id, r.k, r.nth), p = back((t - a) / 0.4), y = 450 + i * 98;
        return p <= 0 ? null : (
          <g key={i} transform={`translate(0,${y})`} opacity={cl(p * 2)}>
            <rect x={110} y={-43} width={860} height={86} rx={43} fill={CARD} />
            <circle cx={170} cy={0} r={16} fill={G} transform={`scale(${p})`} style={{ transformOrigin: "170px 0px" }} />
            <text x={210} y={14} fontSize={40} fontWeight={700} fill={INK}>{r.n}</text>
            <text x={940} y={13} fontSize={36} fontWeight={600} fill={M} textAnchor="end">{r.u}</text>
          </g>
        );
      })}
      <g opacity={win(t, at(id, "Start"), 0.5)} transform={`translate(0,${(1 - win(t, at(id, "Start"), 0.5)) * 20})`}>
        <text x={540} y={1262} fontSize={72} fontWeight={800} fill={INK} textAnchor="middle">Start simple</text>
        <rect x={340} y={1274} width={400 * win(t, at(id, "Start") + 0.2, 0.6)} height={10} rx={5} fill={G} />
      </g>
    </Scene>
  );
};

export const Reg3Main: React.FC = () => {
  const [h] = React.useState(() => delayRender("fonts-reg3"));
  React.useEffect(() => {
    const f = (file: string, weight: string) => new FontFace(FONT, `url(${staticFile(`dt_tokens/fonts/${file}`)}) format("woff2")`, { weight });
    Promise.all([f("poppins-latin-600-normal.woff2", "600"), f("poppins-latin-700-normal.woff2", "700"), f("poppins-latin-800-normal.woff2", "800")].map((x) => x.load()))
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); }).catch(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame();
  const t = frame / 30;
  return (
    <AbsoluteFill style={{ background: BG, fontFamily: FONT }}>
      <Audio src={staticFile("dt_reg3/voice.wav")} />
      <Audio src={staticFile("dt_tokens/music_glass_horizon.mp3")} volume={(f) => 0.045 * Math.min(1, f / 45) * Math.min(1, (REG3_TOTAL - f) / 90)} />
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ fontFamily: FONT }}>
        <S1 t={t} /><S2 t={t} /><S3 t={t} /><S4 t={t} /><S5 t={t} /><S6 t={t} /><S7 t={t} /><S8 t={t} /><S9 t={t} />
        <Captions t={t} />
      </svg>
    </AbsoluteFill>
  );
};
