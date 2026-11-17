import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { AStarIntro } from "../dt_astar2/Intro";
import { loadFonts } from "../dt_astar/fonts";
import plan from "../../public/dt_astar3/plan3.json";
import small from "../../public/dt_astar3/small.json";
import { W, H, FPS, COL, FF, clamp, prog, eio, eo, eb } from "../dt_astar2/Map";

type Plan = { SS: number[][][]; ST: number[]; DU: number[]; END: number; TOTAL: number; caps: string[][]; W: number[][]; E: Record<string, number>; routes: [string, number][]; R1: number[]; R2: number[]; R3: number[] };
const PL = plan as unknown as Plan;
const E = PL.E, ST = PL.ST, DU = PL.DU;
export const MAIN3_TOTAL = Math.round(PL.TOTAL * FPS);
const sT = (l: number, k: number) => PL.SS[l][k][0];
const sE = (l: number, k: number) => PL.SS[l][k][1];

/* ------------------------------------------------------------------ graph */
const SM = small as unknown as Record<string, number[]>;
const SEQ = ["S", "A", "B", "C", "G"];
const NODES = ["S", "A", "B", "C", "D", "G"];
const NAME: Record<string, string> = { S: "Home", A: "Shop", B: "Park", C: "Bank", D: "Mall", G: "School" };
const HV: Record<string, number> = { S: 10, A: 7, B: 8, C: 5, D: 4, G: 0 };
const EDG: [string, string, number][] = [["S", "A", 4], ["S", "B", 3], ["A", "C", 5], ["B", "C", 4], ["A", "D", 9], ["B", "D", 6], ["C", "G", 6], ["D", "G", 5]];
const pos = (n: string): [number, number] => [540 + (SM[n][0] - 0.6) * 190, 300 - SM[n][1] * 88];
const CHIP_OFF: Record<string, number[]> = { S: [0, 71], A: [30, -90], B: [90, 69], C: [-193, -33], D: [-13, -98], G: [214, 0] };
const ROUTE_COLORS = ["#FFD23F", "#FF8A2A", "#FF6B8B", "#B58CFF", "#4DB8FF", "#7CFFB2", "#FF4D2E", "#FFFFFF"];
const EDGE_T: Record<string, number> = { SA: E.edgesSAB, SB: E.edgesSAB, AC: E.edgesACD, AD: E.edgesACD, BC: E.cmpC, BD: E.edgeBD, CG: E.Gfound, DG: 1e9 };

type NS = { st: "unseen" | "open" | "cur" | "done" | "never"; found: boolean; full: boolean; g?: number; f?: number; from?: string; old?: number; oldT?: number };
const nodeState = (n: string, t: number): NS => {
  const stOf = (found: number, pick: number, done: number): NS["st"] => (t >= done ? "done" : t >= pick ? "cur" : t >= found ? "open" : "unseen");
  switch (n) {
    case "S": return { st: t >= E.Sdone ? "done" : t >= E.pickS ? "cur" : "open", found: true, full: t >= E.pickS, g: 0, f: 10 };
    case "A": return { st: stOf(E.foundAB, E.pickA, E.Adone), found: t >= E.foundAB, full: t >= E.chipsAB, g: 4, f: 11, from: t >= E.fromS ? "S" : undefined };
    case "B": return { st: stOf(E.foundAB, E.pickB, E.Bdone), found: t >= E.foundAB, full: t >= E.chipsAB, g: 3, f: 11, from: t >= E.fromS ? "S" : undefined };
    case "C": {
      const up = t >= E.updC;
      return { st: stOf(E.foundCD, E.pickC, E.Cdone), found: t >= E.foundCD, full: t >= E.chipsCD, g: up ? 7 : 9, f: up ? 12 : 14, from: t >= E.chipsCD + 0.6 ? (up ? "B" : "A") : undefined, old: up ? 14 : undefined, oldT: E.updC };
    }
    case "D": {
      const up = t >= E.updD;
      return { st: t >= E.Dnever ? "never" : stOf(E.foundCD, 1e9, 1e9), found: t >= E.foundCD, full: t >= E.chipsCD, g: up ? 9 : 13, f: up ? 13 : 17, from: t >= E.chipsCD + 0.6 ? (up ? "B" : "A") : undefined, old: up ? 17 : undefined, oldT: E.updD };
    }
    default: return { st: stOf(E.Gfound, E.pickG, E.Gdone), found: t >= E.Gfound, full: t >= E.Gfound, g: 13, f: 13, from: t >= E.Gfound + 0.6 ? "C" : undefined };
  }
};

