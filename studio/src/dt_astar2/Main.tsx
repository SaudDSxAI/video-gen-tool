import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { AStarIntro } from "./Intro";
import { loadFonts } from "../dt_astar/fonts";
import plan from "../../public/dt_astar2/plan.json";
import small from "../../public/dt_astar2/small.json";
import {
  W, H, FPS, CT, P, N, SPt, GPt, COL, FF, clamp, prog, eio, eo, eb, mix, seg, dist, ADJ,
  CityBase, SearchGlow, GlowDefs, PATH_D, PP, TOTAL, Pin,
} from "./Map";

const PL = plan as unknown as { ST: number[]; DU: number[]; END: number; TOTAL: number; caps: string[][]; W: number[][]; E: Record<string, number>; others: number[]; otherPaths: string[] };
const E = PL.E, ST = PL.ST, DU = PL.DU;
export const MAIN_TOTAL = Math.round(PL.TOTAL * FPS);
const sT = (l: number, k: number) => ST[l] + (DU[l] * PL.W[l].slice(0, k).reduce((a, b) => a + b, 0)) / PL.W[l].reduce((a, b) => a + b, 0);
const sE = (l: number, k: number) => (k + 1 < PL.W[l].length ? sT(l, k + 1) : ST[l] + DU[l]);
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ------------------------------------------------------------------ camera */
const SX = SPt[0], SY = SPt[1];
const K8 = 140;
const FP = [340, 1480];
const KF: number[][] = [
  [0, 540, 960, 1], [18.6, 540, 960, 1], [20.2, SX + 150, SY - 130, 2.6],
  [27.2, SX + 150, SY - 130, 2.6], [29.2, 540, 960, 1],
  [33.7, 540, 960, 1], [35.2, SX + 110, SY - 110, 2.9],
  [38.7, SX + 110, SY - 110, 2.9], [40.4, 540, 960, 1],
  [71.0, 540, 960, 1], [73.2, FP[0], FP[1], 1.6],
  [90.0, FP[0], FP[1], 1.6], [91.4, 540, 960, 1],
];
const camAt = (t: number) => {
  if (t <= KF[0][0]) return KF[0].slice(1);
  for (let i = 1; i < KF.length; i++) {
    if (t <= KF[i][0]) {
      const a = KF[i - 1], b = KF[i], p = eio((t - a[0]) / (b[0] - a[0]));
      return [mix(a[1], b[1], p), mix(a[2], b[2], p), Math.exp(mix(Math.log(a[3]), Math.log(b[3]), p))];
    }
  }
  return KF[KF.length - 1].slice(1);
};

/* ------------------------------------------------------------------ world data */
const NEAR = P.map((p, i) => (dist(p, SPt) < 270 ? i : -1)).filter((i) => i >= 0);
const NEAR_SET = new Set(NEAR);
const NEAR_EDGES = CT.edges.filter(([a, b, t]) => t !== 2 && NEAR_SET.has(a) && NEAR_SET.has(b));
const TAG_EDGES = NEAR_EDGES.filter(([a, b]) => dist(P[a], SPt) < 190 && dist(P[b], SPt) < 190).filter((_, i) => i % 3 === 0).slice(0, 8);
const routeD = (r: number[]) => "M" + r.map((i) => `${P[i][0]},${P[i][1]}`).join("L");
const ROUTE_COLORS = ["#FFD23F", "#FF8A2A", "#FF6B8B", "#B58CFF", "#4DB8FF", "#7CFFB2"];
const ROUTE = CT.routes[1];
const RCUM = [0];
for (let i = 1; i < ROUTE.length; i++) RCUM.push(RCUM[i - 1] + dist(P[ROUTE[i]], P[ROUTE[i - 1]]));
const RTOT = RCUM[RCUM.length - 1];
const XI = RCUM.findIndex((c) => c >= 0.8 * RTOT);
const XP = P[ROUTE[XI]];
const X_G = RCUM[XI], X_H = dist(XP, GPt);
const STRAIGHT = dist(SPt, GPt);
const headOn = (arr: number[], cum: number[], tot: number, p: number) => {
  const L = p * tot;
  for (let i = 1; i < arr.length; i++) if (cum[i] >= L) { const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [P[arr[i - 1]][0] + (P[arr[i]][0] - P[arr[i - 1]][0]) * f, P[arr[i - 1]][1] + (P[arr[i]][1] - P[arr[i - 1]][1]) * f]; }
  return P[arr[arr.length - 1]];
};
const SUB_D = "M" + ROUTE.slice(0, XI + 1).map((i) => `${P[i][0]},${P[i][1]}`).join("L");
const ROUTE_D = routeD(ROUTE);

/* ------------------------------------------------------------------ small ui */
const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode; accent?: string }> = ({ style, children, accent = COL.glow }) => (
  <div style={{ position: "absolute", background: "#fff", border: "5px solid #000", borderRadius: 22, boxShadow: `7px 7px 0 ${accent}`, color: "#000", padding: "10px 22px", textAlign: "center", ...FF, ...style }}>{children}</div>
);
const Pill: React.FC<{ color: string; children: React.ReactNode; style?: React.CSSProperties; dark?: boolean }> = ({ color, children, style, dark }) => (
  <div style={{ position: "absolute", background: dark ? "#0D1113" : "#fff", border: `4px solid ${color}`, borderRadius: 14, boxShadow: `4px 4px 0 ${color}`, padding: "4px 14px", fontWeight: 700, fontSize: 32, color: dark ? "#fff" : "#000", whiteSpace: "nowrap", ...FF, ...style }}>{children}</div>
);
const WTag: React.FC<{ x: number; y: number; s: number; color: string; o: number; children: React.ReactNode; dy?: number }> = ({ x, y, s, color, o, children, dy = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${1 / s})`} opacity={o}>
    <g transform={`translate(0,${dy - (1 - o) * 10})`}>
      <text textAnchor="middle" y={11} fontSize={30} fontWeight={700} stroke="#000" strokeWidth={9} paintOrder="stroke" fill={color} style={FF}>{children}</text>
    </g>
  </g>
);

/* ------------------------------------------------------------------ captions */
const CAP_ITEMS: { a: number; b: number; text: string }[] = [];
PL.caps.forEach((sents, l) => {
  sents.forEach((sent, k) => {
    const a = sT(l, k), b = sE(l, k);
    const words = sent.split(" ");
    const chunks: string[] = [];
    if (words.length <= 8) chunks.push(sent);
    else {
      const n = Math.ceil(words.length / 7), size = Math.ceil(words.length / n);
      for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(" "));
    }
    const tot = chunks.reduce((s, c) => s + c.length, 0);
    let t = a;
    chunks.forEach((c) => { const d = ((b - a) * c.length) / tot; CAP_ITEMS.push({ a: t, b: t + d, text: c }); t += d; });
  });
});

/* ------------------------------------------------------------------ small map */
const SM = small as unknown as Record<string, number[]>;
const NODES = ["S", "A", "B", "C", "D", "G"];
const HV: Record<string, number> = { S: 10, A: 7, B: 8, C: 5, D: 4, G: 0 };
const EDG: [string, string, number][] = [["S", "A", 4], ["S", "B", 3], ["A", "C", 5], ["B", "C", 4], ["A", "D", 9], ["B", "D", 6], ["C", "G", 6], ["D", "G", 5]];
const pos = (n: string) => [540 + (SM[n][0] - 0.6) * 170, 300 - SM[n][1] * 88];
const CHIP_OFF: Record<string, number[]> = { S: [-175, 6], A: [-10, -98], B: [150, 0], C: [-195, -10], D: [10, -122], G: [165, 0] };
type NS = { st: "unseen" | "open" | "cur" | "done" | "never"; found: boolean; g?: number; f?: number; from?: string; old?: number; oldT?: number };
const nodeState = (n: string, t: number): NS => {
  const stOf = (found: number, pick: number, done: number): NS["st"] => (t >= done ? "done" : t >= pick ? "cur" : t >= found ? "open" : "unseen");
  switch (n) {
    case "S": return { st: t >= E.Sdone ? "done" : t >= E.pickS ? "cur" : "open", found: t >= E.pickS, g: 0, f: 10 };
    case "A": return { st: stOf(E.chipsAB, E.pickA, E.Adone), found: t >= E.chipsAB, g: 4, f: 11, from: t >= E.fromS ? "S" : undefined };
    case "B": return { st: stOf(E.chipsAB, E.pickB, E.Bdone), found: t >= E.chipsAB, g: 3, f: 11, from: t >= E.fromS ? "S" : undefined };
    case "C": {
      const up = t >= E.updC;
      return { st: stOf(E.chipsCD, E.pickC, E.Cdone), found: t >= E.chipsCD, g: up ? 7 : 9, f: up ? 12 : 14, from: t >= E.chipsCD + 0.6 ? (up ? "B" : "A") : undefined, old: up ? 14 : undefined, oldT: E.updC };
    }
    case "D": {
      const up = t >= E.updD;
      return { st: t >= E.Dnever ? "never" : stOf(E.chipsCD, 1e9, 1e9), found: t >= E.chipsCD, g: up ? 9 : 13, f: up ? 13 : 17, from: t >= E.chipsCD + 0.6 ? (up ? "B" : "A") : undefined, old: up ? 17 : undefined, oldT: E.updD };
    }
    default: return { st: stOf(E.Gfound, E.pickG, E.Gdone), found: t >= E.Gfound, g: 13, f: 13, from: t >= E.Gfound + 0.6 ? "C" : undefined };
  }
};
const EDGE_T: Record<string, number> = { SA: E.edgesSAB, SB: E.edgesSAB, AC: E.edgesACD, AD: E.edgesACD, BC: E.cmpC, BD: E.updD, CG: E.Gfound, DG: 1e9 };

const SmallMap: React.FC<{ t: number }> = ({ t }) => {
  const fin = eo(prog(t, E.sm_in, E.sm_in + 0.7)), fout = 1 - eo(prog(t, E.rs0 - 0.5, E.rs0 + 0.2));
  const op = fin * fout;
  if (op <= 0.001) return null;
  const states: Record<string, NS> = {};
  NODES.forEach((n) => (states[n] = nodeState(n, t)));
  const nodeIn = (i: number) => eb(prog(t, E.sm_nodes + i * 0.14, E.sm_nodes + i * 0.14 + 0.45));
  const rulesOn = t >= E.pickS - 0.3 && t < E.stop + 1;
  const act = (a: number, d = 2.4) => t >= a && t < a + d;
  const rule1 = act(E.pickS, 1.6) || act(E.pickA, 1.6) || act(E.pickB, 1.6) || act(E.pickC, 1.6) || act(E.pickG, 1.6);
  const rule2 = act(E.edgesSAB, 2) || act(E.edgesACD, 2) || act(E.skipAB, 2.2) || act(E.Gfound - 0.6, 2);
  const rule3 = act(E.cmpC, 6) || act(E.updD - 0.3, 2.5);
  const backOn = t >= E.back0;
  const showOthers = t >= E.others;
  // lists
  const waiting = NODES.filter((n) => (states[n].st === "open" || states[n].st === "cur") && (n === "S" ? t < E.Sdone : states[n].found)).sort((a, b) => (states[a].f ?? 0) - (states[b].f ?? 0));
  const done = NODES.filter((n) => states[n].st === "done");
  const edgeParent = (a: string, b: string) => {
    const sa = states[a], sb = states[b];
    return (sb.found && sb.from === a && t >= EDGE_T[a + b]) || (sa.found && sa.from === b && t >= EDGE_T[a + b]);
  };
  const chip = (n: string) => {
    const s = states[n], [x, y] = pos(n), [dx, dy] = CHIP_OFF[n];
    const showH = t >= E.sm_h;
    const hO = eo(prog(t, E.sm_h + (NODES.indexOf(n)) * 0.12, E.sm_h + NODES.indexOf(n) * 0.12 + 0.4));
    if (!showH) return null;
    const full = s.found;
    const fp = full ? eb(prog(t, EDGE_FOUND(n), EDGE_FOUND(n) + 0.5)) : 0;
    return (
      <div key={n} style={{ position: "absolute", left: x + dx, top: y + dy - 30, transform: "translate(-50%,0)", opacity: hO, ...FF }}>
        <div style={{ background: "#0D1113", border: `4px solid ${full ? "#fff" : COL.h}`, borderRadius: 16, padding: "4px 12px", fontWeight: 700, fontSize: 28, whiteSpace: "nowrap", color: "#fff", transform: `scale(${full ? 0.9 + 0.1 * fp : 1})` }}>
          {full ? (
            <>
              <span style={{ color: COL.g }}>g {s.g}</span> + <span style={{ color: COL.h }}>h {HV[n]}</span> ={" "}
              {s.old !== undefined && t < (s.oldT ?? 0) + 2.6 && <span style={{ textDecoration: "line-through", color: "#888", marginRight: 6 }}>{s.old}</span>}
              <span style={{ fontSize: 32 }}>{s.f}</span>
            </>
          ) : (
            <span style={{ color: COL.h }}>h {HV[n]}</span>
          )}
        </div>
        {s.from && <div style={{ textAlign: "center", fontWeight: 500, fontSize: 24, color: "#9FD0FF", marginTop: 2 }}>came from {s.from}</div>}
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ opacity: op, background: "#07090A" }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs><filter id="smGlow"><feGaussianBlur stdDeviation={9} /></filter></defs>
        {/* edges */}
        {EDG.map(([a, b, w]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          const key = a + b, et = EDGE_T[key];
          const pulse = t >= et && t < et + 1.5;
          const parent = edgeParent(a, b);
          const skip = t >= E.skipAB && t < E.skipAB + 3 && key === "AC" || t >= E.skipAB && t < E.skipAB + 3 && key === "BC";
          const eIn = eo(prog(t, E.sm_edges, E.sm_edges + 0.7));
          return (
            <g key={key} opacity={eIn}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={parent ? COL.glow : "#4A5358"} strokeWidth={parent ? 9 : 6} strokeLinecap="round" opacity={parent ? 0.95 : 1} />
              {pulse && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={1 - prog(t, et + 0.5, et + 1.5)} />}
              {skip && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={COL.red} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" />}
            </g>
          );
        })}
        {/* final path */}
        {backOn && ([["G", "C", E.back0], ["C", "B", E.back1], ["B", "S", E.back2]] as [string, string, number][]).map(([a, b, tt], i) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b), p = eo(prog(t, tt, tt + 0.5));
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#fff" strokeWidth={26} strokeLinecap="round" filter="url(#smGlow)" opacity={0.7} />
              <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#000" strokeWidth={17} strokeLinecap="round" />
              <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#fff" strokeWidth={10} strokeLinecap="round" />
            </g>
          );
        })}
        {/* road length pills */}
        {EDG.map(([a, b, w]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          const o = eo(prog(t, E.sm_lens, E.sm_lens + 0.6));
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          return (
            <g key={a + b} opacity={o} transform={`translate(${mx},${my})`}>
              <rect x={-26} y={-24} width={52} height={46} rx={14} fill="#0D1113" stroke="#9AA3A8" strokeWidth={3} />
              <text textAnchor="middle" y={11} fontSize={32} fontWeight={700} fill="#fff" style={FF}>{w}</text>
            </g>
          );
        })}
        {/* skip tags */}
        {t >= E.skipAB && t < E.skipAB + 3 && ([["A", "C"], ["B", "C"]] as [string, string][]).map(([a, b]) => {
          const [x1, y1] = pos(a), [x2, y2] = pos(b);
          return <text key={a + b} x={(x1 + x2) / 2 + (a === "A" ? -62 : 62)} y={(y1 + y2) / 2 - 36} textAnchor="middle" fontSize={30} fontWeight={700} fill={COL.red} stroke="#000" strokeWidth={8} paintOrder="stroke" style={FF}>skip</text>;
        })}
        {/* nodes */}
        {NODES.map((n, i) => {
          const s = states[n], [x, y] = pos(n), sc = nodeIn(i);
          const fill = s.st === "done" ? COL.glow : s.st === "never" ? "#3a3a3a" : s.st === "cur" ? COL.gold : s.st === "open" ? "#fff" : "#1A2023";
          const txt = s.st === "done" ? "#00331A" : s.st === "unseen" || s.st === "never" ? "#fff" : "#000";
          const ring = n === "G" ? COL.red : n === "S" ? "#fff" : "#9AA3A8";
          const pulse = s.st === "cur" ? 1 + 0.08 * Math.sin(t * 9) : 1;
          return (
            <g key={n} transform={`translate(${x},${y}) scale(${Math.max(0.0001, sc * pulse)})`}>
              {s.st === "cur" && <circle r={58} fill={COL.gold} opacity={0.3} />}
              {s.st === "done" && <circle r={54} fill={COL.glow} opacity={0.22} filter="url(#smGlow)" />}
              <circle r={40} fill={fill} stroke={s.st === "never" ? "#777" : "#000"} strokeWidth={6} />
              <circle r={47} fill="none" stroke={ring} strokeWidth={n === "G" || n === "S" ? 6 : 3} opacity={s.st === "unseen" ? 0.6 : 1} />
              <text textAnchor="middle" y={14} fontSize={42} fontWeight={700} fill={txt} style={FF}>{n}</text>
              {s.st === "never" && <line x1={-24} y1={-24} x2={24} y2={24} stroke={COL.red} strokeWidth={6} strokeLinecap="round" />}
            </g>
          );
        })}
        {/* goal ring when taken */}
        {t >= E.Gdone && t < E.Gdone + 1.6 && <circle cx={pos("G")[0]} cy={pos("G")[1]} r={50 + ((t - E.Gdone) / 1.6) * 130} fill="none" stroke={COL.glow} strokeWidth={7} opacity={1 - (t - E.Gdone) / 1.6} />}
      </svg>

      {t >= E.Dnever && <div style={{ position: "absolute", left: pos("D")[0], top: pos("D")[1] + 62, transform: "translate(-50%,0)", fontWeight: 700, fontSize: 30, color: "#FFB35A", WebkitTextStroke: "6px #000", paintOrder: "stroke fill", whiteSpace: "nowrap", ...FF, opacity: eo(prog(t, E.Dnever, E.Dnever + 0.4)) }}>never checked</div>}
      {/* chips (g, h, f) */}
      {NODES.map((n) => chip(n))}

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
      {t >= E.stop && t < E.stop + 3.2 && <Pill color={COL.glow} dark style={{ left: 560, top: 215, fontSize: 36, opacity: eo(prog(t, E.stop, E.stop + 0.3)) }}>GOAL TAKEN - STOP</Pill>}
      {backOn && (
        <Card style={{ left: 60, right: 60, top: 70, opacity: eo(prog(t, E.back0, E.back0 + 0.4)) }}>
          <div style={{ fontWeight: 700, fontSize: 44 }}>{t >= E.pathall ? "Shortest path:  S → B → C → G" : "Follow the notes backwards"}</div>
          {t >= E.len && <div style={{ fontWeight: 700, fontSize: 38, marginTop: 4 }}>3 + 4 + 6 = <span style={{ color: "#0A9D4E" }}>13</span></div>}
        </Card>
      )}

      {/* lists */}
      {!showOthers && t >= E.sm_h && (
        <div style={{ position: "absolute", left: 40, right: 40, top: 1330, display: "flex", gap: 24, opacity: eo(prog(t, E.sm_h, E.sm_h + 0.6)), ...FF }}>
          {[["WAITING LIST", COL.white, waiting], ["DONE LIST", COL.glow, done]].map(([title, col, items], i) => (
            <div key={i} style={{ flex: 1, minHeight: 250, background: "#0D1113", border: `4px solid ${col as string}`, borderRadius: 20, padding: "12px 14px" }}>
              <div style={{ color: col as string, fontWeight: 700, fontSize: 30, textAlign: "center", marginBottom: 10 }}>{title as string}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
                {(items as string[]).map((n) => (
                  <div key={n} style={{ background: i ? COL.glow : "#fff", color: "#000", border: "4px solid #000", borderRadius: 14, padding: "4px 14px", fontWeight: 700, fontSize: 34 }}>
                    {n}{i === 0 ? <span style={{ fontSize: 28, color: "#333" }}> f {states[n].f}</span> : ""}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {showOthers && (
        <div style={{ position: "absolute", left: 40, right: 40, top: 1290, ...FF, opacity: eo(prog(t, E.others, E.others + 0.5)) }}>
          <div style={{ background: "#0D1113", border: `4px solid ${COL.glow}`, borderRadius: 20, padding: "12px 18px" }}>
            <div style={{ color: "#fff", fontWeight: 700, fontSize: 32, textAlign: "center", marginBottom: 8 }}>Our path: <span style={{ color: COL.glow }}>13</span>.  All 7 other routes:</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
              {PL.others.map((c, i) => (
                <div key={i} style={{ opacity: eo(prog(t, E.others + 0.6 + i * 0.3, E.others + 0.9 + i * 0.3)), background: "#1A2023", border: "3px solid #4A5358", borderRadius: 12, padding: "2px 12px", fontWeight: 700, fontSize: 30, color: "#fff" }}>
                  {PL.otherPaths[i].split("").join("-")}<span style={{ color: COL.red }}> = {c}</span>
                </div>
              ))}
            </div>
            <div style={{ color: "#9AA3A8", fontWeight: 500, fontSize: 26, textAlign: "center", marginTop: 8 }}>All longer than 13</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
function EDGE_FOUND(n: string) {
  return n === "S" ? E.pickS : n === "A" || n === "B" ? E.chipsAB : n === "C" || n === "D" ? E.chipsCD : E.Gfound;
}

/* ------------------------------------------------------------------ main body */
const Body: React.FC<{ t: number }> = ({ t }) => {
  const [fx, fy, s] = camAt(t);
  const cam = `translate(540 960) scale(${s}) translate(${-fx} ${-fy})`;
  const bodyOp = eo(prog(t, 9.0, 10.0));
  const introLit = 1 - prog(t, 10.0, 11.6);
  const k8 = Math.round(K8 * eio(prog(t, E.kramp0, E.kramp1)));
  const l8On = t >= E.kramp0 - 0.2 && t < ST[10] - 0.1;
  const l8Op = eo(prog(t, E.kramp0 - 0.2, E.kramp0 + 0.5)) * (1 - prog(t, ST[10] - 0.7, ST[10] - 0.1));
  const rep = t >= E.rs0 - 0.6;
  // replay
  const tt = CT.T.s0 + prog(t, E.rs0, E.rs1) * (CT.T.s1 - CT.T.s0);
  let kRep = 0;
  { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (CT.ct[m] <= tt) lo = m + 1; else hi = m; } kRep = lo; }
  const kD = Math.floor(CT.dord.length * eio(prog(t, E.dij0, E.dij1)));
  const aOp = clamp(1 - prog(t, E.dij0 - 0.3, E.dij0 + 0.1) + prog(t, E.same, E.same + 0.5));
  const repIn = eo(prog(t, E.rs0 - 0.5, E.rs0 + 0.3)) * (1 - prog(t, E.cta + 0.6, E.cta + 1.6) * 0);
  const pp = eio(prog(t, E.rp0, E.rp1));
  const hot = (kRep > 0 && kRep < N) ? 14 : 0;

  // world overlay timings
  const pinS = eb(prog(t, E.pinS, E.pinS + 0.45)), pinG = eb(prog(t, E.pinG, E.pinG + 0.45));
  const pinsOn = t < ST[10] + 1 || rep;
  const routesA = t < ST[1] + 0.6 ? 1 - prog(t, ST[1] - 0.4, ST[1] + 0.6) : 0;
  const nRoutesDrawn = t < E.routesFast ? 0 : Math.min(5, Math.floor((t - E.routesFast) / 0.8) + 1);
  const spagStep = (ST[2] + DU[2] - E.spag - 0.8) / 60;
  const spagOn = t >= E.spag && t < ST[3] + 0.3;
  const spagOut = 1 - prog(t, ST[3] - 0.5, ST[3] + 0.3);
  const ptsOn = t >= E.pts && t < ST[2] + 1.5;
  const ptsOut = 1 - prog(t, ST[2] - 0.2, ST[2] + 1.3);
  const q3On = t >= E.q3a && t < ST[4] + 0.5;
  const q3Out = 1 - prog(t, ST[4] - 0.4, ST[4] + 0.4);
  const hLine = eo(prog(t, E.h0, E.h0 + 1.3));
  const lineOn = t >= E.h0 && t < ST[8] - 0.3;
  const lineOut = 1 - prog(t, ST[8] - 1.0, ST[8] - 0.3);
  const bird = headOn([CT.S, CT.G], [0, STRAIGHT], STRAIGHT, eio(prog(t, E.h0, E.h0 + 3.6)));
  const routeP = eio(prog(t, E.p5a, E.p5a + 2.2));
  const routeOn = t >= E.p5a && t < ST[8] - 0.3;
  const subP = eio(prog(t, E.p6b, E.p6b + 1.9));
  const xOn = t >= E.p6a && t < ST[8] - 0.3;
  const midRoute = headOn(ROUTE, RCUM, RTOT, 0.5);
  const midLine = [(SPt[0] + GPt[0]) / 2, (SPt[1] + GPt[1]) / 2];

  // frontier (L8/L9)
  const closedSet = new Set<number>();
  for (let i = 0; i < k8; i++) closedSet.add(CT.order[i][0]);
  const open = new Set<number>();
  if (l8On) closedSet.forEach((u) => ADJ[u].forEach((v) => { if (!closedSet.has(v)) open.add(v); }));

  const capsOn = CAP_ITEMS.find((c) => t >= c.a && t < c.b + 0.04);

  return (
    <AbsoluteFill style={{ background: COL.bg, opacity: bodyOp }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <GlowDefs />
        <g transform={cam}>
          <CityBase litK={introLit > 0 ? N : l8On ? k8 : rep ? kRep : 0} litOp={0.7 * (introLit > 0 ? introLit : l8On ? l8Op : rep ? repIn * aOp : 0)} />
          {/* end of intro: all lit, then fades */}
          {introLit > 0 && <SearchGlow order={CT.order} k={N} color={COL.glow} core={COL.core} opacity={introLit} />}
          {introLit > 0 && <g opacity={introLit}><path d={PATH_D} stroke="#000" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={PATH_D} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>}
          {/* L8 */}
          {l8On && <SearchGlow order={CT.order} k={k8} color={COL.glow} core={COL.core} opacity={l8Op} hotN={6} />}
          {l8On && Array.from(open).map((v) => <circle key={v} cx={P[v][0]} cy={P[v][1]} r={5.5 / s} fill="#fff" stroke="#000" strokeWidth={1.5 / s} opacity={l8Op} />)}
          {l8On && t >= E.arrows && (() => {
            const items = CT.order.slice(K8 - 46, K8);
            return items.map(([c, p], i) => {
              if (p < 0) return null;
              const a = P[c], b = P[p], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * (180 / Math.PI);
              const o = eo(prog(t, E.arrows + i * 0.04, E.arrows + i * 0.04 + 0.3));
              return (
                <g key={c} transform={`translate(${a[0]},${a[1]}) rotate(${ang}) scale(${1 / s})`} opacity={o}>
                  <path d="M0,0 L22,0 M22,0 L13,-6 M22,0 L13,6" stroke="#000" strokeWidth={7} strokeLinecap="round" fill="none" />
                  <path d="M0,0 L22,0 M22,0 L13,-6 M22,0 L13,6" stroke={COL.g} strokeWidth={3.5} strokeLinecap="round" fill="none" />
                </g>
              );
            });
          })()}

          {/* L0 routes */}
          {routesA > 0 && (
            <g opacity={routesA}>
              <path d={routeD(CT.routes[0])} pathLength={1} strokeDasharray={`${eio(prog(t, E.route0, E.route0 + 2.8))} 1`} stroke={ROUTE_COLORS[0]} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {Array.from({ length: nRoutesDrawn }).map((_, i) => (
                <path key={i} d={routeD(CT.routes[i + 1])} pathLength={1} strokeDasharray={`${eio(prog(t, E.routesFast + i * 0.8, E.routesFast + i * 0.8 + 0.8))} 1`} stroke={ROUTE_COLORS[(i + 1) % 6]} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity={0.9} />
              ))}
            </g>
          )}
          {/* L1 points and road lengths */}
          {ptsOn && (
            <g opacity={ptsOut}>
              {NEAR_EDGES.map(([a, b], i) => <path key={i} d={seg(a, b)} stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={eo(prog(t, E.pts + (i % 12) * 0.08, E.pts + (i % 12) * 0.08 + 0.4))} />)}
              {NEAR.map((v, i) => <circle key={v} cx={P[v][0]} cy={P[v][1]} r={6 / s} fill="#fff" stroke="#000" strokeWidth={2 / s} opacity={eo(prog(t, E.pts + (i % 14) * 0.07, E.pts + (i % 14) * 0.07 + 0.4))} />)}
              {TAG_EDGES.map(([a, b], i) => {
                const o = eo(prog(t, E.tags + i * 0.22, E.tags + i * 0.22 + 0.4));
                const mx = (P[a][0] + P[b][0]) / 2, my = (P[a][1] + P[b][1]) / 2, len = dist(P[a], P[b]);
                return (
                  <g key={i} transform={`translate(${mx},${my}) scale(${1 / s})`} opacity={o}>
                    <rect x={-27} y={-22} width={54} height={40} rx={12} fill="#0D1113" stroke={COL.gold} strokeWidth={3} />
                    <text textAnchor="middle" y={9} fontSize={26} fontWeight={700} fill="#fff" style={FF}>{Math.round(len)}</text>
                  </g>
                );
              })}
            </g>
          )}
          {/* L2 spaghetti */}
          {spagOn && (
            <g opacity={spagOut}>
              {CT.routes.map((r, i) => (
                <path key={i} d={routeD(r)} pathLength={1} strokeDasharray={`${eio(prog(t, E.spag + i * spagStep, E.spag + i * spagStep + 0.7))} 1`} stroke={ROUTE_COLORS[i % 6]} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity={0.55} />
              ))}
            </g>
          )}
          {/* L3: roads ahead */}
          {q3On && (
            <g opacity={q3Out}>
              {ADJ[CT.S].map((v) => <path key={v} d={seg(CT.S, v)} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={eo(prog(t, E.q3a, E.q3a + 0.4))} />)}
              {ADJ[CT.S].map((v, i) => <WTag key={v} x={mix(SPt[0], P[v][0], 1.5)} y={mix(SPt[1], P[v][1], 1.5) - 10 / s} s={s} color={COL.gold} o={eb(prog(t, E.q3b + i * 0.2, E.q3b + i * 0.2 + 0.4))}>?</WTag>)}
            </g>
          )}
          {/* L4+ straight line (guess) */}
          {lineOn && (
            <g opacity={lineOut}>
              <line x1={SPt[0]} y1={SPt[1]} x2={mix(SPt[0], GPt[0], hLine)} y2={mix(SPt[1], GPt[1], hLine)} stroke={COL.h} strokeWidth={7} strokeDasharray="22 14" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {t < E.p5a && <g transform={`translate(${bird[0]},${bird[1]}) scale(${1 / s})`}><path d="M-26,4 Q-13,-16 0,4 Q13,-16 26,4" stroke="#000" strokeWidth={9} fill="none" strokeLinecap="round" /><path d="M-26,4 Q-13,-16 0,4 Q13,-16 26,4" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" /></g>}
              {t >= E.p5a && <WTag x={midLine[0] + 90} y={midLine[1] - 20} s={s} color={COL.h} o={eo(prog(t, E.p5a + 1.6, E.p5a + 2.1))}>straight {fmt(STRAIGHT)}</WTag>}
            </g>
          )}
          {/* L5 a bending road */}
          {routeOn && (
            <g opacity={lineOut}>
              <path d={ROUTE_D} pathLength={1} strokeDasharray={`${routeP} 1`} stroke="#000" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <path d={ROUTE_D} pathLength={1} strokeDasharray={`${routeP} 1`} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <WTag x={midRoute[0] - 130} y={midRoute[1]} s={s} color="#fff" o={eo(prog(t, E.p5a + 2.0, E.p5a + 2.5))}>road {fmt(RTOT)}</WTag>
            </g>
          )}
          {/* L6 g and h at a point */}
          {xOn && (
            <g opacity={lineOut}>
              <path d={SUB_D} pathLength={1} strokeDasharray={`${subP} 1`} stroke={COL.g} strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              <circle cx={XP[0]} cy={XP[1]} r={(14 + 4 * Math.sin(t * 6)) / s} fill="#fff" stroke="#000" strokeWidth={5 / s} opacity={eb(prog(t, E.p6a, E.p6a + 0.4))} />
              <line x1={XP[0]} y1={XP[1]} x2={GPt[0]} y2={GPt[1]} stroke={COL.h} strokeWidth={8} strokeDasharray="14 10" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={eo(prog(t, E.p6a, E.p6a + 0.6))} />
            </g>
          )}
          {/* replay glows */}
          {rep && (
            <g opacity={repIn}>
              {t >= E.dij0 - 0.1 && <SearchGlow order={CT.dord} k={kD} color={COL.dij} core="#CFEFFF" hotN={0} opacity={1} />}
              <SearchGlow order={CT.order} k={kRep} color={COL.glow} core={COL.core} hotN={hot} opacity={aOp} />
              {pp > 0 && (
                <g>
                  <path d={PATH_D} stroke="#fff" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" filter="url(#pathGlow)" opacity={0.7} pathLength={1} strokeDasharray={`${pp} 1.01`} />
                  <path d={PATH_D} stroke="#000" strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${pp} 1.01`} />
                  <path d={PATH_D} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${pp} 1.01`} />
                </g>
              )}
            </g>
          )}
          {pinsOn && <Pin x={SPt[0]} y={SPt[1]} s={1 / s} k={rep ? eb(prog(t, E.rs0 - 0.4, E.rs0)) : pinS} color="#FFFFFF" label="START" />}
          {pinsOn && <Pin x={GPt[0]} y={GPt[1]} s={1 / s} k={rep ? eb(prog(t, E.rs0 - 0.4, E.rs0)) : pinG} color={COL.red} label="GOAL" left />}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ top cards (screen space) */
const Cards: React.FC<{ t: number }> = ({ t }) => {
  const routesCount = t < E.route0 ? 0 : t < E.routesFast ? 1 : Math.min(6, Math.floor((t - E.routesFast) / 0.8) + 2);
  const sumTags = t >= E.sumq && t < ST[3] - 0.3;
  const spagCount = t >= E.spag ? Math.min(60, Math.floor((t - E.spag) / ((ST[2] + DU[2] - E.spag - 0.8) / 60)) + 1) : 0;
  const l1 = t >= ST[1] && t < ST[2] - 0.3;
  const l4 = t >= E.h0 - 0.2 && t < ST[5] - 0.2;
  const l5 = t >= E.p5b - 0.3 && t < ST[6] - 0.2;
  const l6 = t >= E.p6a && t < ST[7] - 0.1;
  const l7 = t >= E.f7a && t < ST[8] - 0.4;
  const l8 = t >= E.kramp0 && t < ST[10] - 0.3;
  const k8 = Math.round(K8 * eio(prog(t, E.kramp0, E.kramp1)));
  const openN = (() => {
    if (!l8) return 0;
    const cl = new Set<number>();
    for (let i = 0; i < k8; i++) cl.add(CT.order[i][0]);
    const op = new Set<number>();
    cl.forEach((u) => ADJ[u].forEach((v) => { if (!cl.has(v)) op.add(v); }));
    return op.size;
  })();
  const l9 = t >= E.arrows - 0.4 && t < ST[10] - 0.3;
  const statsOn = t >= E.bar1 - 0.4 && t < E.cta;
  const b1 = eio(prog(t, E.bar1, E.bar1e)), b2 = eio(prog(t, E.dij0, E.dij1));
  const cta = t >= E.cta;
  const Q = (o: number) => ({ opacity: o, transform: `translateY(${(1 - o) * 14}px)` });
  return (
    <>
      {routesCount > 0 && t < ST[1] + 0.3 && (
        <Pill color={COL.gold} dark style={{ left: 90, top: 150, fontSize: 38, ...Q(eo(prog(t, E.route0, E.route0 + 0.5))) }}>routes tried: {routesCount}</Pill>
      )}
      {l1 && <Card style={{ left: 30, width: 700, top: 120, ...Q(eo(prog(t, E.pts, E.pts + 0.5))) }}><div style={{ fontWeight: 700, fontSize: 40 }}>points <span style={{ color: "#777" }}>+</span> roads <span style={{ color: "#777" }}>+</span> <span style={{ color: "#C98B00" }}>road lengths</span></div></Card>}
      {sumTags && (
        <Card style={{ left: 30, width: 700, top: 130, ...Q(eo(prog(t, E.sumq, E.sumq + 0.4))) }} accent={COL.gold}>
          <div style={{ fontWeight: 700, fontSize: 42 }}>{TAG_EDGES.slice(0, 5).map((e) => Math.round(dist(P[e[0]], P[e[1]]))).join(" + ")} + ... = ?</div>
        </Card>
      )}
      {t >= E.spag && t < ST[3] - 0.2 && (
        <Pill color={COL.gold} dark style={{ left: 60, right: 60, top: 1500, textAlign: "center", fontSize: 40, opacity: eo(prog(t, E.spag, E.spag + 0.5)) }}>possible routes: {spagCount}... and millions more</Pill>
      )}
      {l4 && (
        <Card style={{ left: 30, width: 560, top: 120, ...Q(eo(prog(t, E.h0, E.h0 + 0.5))) }} accent={COL.h}>
          <div style={{ fontWeight: 700, fontSize: 40 }}>{t >= E.hname ? "heuristic" : "a guess"}{t >= E.hcall ? <span style={{ color: COL.h }}>  =  h</span> : ""}</div>
          <div style={{ fontWeight: 500, fontSize: 26, color: "#333" }}>straight line to the goal</div>
        </Card>
      )}
      {l5 && (
        <Card style={{ left: 30, width: 700, top: 120, ...Q(eo(prog(t, E.p5b - 0.3, E.p5b + 0.3))) }} accent={COL.h}>
          <div style={{ fontWeight: 700, fontSize: 38 }}><span style={{ color: COL.h }}>h {fmt(STRAIGHT)}</span> ≤ <span>real road {fmt(RTOT)}</span></div>
          <div style={{ fontWeight: 500, fontSize: 26, color: "#333" }}>the guess is never too big</div>
        </Card>
      )}
      {l6 && (
        <Card style={{ left: 30, width: 700, top: 120, ...Q(eo(prog(t, E.p6a, E.p6a + 0.5))) }} accent={COL.g}>
          <div style={{ fontWeight: 700, fontSize: 38 }}>
            <span style={{ color: COL.h, opacity: 1 }}>h {fmt(X_H)}</span>{"  "}
            <span style={{ opacity: eo(prog(t, E.p6c - 0.3, E.p6c + 0.3)), color: COL.g }}>g {fmt(X_G)}</span>
          </div>
          <div style={{ fontWeight: 500, fontSize: 26, color: "#333" }}>{t < E.p6b ? "close to the goal..." : t < E.p6c ? "...but far from the start" : "g = distance travelled"}</div>
        </Card>
      )}
      {l7 && (
        <Card style={{ left: 30, width: 700, top: 110, ...Q(eo(prog(t, E.f7a, E.f7a + 0.5))) }} accent={t >= E.f7c ? COL.gold : COL.glow}>
          <div style={{ fontWeight: 700, fontSize: 52 }}>
            <span style={{ color: COL.g }}>g</span> + <span style={{ color: COL.h }}>h</span> = <span style={{ opacity: eo(prog(t, E.f7b, E.f7b + 0.4)) }}>f</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 36, opacity: eo(prog(t, E.f7b, E.f7b + 0.4)) }}>
            <span style={{ color: COL.g }}>{fmt(X_G)}</span> + <span style={{ color: COL.h }}>{fmt(X_H)}</span> = {fmt(X_G + X_H)}
          </div>
          {t >= E.f7c && <div style={{ fontWeight: 700, fontSize: 28, color: "#0A9D4E" }}>smallest f is checked next</div>}
        </Card>
      )}
      {l8 && (
        <div style={{ position: "absolute", left: 40, right: 40, top: 110, display: "flex", gap: 20, ...FF, opacity: eo(prog(t, E.lists - 0.2, E.lists + 0.5)) }}>
          {[["WAITING LIST", "found, not checked", openN, "#fff", t >= E.waitHi && t < E.doneHi], ["DONE LIST", "already checked", k8, COL.glow, t >= E.doneHi]].map(([ti, sub, n, col, hi], i) => (
            <div key={i} style={{ flex: 1, background: "#0D1113", border: `5px solid ${col as string}`, borderRadius: 20, padding: "8px 8px", textAlign: "center", boxShadow: hi ? `0 0 34px ${col as string}` : "none" }}>
              <div style={{ color: col as string, fontWeight: 700, fontSize: 30 }}>{ti as string}</div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 48 }}>{n as number}</div>
              <div style={{ color: "#9AA3A8", fontWeight: 500, fontSize: 24 }}>{t >= E.names ? (i === 0 ? "open list" : "closed list") : (sub as string)}</div>
            </div>
          ))}
        </div>
      )}
      {l9 && (
        <Card style={{ left: 120, right: 120, top: 330, ...Q(eo(prog(t, E.arrows - 0.4, E.arrows + 0.3))) }} accent={COL.g}>
          <div style={{ fontWeight: 700, fontSize: 36 }}><span style={{ color: COL.g }}>→</span> came from</div>
          <div style={{ fontWeight: 500, fontSize: 25, color: "#333" }}>every point remembers its parent</div>
        </Card>
      )}
      {statsOn && (
        <div style={{ position: "absolute", left: 50, right: 50, top: 1220, ...FF, opacity: eo(prog(t, E.bar1 - 0.4, E.bar1)) }}>
          <div style={{ background: "#0D1113", border: "5px solid #fff", borderRadius: 22, padding: "14px 20px" }}>
            <div style={{ color: "#9AA3A8", fontWeight: 500, fontSize: 26, marginBottom: 8 }}>points checked (map has {fmt(CT.nMap)})</div>
            {[["A*", b1, CT.nAstar, COL.glow], ["Dijkstra", b2, CT.nDijkstra, COL.dij]].map(([nm, p, tot, col], i) => (
              <div key={i} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#fff", fontWeight: 700, fontSize: 32 }}>
                  <span>{nm as string}{i === 1 && <span style={{ color: "#9AA3A8", fontWeight: 500, fontSize: 24 }}>  (no guess)</span>}</span>
                  <span style={{ color: col as string }}>{fmt((p as number) * (tot as number))}</span>
                </div>
                <div style={{ height: 22, background: "#232A2D", borderRadius: 11, overflow: "hidden" }}>
                  <div style={{ width: `${((p as number) * (tot as number)) / CT.nMap * 100}%`, height: "100%", background: col as string, borderRadius: 11 }} />
                </div>
              </div>
            ))}
            {t >= E.same && <div style={{ color: COL.glow, fontWeight: 700, fontSize: 32, textAlign: "center", opacity: eo(prog(t, E.same, E.same + 0.5)) }}>same shortest path, {Math.round((1 - CT.nAstar / CT.nDijkstra) * 100)}% fewer points</div>}
          </div>
        </div>
      )}
      {cta && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 130, textAlign: "center", ...FF, opacity: eo(prog(t, E.cta, E.cta + 0.5)) }}>
          <div style={{ display: "inline-block", background: "#fff", border: "5px solid #000", borderRadius: 22, boxShadow: `7px 7px 0 ${COL.glow}`, padding: "12px 30px", fontWeight: 700, fontSize: 44 }}>Follow for the next algorithm</div>
        </div>
      )}
    </>
  );
};

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CAP_ITEMS.find((x) => t >= x.a && t < x.b + 0.04);
  if (!c) return null;
  const hideForCta = t >= E.cta + 0.3;
  if (hideForCta) return null;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 1765, textAlign: "center", ...FF, fontWeight: 700, fontSize: 58, lineHeight: 1.15, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill", opacity: eo(prog(t, c.a, c.a + 0.12)) }}>
      {c.text}
    </div>
  );
};

export const AStarMain: React.FC = () => {
  loadFonts();
  const t = useCurrentFrame() / FPS;
  const total = PL.TOTAL;
  const fade = 1 - prog(t, total - 0.8, total);
  const bottomScrim = t >= ST[0] - 0.3 && t < E.cta + 0.3;
  const showSmall = t >= E.sm_in && t < E.rs0 + 0.4;
  return (
    <AbsoluteFill style={{ background: COL.bg }}>
      <AbsoluteFill style={{ opacity: fade }}>
        <Sequence from={0} durationInFrames={Math.round(10 * FPS)}><AStarIntro /></Sequence>
        {t >= 8.9 && <Body t={t} />}
        {showSmall && <SmallMap t={t} />}
        {bottomScrim && <div style={{ position: "absolute", left: 0, right: 0, top: 1640, height: 280, background: "linear-gradient(to bottom, rgba(7,9,10,0), rgba(7,9,10,0.55))" }} />}
        {t >= ST[0] - 0.3 && <Cards t={t} />}
        {t >= ST[0] - 0.3 && <Captions t={t} />}
      </AbsoluteFill>
      <Audio src={staticFile("dt_astar2/voice.mp3")} volume={1} />
      <Audio src={staticFile("dt_astar2/main_sfx.mp3")} volume={0.9} />
      <Audio src={staticFile("dt_astar/music.mp3")} loop volume={(f) => { const tt = f / FPS; return 0.09 * eo(prog(tt, 9, 12)) * (1 - prog(tt, total - 2.5, total)); }} />
    </AbsoluteFill>
  );
};