/* ------------------------------------------------------------------ captions */
const CAP_ITEMS = (PL as unknown as { capItems: { a: number; b: number; text: string }[] }).capItems;

/* ------------------------------------------------------------------ ui bits */
const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; accent?: string }> = ({ style, children, accent = COL.glow }) => (
  <div style={{ position: "absolute", background: "#fff", border: "5px solid #000", borderRadius: 22, boxShadow: `7px 7px 0 ${accent}`, color: "#000", padding: "10px 22px", textAlign: "center", ...FF, ...style }}>{children}</div>
);
const Pill: React.FC<{ color: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ color, children, style }) => (
  <div style={{ position: "absolute", background: "#0D1113", border: `4px solid ${color}`, borderRadius: 14, boxShadow: `4px 4px 0 ${color}`, padding: "4px 14px", fontWeight: 700, fontSize: 32, color: "#fff", whiteSpace: "nowrap", ...FF, ...style }}>{children}</div>
);
const B = (c: string, s: string) => <span style={{ color: c }}>{s}</span>;
const G = COL.g, Hc = COL.h;
const routePts = (r: string) => r.split("").map((n) => pos(n).join(",")).join(" ");
const seg2 = (a: string, b: string, p: number) => { const [x1, y1] = pos(a), [x2, y2] = pos(b); return { x1, y1, x2: x1 + (x2 - x1) * p, y2: y1 + (y2 - y1) * p }; };
const polyLen = (pts: [number, number][]) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/* ------------------------------------------------------------------ stage */
const Stage: React.FC<{ t: number }> = ({ t }) => {
  const op = eo(prog(t, E.sm_in - 0.2, E.sm_in + 0.8));
  if (op <= 0.001) return null;
  const states: Record<string, NS> = {};
  NODES.forEach((n) => (states[n] = nodeState(n, t)));
  const nodeIn = (i: number) => eb(prog(t, E.sm_nodes + i * 0.14, E.sm_nodes + i * 0.14 + 0.45));
  const eIn = eo(prog(t, E.sm_edges, E.sm_edges + 0.7));
  const lensIn = Math.max(eo(prog(t, E.sm_lens, E.sm_lens + 0.5)), 0);
  const lensPop = t >= E.lens2 && t < E.lens2 + 0.7 ? 1 + 0.25 * Math.sin(Math.PI * prog(t, E.lens2, E.lens2 + 0.7)) : 1;
  const rulesOn = t >= E.rulesIn && t < E.stop + 1;
  const act = (a: number, d = 2.4) => t >= a && t < a + d;
  const rule1 = act(E.r1, 3.2) || PL.R1.some((a) => act(a, 3.2));
  const rule2 = act(E.r2, 2.6) || PL.R2.some((a) => act(a, 3.2));
  const rule3 = act(E.r3, 4.2) || PL.R3.some((a) => act(a, 8.2));
  const backOn = t >= E.pathStart;
  const runOn = t >= E.l_wait;
  const waiting = NODES.filter((n) => (states[n].st === "open" || states[n].st === "cur") && states[n].found && !(n === "S" && t >= E.Sdone)).sort((a, b) => (states[a].full ? states[a].f! : 99) - (states[b].full ? states[b].f! : 99));
  const done = NODES.filter((n) => states[n].st === "done");
  const tieSet: string[] = act(E.tie, 2.3) ? ["A", "B"] : act(E.tie2, 2.4) ? ["D", "G"] : [];
  const edgeParent = (a: string, b: string) => {
    const sa = states[a], sb = states[b];
    return (sb.found && sb.from === a && t >= EDGE_T[a + b]) || (sa.found && sa.from === b && t >= EDGE_T[a + b]);
  };
  const cOut = 1 - prog(t, E.concept_out - 0.5, E.concept_out);
  const placesOn = t >= E.places && t < E.places + 2.6;

  // top card text for the explaining chapters
  const topCard = (): [React.ReactNode, React.ReactNode, string, number] | null => {
    if (t >= E.titleA && t < E.defn) return [<>A-star</>, "", COL.gold, E.titleA];
    if (t >= E.defn && t < E.solveCard) return [<>finds the shortest path</>, "between any two points on a map", COL.gold, E.defn];
    if (t >= E.solveCard && t < E.c1_two) return [<>Let's solve a simple problem</>, t >= E.tags ? "from Home to School" : "", COL.gold, E.solveCard];
    if (t >= E.c1_two && t < E.c1_g) return [<>three terms to learn</>, t >= E.termsList ? <>{B(G, "g")} · {B(Hc, "h")} · f</> : "", COL.gold, E.c1_two];
    if (t >= E.c1_g && t < E.c2_h) return [<>{B(G, "g")} = distance travelled so far</>, "", G, E.c1_g];
    if (t >= E.c2_h && t < E.c2_form) return [<>{B(Hc, "h")} = guess of the distance left</>, "a straight line to the goal", Hc, E.c2_h];
    if (t >= E.c2_form && t < E.c2_form2) return [<>{B(Hc, "h")} = a straight-line guess</>, "we find it with a formula", Hc, E.c2_form];
    if (t >= E.c2_form2 && t < E.calc0) return [<>{B(Hc, "h")} = √( across² + up² )</>, t >= E.c2_sq ? <>this place: √( 2.7² + 2.9² ) ≈ 4</> : t >= E.c2_calc ? "across 2.7, up 2.9" : "across = x gap, up = y gap", Hc, E.c2_form2];
    if (t >= E.calc0 && t < E.c3_f) return [<>the same formula, for every place</>, "these are the orange h numbers", Hc, E.calc0];
    if (t >= E.c3_f && t < E.c3_sum) return [<>{B("#000", "f")} = {B(G, "g")} + {B(Hc, "h")}</>, "our estimate of the whole trip", COL.gold, E.c3_f];
    if (t >= E.c3_sum && t < E.c3_better) return [<>{B(G, "g 4")} + {B(Hc, "h 7")} = <b>f 11</b></>, "for this place", COL.gold, E.c3_sum];
    if (t >= E.c3_better && t < E.concept_out) return [<>smaller <b>f</b> = better place</>, "", COL.gold, E.c3_better];
    return null;
  };
  const tc = topCard();

  const chip = (n: string) => {
    const s = states[n], [x, y] = pos(n), [dx, dy] = CHIP_OFF[n];
    const hAt = n === "D" ? E.hlab : E.calc0 + (SEQ.indexOf(n) + 1) * ((E.calc1 - E.calc0) / 5);
    const hO = eo(prog(t, hAt, hAt + 0.3));
    if (t < hAt) return null;
    const full = s.full;
    const fp = full ? eb(prog(t, fullAt(n), fullAt(n) + 0.5)) : 0;
    return (
      <div key={n} style={{ position: "absolute", left: x + dx, top: y + dy - 30, transform: "translate(-50%,0)", opacity: hO, ...FF }}>
        <div style={{ background: "#0D1113", border: `4px solid ${full ? "#fff" : Hc}`, borderRadius: 16, padding: "4px 12px", fontWeight: 700, fontSize: 28, whiteSpace: "nowrap", color: "#fff", transform: `scale(${full ? 0.9 + 0.1 * fp : 1})` }}>
          {full ? (
            <>
              <span style={{ color: G }}>g {s.g}</span> + <span style={{ color: Hc }}>h {HV[n]}</span> ={" "}
              {s.old !== undefined && t < (s.oldT ?? 0) + 2.6 && <span style={{ textDecoration: "line-through", color: "#888", marginRight: 6 }}>{s.old}</span>}
              <span style={{ fontSize: 32 }}>{s.f}</span>
            </>
          ) : (
            <span style={{ color: Hc }}>h {HV[n]}</span>
          )}
        </div>
        {s.from && <div style={{ textAlign: "center", fontWeight: 500, fontSize: 24, color: "#9FD0FF", marginTop: 2 }}>came from {NAME[s.from]}</div>}
      </div>
    );
  };

  // concept geometry
  const gP = eio(prog(t, E.gline, E.gline + 0.9));
  const hP = eio(prog(t, E.hline, E.hline + 1.2));
  const gl = seg2("S", "A", gP), hl = seg2("D", "G", hP);
  const aM = [(pos("S")[0] + pos("A")[0]) / 2, (pos("S")[1] + pos("A")[1]) / 2], hM = [(pos("D")[0] + pos("G")[0]) / 2, (pos("D")[1] + pos("G")[1]) / 2];
  const routeDt = (E.route1 - E.route0) / 8;
  const routesOn = t >= E.route0 - 0.2 && t < E.tags - 0.1;
  const nRoutes = clamp(Math.floor((t - E.route0) / routeDt) + 1, 0, 8);
  const w11 = t >= E.line11 && t < E.thatsA;
  const sMA = pos("A"), sMG = pos("G"), sMC = pos("C");
  const l11 = eio(prog(t, E.line11, E.line11 + 1.0)), r11 = eio(prog(t, E.road11, E.road11 + 1.2));

  return (
    <AbsoluteFill style={{ opacity: op, background: "#07090A" }}>
      <div style={{ position: "absolute", inset: 0, transform: "scale(0.84)", transformOrigin: "540px 300px" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs><filter id="smGlow"><feGaussianBlur stdDeviation={9} /></filter></defs>
        {/* roads */}
        {EDG.map(([a, b]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          const key = a + b, et = EDGE_T[key];
          const pulse = t >= et && t < et + 1.5 && t >= E.edgesSAB - 0.1;
          const parent = edgeParent(a, b);
          const skip = t >= E.skipAB && t < E.skipAB + 3 && (key === "AC" || key === "BC");
          const lookRoad = t >= E.c4_check && t < E.edgesSAB && (key === "SA" || key === "SB");
          return (
            <g key={key} opacity={eIn}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={parent ? COL.glow : "#4A5358"} strokeWidth={parent ? 9 : 6} strokeLinecap="round" />
              {lookRoad && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.55 + 0.45 * Math.sin((t - E.c4_check) * 6)} />}
              {pulse && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={1 - prog(t, et + 0.5, et + 1.5)} />}
              {skip && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COL.red} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" />}
            </g>
          );
        })}
        {/* many routes (chapter 1) */}
        {routesOn && PL.routes.map(([r], i) => {
          const pts = r.split("").map((n) => pos(n)) as [number, number][];
          const L = polyLen(pts);
          const a = E.route0 + i * routeDt, p = eio(prog(t, a, a + routeDt * 1.3));
          const fade = 1 - prog(t, a + routeDt * 2.2, a + routeDt * 3.4);
          if (p <= 0 || fade <= 0) return null;
          return <polyline key={i} points={routePts(r)} fill="none" stroke={ROUTE_COLORS[i]} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${p * L} ${L + 20}`} opacity={0.9 * Math.min(1, fade + (i === 7 ? 0.0 : 0))} />;
        })}
        {/* g and h lines (concept) */}
        {t >= E.gline && t < E.concept_out && (
          <g opacity={cOut}>
            <line x1={gl.x1} y1={gl.y1} x2={gl.x2} y2={gl.y2} stroke={G} strokeWidth={16} strokeLinecap="round" />
            {t >= E.glab && <text x={aM[0] - 115} y={aM[1] - 5} textAnchor="middle" fontSize={44} fontWeight={700} fill={G} stroke="#000" strokeWidth={9} paintOrder="stroke" style={FF}>g 4</text>}
          </g>
        )}
        {t >= E.hline && t < E.concept_out && (
          <g opacity={cOut}>
            <line x1={hl.x1} y1={hl.y1} x2={hl.x2} y2={hl.y2} stroke={Hc} strokeWidth={9} strokeDasharray="22 14" strokeLinecap="round" />
            {t >= E.hlab && t < E.calc0 && <text x={hM[0] + 60} y={hM[1]} textAnchor="middle" fontSize={44} fontWeight={700} fill={Hc} stroke="#000" strokeWidth={9} paintOrder="stroke" style={FF}>h 4</text>}
          </g>
        )}
        {t >= E.c2_calc && t < E.calc0 + 0.4 && (() => {
          const [sx, sy] = pos("D"), [gx, gy] = pos("G");
          const p1 = eio(prog(t, E.c2_calc, E.c2_calc + 0.8)), p2 = eio(prog(t, E.c2_calc + 0.9, E.c2_calc + 1.7));
          return (
            <g opacity={1 - prog(t, E.calc0 - 0.2, E.calc0 + 0.4)}>
              <line x1={sx} y1={sy} x2={sx + (gx - sx) * p1} y2={sy} stroke="#fff" strokeWidth={6} strokeDasharray="12 10" strokeLinecap="round" />
              <line x1={gx} y1={sy} x2={gx} y2={sy + (gy - sy) * p2} stroke="#fff" strokeWidth={6} strokeDasharray="12 10" strokeLinecap="round" />
              {p1 > 0.9 && <text x={(sx + gx) / 2 + 55} y={sy + 62} textAnchor="middle" fontSize={38} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>across 2.7</text>}
              {p2 > 0.9 && <text x={gx - 20} y={(sy + gy) / 2 + 90} textAnchor="end" fontSize={38} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>up 2.9</text>}
            </g>
          );
        })()}
        {/* final path */}
        {backOn && ([["S", "B", E.fwd0], ["B", "C", E.fwd1], ["C", "G", E.fwd2]] as [string, string, number][]).map(([a, b, tt], i) => {
          const s = seg2(a, b, eo(prog(t, tt, tt + 0.5)));
          return (
            <g key={i}>
              <line {...s} stroke="#fff" strokeWidth={26} strokeLinecap="round" filter="url(#smGlow)" opacity={0.7} />
              <line {...s} stroke="#000" strokeWidth={17} strokeLinecap="round" />
              <line {...s} stroke="#fff" strokeWidth={10} strokeLinecap="round" />
            </g>
          );
        })}
        {/* straight vs road (why) */}
        {w11 && (
          <g>
            <polyline points={`${sMA[0]},${sMA[1]} ${sMC[0]},${sMC[1]} ${sMG[0]},${sMG[1]}`} fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${r11 * 1400} 2000`} opacity={r11 > 0 ? 1 : 0} />
            <line x1={sMA[0]} y1={sMA[1]} x2={sMA[0] + (sMG[0] - sMA[0]) * l11} y2={sMA[1] + (sMG[1] - sMA[1]) * l11} stroke={Hc} strokeWidth={10} strokeDasharray="22 14" strokeLinecap="round" />
            {l11 > 0.95 && <text x={(sMA[0] + sMG[0]) / 2 + 80} y={(sMA[1] + sMG[1]) / 2} textAnchor="middle" fontSize={42} fontWeight={700} fill={Hc} stroke="#000" strokeWidth={9} paintOrder="stroke" style={FF}>straight 7</text>}
            {r11 > 0.95 && <text x={(sMA[0] + sMC[0]) / 2 + 20} y={(sMA[1] + sMC[1]) / 2 + 70} textAnchor="middle" fontSize={42} fontWeight={700} fill="#fff" stroke="#000" strokeWidth={9} paintOrder="stroke" style={FF}>road 5 + 6 = 11</text>}
          </g>
        )}
        {/* road length pills */}
        {EDG.map(([a, b, w]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          const fr = a + b === "AD" ? 0.72 : 0.5;
          const mx = x1 + (x2 - x1) * fr, my = y1 + (y2 - y1) * fr;
          return (
            <g key={a + b} opacity={lensIn} transform={`translate(${mx},${my}) scale(${lensPop})`}>
              <rect x={-26} y={-24} width={52} height={46} rx={14} fill="#0D1113" stroke={t >= E.lens2 && t < E.lens2 + 0.7 ? COL.gold : "#9AA3A8"} strokeWidth={3} />
              <text textAnchor="middle" y={11} fontSize={32} fontWeight={700} fill="#fff" style={FF}>{w}</text>
            </g>
          );
        })}
        {t >= E.skipAB && t < E.skipAB + 3 && ([["A", "C"], ["B", "C"]] as [string, string][]).map(([a, b]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          return <text key={a + b} x={(x1 + x2) / 2 + (a === "A" ? -62 : 62)} y={(y1 + y2) / 2 - 36} textAnchor="middle" fontSize={30} fontWeight={700} fill={COL.red} stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>skip</text>;
        })}
        {/* the four places in between */}
        {placesOn && ["A", "B", "C", "D"].map((n) => { const [x, y] = pos(n); return <rect key={n} x={x - 92} y={y - 52} width={184} height={104} rx={52} fill="none" stroke={COL.gold} strokeWidth={7} opacity={0.5 + 0.5 * Math.sin((t - E.places) * 8)} />; })}
        {/* nodes (pills with place names) */}
        {NODES.map((n, i) => {
          const s = states[n], [x, y] = pos(n), sc = nodeIn(i);
          const fill = s.st === "done" ? COL.glow : s.st === "never" ? "#3a3a3a" : s.st === "cur" ? COL.gold : s.st === "open" ? "#fff" : "#1A2023";
          const txt = s.st === "done" ? "#00331A" : s.st === "unseen" || s.st === "never" ? "#fff" : "#000";
          const ring = n === "G" ? COL.red : n === "S" ? "#fff" : "#9AA3A8";
          const pulse = s.st === "cur" ? 1 + 0.06 * Math.sin(t * 9) : 1;
          const hi = tieSet.includes(n) ? 1 : 0;
          return (
            <g key={n} transform={`translate(${x},${y}) scale(${Math.max(0.0001, sc * pulse)})`}>
              {s.st === "cur" && <rect x={-92} y={-52} width={184} height={104} rx={52} fill={COL.gold} opacity={0.3} />}
              {s.st === "done" && <rect x={-90} y={-50} width={180} height={100} rx={50} fill={COL.glow} opacity={0.22} filter="url(#smGlow)" />}
              {hi ? <rect x={-92} y={-52} width={184} height={104} rx={52} fill="none" stroke={COL.gold} strokeWidth={7} opacity={0.6 + 0.4 * Math.sin(t * 10)} /> : null}
              <rect x={-77} y={-38} width={154} height={76} rx={38} fill={fill} stroke={s.st === "never" ? "#777" : "#000"} strokeWidth={6} />
              <rect x={-84} y={-45} width={168} height={90} rx={45} fill="none" stroke={ring} strokeWidth={n === "G" || n === "S" ? 6 : 3} opacity={s.st === "unseen" ? 0.6 : 1} />
              <text textAnchor="middle" y={12} fontSize={36} fontWeight={700} fill={txt} style={FF}>{NAME[n]}</text>
              {s.st === "never" && <line x1={-60} y1={-24} x2={60} y2={24} stroke={COL.red} strokeWidth={6} strokeLinecap="round" />}
            </g>
          );
        })}
        {t >= E.Gdone && t < E.Gdone + 1.6 && <circle cx={pos("G")[0]} cy={pos("G")[1]} r={60 + ((t - E.Gdone) / 1.6) * 130} fill="none" stroke={COL.glow} strokeWidth={7} opacity={1 - (t - E.Gdone) / 1.6} />}
      </svg>

      {/* routes counter */}
      {routesOn && nRoutes > 0 && <Pill color={COL.gold} style={{ left: 90, top: 150, fontSize: 38, opacity: eo(prog(t, E.route0, E.route0 + 0.4)) }}>routes tried: {nRoutes}</Pill>}
      {/* START / GOAL tags */}
      {t >= E.tags && (
        <>
          <div style={{ position: "absolute", left: pos("S")[0] - 190, top: pos("S")[1] - 24, transform: "translate(-50%,0)", ...FF, fontWeight: 700, fontSize: 36, color: "#fff", WebkitTextStroke: "7px #000", paintOrder: "stroke fill", opacity: eb(prog(t, E.tags, E.tags + 0.4)) }}>START</div>
          <div style={{ position: "absolute", left: pos("G")[0] - 190, top: pos("G")[1] - 24, transform: "translate(-50%,0)", ...FF, fontWeight: 700, fontSize: 36, color: COL.red, WebkitTextStroke: "7px #000", paintOrder: "stroke fill", opacity: eb(prog(t, E.tags + 0.5, E.tags + 0.9)) }}>GOAL</div>
        </>
      )}
      {t >= E.g7 && t < E.updC + 1.8 && <Pill color={G} style={{ left: 770, top: 735, transform: "translate(-50%,0)", opacity: eo(prog(t, E.g7, E.g7 + 0.4)) }}>3 + 4 = 7</Pill>}
      {t >= E.Dnever && <div style={{ position: "absolute", left: pos("D")[0], top: pos("D")[1] + 62, transform: "translate(-50%,0)", fontWeight: 700, fontSize: 30, color: "#FFB35A", WebkitTextStroke: "6px #000", paintOrder: "stroke fill", whiteSpace: "nowrap", ...FF, opacity: eo(prog(t, E.Dnever, E.Dnever + 0.4)) }}>never checked</div>}
      {NODES.map((n) => chip(n))}
      {t >= E.calc0 && t < E.calc1 && (() => {
        const slot = (E.calc1 - E.calc0) / 5, ni = Math.min(4, Math.floor((t - E.calc0) / slot)), n = SEQ[ni];
        const [x, y] = pos(n), [dx, dy] = CHIP_OFF[n];
        const TXT: Record<string, string> = { S: "√(0.5² + 10²) ≈ 10", A: "√(1.5² + 6.8²) ≈ 7", B: "√(2² + 7.7²) ≈ 8", C: "√(0.9² + 4.9²) ≈ 5", D: "√(2.7² + 2.9²) ≈ 4", G: "at the goal: 0" };
        const [gx, gy] = pos("G");
        return (
          <>
            <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
              {n !== "G" && <line x1={x} y1={y} x2={gx} y2={gy} stroke={Hc} strokeWidth={8} strokeDasharray="20 12" strokeLinecap="round" />}
            </svg>
            <div style={{ position: "absolute", left: Math.min(895, Math.max(185, x + dx)), top: y + dy - 36, transform: "translate(-50%,0)", background: "#0D1113", border: `4px solid ${Hc}`, borderRadius: 16, padding: "6px 14px", fontWeight: 700, fontSize: 30, color: Hc, whiteSpace: "nowrap", ...FF }}>{TXT[n]}</div>
          </>
        );
      })()}

      </div>
      {/* concept top card */}
      {tc && (
        <Card style={{ left: 60, right: 60, top: 55, opacity: eo(prog(t, tc[3], tc[3] + 0.3)) }} accent={tc[2]}>
          <div style={{ fontWeight: 700, fontSize: 52 }}>{tc[0]}</div>
          {tc[1] ? <div style={{ fontWeight: 500, fontSize: 30, color: "#333", marginTop: 2 }}>{tc[1]}</div> : null}
        </Card>
      )}

      {/* rules row */}
      {rulesOn && !backOn && (
        <div style={{ position: "absolute", left: 24, right: 24, top: 70, display: "flex", gap: 10, ...FF }}>
          {[["1", "Take the smallest f", rule1], ["2", "Check neighbours", rule2], ["3", "Shorter way? Update", rule3]].map(([n, txt, on], i) => (
            <div key={i} style={{ flex: 1, background: on ? COL.gold : "#0D1113", color: on ? "#000" : "#9AA3A8", border: `4px solid ${on ? "#000" : "#3A4044"}`, borderRadius: 16, padding: "8px 8px", textAlign: "center", fontWeight: 700, fontSize: 25, lineHeight: 1.15, boxShadow: on ? `0 0 28px ${COL.gold}` : "none" }}>
              <div style={{ fontSize: 30 }}>{n as string}</div>{txt as string}
            </div>
          ))}
        </div>
      )}
      {t >= E.stop && t < E.stop + 3.2 && <Pill color={COL.glow} style={{ left: 560, top: 215, fontSize: 36, opacity: eo(prog(t, E.stop, E.stop + 0.3)) }}>GOAL TAKEN - STOP</Pill>}
      {backOn && t < E.why - 0.3 && (
        <Card style={{ left: 60, right: 60, top: 70, opacity: eo(prog(t, E.pathStart, E.pathStart + 0.4)) }}>
          <div style={{ fontWeight: 700, fontSize: 44 }}>{t >= E.fwd2 ? "Home → Park → Bank → School" : t >= E.fwd1 ? "Home → Park → Bank" : t >= E.fwd0 ? "Home → Park" : "The shortest path"}</div>
          {t >= E.len && <div style={{ fontWeight: 700, fontSize: 38, marginTop: 4 }}>3 + 4 + 6 = <span style={{ color: "#0A9D4E" }}>13</span></div>}
        </Card>
      )}
      {/* chapter 11 cards */}
      {t >= E.why && (
        <Card style={{ left: 60, right: 60, top: 55, opacity: eo(prog(t, E.why, E.why + 0.4)) }} accent={t >= E.cta ? COL.glow : t >= E.formula ? COL.gold : Hc}>
          {t < E.hless && <div style={{ fontWeight: 700, fontSize: 54 }}>One last rule</div>}
          {t >= E.hless && t < E.thatsA && <>
            <div style={{ fontWeight: 700, fontSize: 48 }}>{B(Hc, "h")} ≤ real distance left</div>
            {t >= E.line11 && <div style={{ fontWeight: 700, fontSize: 36, marginTop: 4 }}>{B(Hc, "7")} ≤ 11 &nbsp;a straight line is never longer</div>}
          </>}
          {t >= E.thatsA && t < E.formula && <div style={{ fontWeight: 700, fontSize: 64 }}>That is A-star</div>}
          {t >= E.formula && t < E.smallest && <div style={{ fontWeight: 700, fontSize: 38 }}>smallest f → neighbours → update → repeat</div>}
          {t >= E.smallest && t < E.cta && <div style={{ fontWeight: 700, fontSize: 52 }}>Always check the <b>smallest f</b></div>}
          {t >= E.cta && <div style={{ fontWeight: 700, fontSize: 50 }}>Follow for the next one</div>}
        </Card>
      )}

      {/* lists */}
      {runOn && (
        <div style={{ position: "absolute", left: 40, right: 110, top: 1140, display: "flex", gap: 24, ...FF, opacity: 1 }}>
          {[["WAITING LIST", COL.white, waiting, E.l_wait], ["DONE LIST", COL.glow, done, E.l_done]].map(([title, col, items, at], i) => (
            <div key={i} style={{ flex: 1, minHeight: 170, background: "#0D1113", border: `4px solid ${col as string}`, borderRadius: 20, padding: "8px 12px", opacity: eo(prog(t, at as number, (at as number) + 0.5)) }}>
              <div style={{ color: col as string, fontWeight: 700, fontSize: 28, textAlign: "center", marginBottom: 6 }}>{title as string}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
                {(items as string[]).map((n) => (
                  <div key={n} style={{ background: i ? COL.glow : "#fff", color: "#000", border: "4px solid #000", borderRadius: 12, padding: "2px 12px", fontWeight: 700, fontSize: 30 }}>
                    {NAME[n]}{i === 0 && states[n].full ? <span style={{ fontSize: 28, color: "#333" }}> f {states[n].f}</span> : ""}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
function fullAt(n: string) {
  return n === "S" ? E.pickS : n === "A" || n === "B" ? E.chipsAB : n === "C" || n === "D" ? E.chipsCD : E.Gfound;
}

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAP_ITEMS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  return (
    <div style={{ position: "absolute", left: 40, right: 110, top: 1372, textAlign: "center", ...FF, fontWeight: 700, fontSize: 50, lineHeight: 1.15, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", opacity: eo(prog(t, c.a, c.a + 0.12)) }}>
      {c.text}
    </div>
  );
};

export const AStarMain3: React.FC = () => {
  loadFonts();
  const t = useCurrentFrame() / FPS;
  const total = PL.TOTAL;
  const fade = 1 - prog(t, total - 0.8, total);
  const introOp = 1 - eo(prog(t, E.sm_in - 0.1, E.sm_in + 0.7));
  const introEnd = E.sm_in + 0.8;
  return (
    <AbsoluteFill style={{ background: COL.bg }}>
      <AbsoluteFill style={{ opacity: fade }}>
        {t < introEnd && <AbsoluteFill style={{ opacity: introOp }}><Sequence from={0} durationInFrames={Math.round(introEnd * FPS) + 2}><AStarIntro silent /></Sequence></AbsoluteFill>}
        <Stage t={t} />
        {t >= ST[0] - 0.2 && <Captions t={t} />}
      </AbsoluteFill>
      <Audio src={staticFile("dt_astar3/intro_sfx.wav")} volume={(f) => 1 - prog(f / FPS, 8.2, 9.2)} />
      <Audio src={staticFile("dt_astar3/voice3.mp3")} volume={1} />
      <Audio src={staticFile("dt_astar3/sfx3.wav")} volume={1} />
      <Audio src={staticFile("dt_astar/music.mp3")} loop volume={(f) => { const tt = f / FPS; return 0.012 * eo(prog(tt, 0.5, 4)) * (1 - prog(tt, total - 2.5, total)); }} />
    </AbsoluteFill>
  );
};
