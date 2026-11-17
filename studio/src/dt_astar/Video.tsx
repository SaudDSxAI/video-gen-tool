import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import graph from "../../public/dt_astar/graph.json";
import { FONT, loadFonts } from "./fonts";

const FPS = 30, W = 1080, H = 1920;
export const ASTAR_TOTAL = 147 * FPS;
const G = graph as { pts: number[][]; edges: number[][]; S: number; G: number; order: number[][]; relax: number[][]; path: number[]; cost: number; river: number[][]; parks: number[][] };
const N = G.order.length;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const eio = (p: number) => Easing.inOut(Easing.cubic)(clamp(p));
const eo = (p: number) => Easing.out(Easing.cubic)(clamp(p));
const eb = (p: number) => Easing.out(Easing.back(1.8))(clamp(p));
// show between a and b with soft fade
const on = (t: number, a: number, b: number) => Math.min(eo(prog(t, a, a + 0.4)), 1 - prog(t, b - 0.35, b));

const C = {
  bg: "#0A0C0B", grey: "#9EA1A4", ink: "#000000", white: "#FFFFFF",
  g: "#3B8CFF", h: "#FF7A1A", ok: "#1CA046", yel: "#FFCF00",
};
/* background sounds are kept low so the voice is always clear */
const SFX_GAIN = 0.5;
const FF: React.CSSProperties = { fontFamily: FONT };

/* voice line starts (from voice3/timing.json); voice begins after an 8 s silent search intro */
const VS = [8.0, 20.268, 28.895, 34.645, 41.131, 47.168, 56.19, 65.071, 70.371, 76.847, 83.817, 90.627, 95.134, 106.536, 111.786, 118.042, 120.701, 131.814, 144.087];
const VD = [11.968, 8.327, 5.45, 6.186, 5.738, 8.721, 8.581, 5.001, 6.176, 6.67, 6.51, 4.208, 11.101, 4.95, 5.956, 2.359, 10.813, 11.973, 1.5];
const INTRO = 8.0;
const CAPTION_TEXT = [
  "Imagine you're standing at one point on a map, and you want to reach another point while covering the shortest possible distance. How would you find the best route? This is exactly what the A* algorithm does.",
  "Let's say this is our START, and that is our GOAL. There are several roads connecting different points, and each road has a distance.",
  "From where we're standing, we have several possible roads to take. But which one should we choose?",
  "Instead of choosing randomly, A* gives each possible point a score based on two things.",
  "First, how far have we already travelled from the START to reach this point? We call this g.",
  "Second, how far do we think we still need to travel to reach the GOAL? We estimate this using the straight-line distance. We call this h.",
  "Now, add these two distances. f = g + h. This gives us an estimated total distance if we travel through this point.",
  "A* chooses the point with the lowest score, because it looks like the most promising route.",
  "Now, from that point, it checks all the nearby points we can reach directly, and calculates their scores.",
  "Points we found but have not checked yet wait in the OPEN list. Points we finished go in the CLOSED list.",
  "If it finds a shorter way to reach a point we've already discovered, it updates the distance and remembers the new route.",
  "Then it picks the point with the lowest score again, and repeats the process.",
  "Look at how it's moving towards the GOAL. It's not exploring every possible direction equally. It's prioritising routes that look shorter. Green points were checked first, yellow ones later.",
  "This continues until the GOAL itself is selected as the point with the lowest score.",
  "Now, using the routes it saved along the way, A* traces backwards from the GOAL to the START.",
  "And there we have it. The shortest route!",
  "But why does A* find the shortest route? Because our straight-line estimate can never be greater than the actual road distance. So, it never overestimates how far the GOAL is.",
  "On this map, A* checked just 802 points out of 1,952. Dijkstra's algorithm checked all of them to find the same shortest route. That's much less work!",
  "Follow for the next algorithm.",
];
// split every line into short caption chunks timed by character count
const CAPS: { a: number; b: number; text: string }[] = [];
CAPTION_TEXT.forEach((txt, i) => {
  const sentences = txt.match(/[^.?]+[.?]?/g)!.map((s) => s.trim()).filter(Boolean);
  const chunks: string[] = [];
  sentences.forEach((s) => {
    const words = s.split(" ");
    if (words.length <= 10) { chunks.push(s); return; }
    const parts = s.split(/(?<=,)\s+/);
    let cur = "";
    parts.forEach((p) => { if ((cur + " " + p).trim().split(" ").length > 10 && cur) { chunks.push(cur.trim()); cur = p; } else cur = (cur + " " + p).trim(); });
    if (cur) chunks.push(cur);
  });
  const total = chunks.reduce((a, c) => a + c.length, 0);
  let t = VS[i];
  chunks.forEach((c) => { const d = (c.length / total) * VD[i]; CAPS.push({ a: t, b: t + d, text: c }); t += d; });
});

/* ---------- facts computed from the real A* run ---------- */
const S = G.pts[G.S], GL = G.pts[G.G];
const HMAX = Math.hypot(S[0] - GL[0], S[1] - GL[1]);
const PP = G.path.map((i) => G.pts[i]);
const CUM = PP.map(() => 0);
for (let i = 1; i < PP.length; i++) CUM[i] = CUM[i - 1] + Math.hypot(PP[i][0] - PP[i - 1][0], PP[i][1] - PP[i - 1][1]);
const TOTAL = CUM[PP.length - 1];
const idxAt = (f: number) => { for (let i = 0; i < CUM.length; i++) if (CUM[i] >= f * TOTAL) return i; return CUM.length - 1; };
const XI = idxAt(0.38), PM = idxAt(0.5);
const X = PP[XI], gX = Math.round(CUM[XI] / 10), hX = Math.round(Math.hypot(X[0] - GL[0], X[1] - GL[1]) / 10);
const M = PP[PM], mStraight = Math.round(Math.hypot(M[0] - GL[0], M[1] - GL[1]) / 10), mRoad = Math.round((TOTAL - CUM[PM]) / 10);

/* ---------- timeline ---------- */
const T = {
  pinS: VS[1] + 1.4, pinG: VS[1] + 2.8, dots: VS[1] + 4.8,
  roads: VS[2], formula: VS[3] + 0.4,
  gDemo: VS[4] + 0.5, hDemo: VS[5] + 0.5, fDemo: VS[6] + 0.3,
  steps: VS[7], slowEnd: VS[12], fastEnd: VS[13] - 0.8,
  lists: VS[9], closedCard: VS[9] + 3.6,
  stop: VS[13] + 1.8, back0: VS[14] + 0.3, back1: VS[14] + 5.3,
  why: VS[16], stats: VS[17], end: VS[18],
};
const SLOW_N = 60;
const kOf = (t: number) => {
  if (t < T.steps) return 0;
  if (t < T.slowEnd) return Math.floor(((t - T.steps) / (T.slowEnd - T.steps)) * SLOW_N);
  if (t < T.fastEnd) return Math.floor(SLOW_N + (N - SLOW_N) * eio((t - T.slowEnd) / (T.fastEnd - T.slowEnd)));
  return N;
};
// silent intro: the whole search runs fast, then the path, then it clears
const I = { pin: 0.5, s0: 1.2, s1: 5.6, p0: 5.7, p1: 7.0, out: 7.3 };
const kIntro = (t: number) => (t < I.s0 ? 0 : Math.floor(N * eio(prog(t, I.s0, I.s1))));

/* ---------- colours ---------- */
const STOPS = [[28, 160, 70], [150, 205, 30], [255, 207, 0]];
const colAt = (p: number) => {
  const s = p * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(s)), f = s - i;
  return `rgb(${STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f)).join(",")})`;
};
const BUCKETS = 12;
const seg = (a: number, b: number) => `M${G.pts[a][0]},${G.pts[a][1]}L${G.pts[b][0]},${G.pts[b][1]}`;

/* ---------- sounds ---------- */
type Snd = { at: number; src: string; vol: number; dur?: number };
const SOUNDS: Snd[] = [];
const sfx = (at: number, file: string, vol: number) => SOUNDS.push({ at, src: `dt_astar/sfx/${file}.wav`, vol });
const noteIdx = (e: number[]) => clamp(Math.round((1 - (e[3] - e[2]) / HMAX) * 14), 0, 14) | 0;
const note = (at: number, idx: number, vol: number, kind: "n" | "b" = "n") =>
  SOUNDS.push({ at, src: `dt_astar/notes/${kind}${String(idx).padStart(2, "0")}.wav`, vol, dur: kind === "b" ? 0.45 : 0.22 });
// ---- silent intro: pins, search melody, path arpeggio
sfx(0.3, "swish_fast_1", 0.12);
sfx(I.pin, "ui_pop_1", 0.15); sfx(I.pin + 0.3, "ui_pop_2", 0.15);
for (let at = I.s0; at < I.s1; at += 0.07) {
  const k = kIntro(at);
  note(at, noteIdx(G.order[Math.max(0, Math.min(N - 1, k - 1))]), 0.12);
}
for (let at = I.p0, j = 0; at < I.p1; at += 0.09, j++) note(at, Math.min(14, Math.round(((at - I.p0) / (I.p1 - I.p0)) * 14)), 0.14, "b");
SOUNDS.push({ at: I.p1 + 0.05, src: "dt_astar/notes/finale.wav", vol: 0.2, dur: 1.4 });
sfx(7.6, "swish_fast_1", 0.10);
// ---- story cues
sfx(T.pinS, "ui_pop_1", 0.16); sfx(T.pinG, "ui_pop_2", 0.16);
sfx(T.dots, "ui_confirm_1", 0.10);
sfx(T.roads, "ui_pop_1", 0.12);
sfx(T.formula, "ui_confirm_1", 0.16);
sfx(VS[4] + 0.1, "ui_pop_1", 0.12);
sfx(T.gDemo, "ui_pop_1", 0.14); sfx(T.hDemo, "ui_pop_2", 0.14); sfx(T.fDemo, "ui_confirm_1", 0.16);
sfx(T.lists, "ui_pop_1", 0.14); sfx(T.closedCard, "ui_pop_2", 0.14);
[VS[7], VS[8], VS[10], VS[11]].forEach((a) => sfx(a, "ui_pop_1", 0.12));
// the search melody: one note per step, higher = closer to the goal
for (let i = 1; i <= SLOW_N; i++) {
  const at = T.steps + 0.3 + (i / SLOW_N) * (T.slowEnd - T.steps - 0.3);
  note(at, noteIdx(G.order[Math.min(N - 1, i)]), 0.17);
}
for (let at = T.slowEnd; at < T.fastEnd; at += 0.085) {
  const k = kOf(at);
  note(at, noteIdx(G.order[Math.max(0, Math.min(N - 1, k - 1))]), 0.10);
}
sfx(T.stop, "ui_confirm_1", 0.16); sfx(T.stop + 0.1, "success_chime_1", 0.10);
for (let at = T.back0, j = 0; at < T.back1; at += 0.11, j++) note(at, Math.min(14, Math.round(((at - T.back0) / (T.back1 - T.back0)) * 14)), 0.13, "b");
SOUNDS.push({ at: T.back1 + 0.05, src: "dt_astar/notes/finale.wav", vol: 0.2, dur: 1.4 });
sfx(T.why, "ui_pop_1", 0.14); sfx(T.why + 4.5, "ui_pop_2", 0.14); sfx(T.why + 8.2, "ui_confirm_1", 0.16);
sfx(T.stats, "swish_fast_1", 0.10);
for (let j = 0; j < 12; j++) sfx(T.stats + 1.2 + j * 0.1, "tick", 0.25);
for (let j = 0; j < 14; j++) sfx(T.stats + 6.8 + j * 0.1, "tick", 0.25);
sfx(T.stats + 9.4, "success_chime_1", 0.12); sfx(T.stats + 10.8, "rating_ding_4", 0.14);
sfx(T.end, "ui_pop_1", 0.14);

const Card: React.FC<{ style: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: "absolute", background: C.white, border: `4px solid ${C.ink}`, borderRadius: 18, boxShadow: `6px 6px 0 ${C.ok}`, ...style }}>{children}</div>
);
const Tag: React.FC<{ x: number; y: number; color: string; children: React.ReactNode; o: number; right?: boolean }> = ({ x, y, color, children, o, right }) => (
  <div style={{ position: "absolute", left: right ? undefined : x, right: right ? W - x : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 12}px)`, background: C.white, border: `4px solid ${color}`, borderRadius: 14, boxShadow: `5px 5px 0 ${color}`, padding: "6px 16px", fontWeight: 700, fontSize: 34, color: C.ink, whiteSpace: "nowrap", ...FF }}>{children}</div>
);

const buildSearch = (k: number) => {
  const rel = G.relax.filter((r) => r[0] < k);
  const relaxD = rel.map((r) => seg(r[1], r[2])).join("");
  const closed = new Set<number>();
  const closedD: string[] = Array.from({ length: BUCKETS }, () => "");
  for (let i = 0; i < k; i++) {
    const [u, p] = G.order[i];
    closed.add(u);
    if (i > 0 && p >= 0) closedD[Math.min(BUCKETS - 1, Math.floor((i / N) * BUCKETS))] += seg(p, u);
  }
  const open = new Set<number>();
  rel.forEach((r) => { if (!closed.has(r[2])) open.add(r[2]); });
  return { relaxD, closedD, openN: k === 0 ? 1 : open.size };
};

const SEARCH_STEPS = [
  { n: 1, txt: "Pick the lowest f", a: VS[7], b: VS[8] },
  { n: 2, txt: "Check nearby points", a: VS[8], b: VS[10] },
  { n: 3, txt: "Shorter way? Update", a: VS[10], b: VS[11] },
  { n: 4, txt: "Pick again, repeat", a: VS[11], b: VS[12] },
];
const S_EDGES = G.edges.filter(([a, b]) => a === G.S || b === G.S);

export const AStarVideo: React.FC = () => {
  loadFonts();
  const t = useCurrentFrame() / FPS;
  const intro = t < INTRO;

  const base = useMemo(() => G.edges.map(([a, b]) => seg(a, b)).join(""), []);
  const dotsD = useMemo(() => G.pts.map((p) => `M${p[0]},${p[1]}h0`).join(""), []);
  const k = intro ? kIntro(t) : kOf(t);
  const slow = !intro && t >= T.steps && t < T.slowEnd;
  const searching = intro ? (t >= I.s0 && t < I.p0) : (t >= T.steps && t < T.stop);
  const introFade = intro ? 1 - prog(t, I.out, INTRO) : 1;
  const dim = intro ? introFade : 1 - 0.55 * prog(t, T.stats - 0.3, T.stats + 0.6);

  const { relaxD, closedD, openN } = useMemo(() => buildSearch(k), [k]);

  const cur = G.order[Math.max(0, Math.min(N - 1, k - 1))];
  const cu = G.pts[cur[0]];
  const nb = slow && k > 0 ? G.relax.filter((r) => r[0] === k - 1) : [];

  // path drawn backwards GOAL -> START (main) and forward START -> GOAL (intro)
  const bp = eio(prog(t, T.back0, T.back1));
  const rev = [...PP].reverse();
  const revD = "M" + rev.map((p) => `${p[0]},${p[1]}`).join("L");
  const headOf = (arr: number[][], p: number) => {
    let acc = 0, head = arr[0];
    for (let i = 1; i < arr.length; i++) {
      const len = Math.hypot(arr[i][0] - arr[i - 1][0], arr[i][1] - arr[i - 1][1]);
      if (acc + len >= p * TOTAL) { const f = (p * TOTAL - acc) / len; return [arr[i - 1][0] + (arr[i][0] - arr[i - 1][0]) * f, arr[i - 1][1] + (arr[i][1] - arr[i - 1][1]) * f]; }
      acc += len; head = arr[i];
    }
    return head;
  };
  const head = headOf(rev, bp);
  const ip = intro ? eio(prog(t, I.p0, I.p1)) : 0;
  const pathFull = "M" + PP.map((p) => `${p[0]},${p[1]}`).join("L");
  const subToGoal = "M" + PP.slice(PM).map((p) => `${p[0]},${p[1]}`).join("L");
  const subFromS = "M" + PP.slice(0, XI + 1).map((p) => `${p[0]},${p[1]}`).join("L");

  const mapIn = eo(prog(t, 0, 0.7));
  const titleO = eo(prog(t, INTRO, INTRO + 0.6));
  const pinIntro = (a: number) => eb(prog(t, a, a + 0.45)) * (1 - prog(t, I.out, INTRO));
  const pinMain = (a: number) => eb(prog(t, a, a + 0.45));
  const fIn = eo(prog(t, T.formula, T.formula + 0.5));
  const fade = 1 - prog(t, 146, 147);

  // demos
  const gO = on(t, T.gDemo, VS[7] - 0.2), hO = on(t, T.hDemo, VS[7] - 0.2), fO = on(t, T.fDemo, VS[7] + 2.4);
  const gDraw = eio(prog(t, T.gDemo, T.gDemo + 1.6));
  const hDraw = eo(prog(t, T.hDemo, T.hDemo + 1.0));
  const dotsO = on(t, T.dots, VS[2] + 0.5);
  const qO = on(t, T.roads + 0.3, VS[3] - 0.2);
  const whyO = on(t, T.why, T.stats - 0.2);
  const whyStraight = eo(prog(t, T.why + 0.5, T.why + 1.5));
  const whyRoad = eo(prog(t, T.why + 4.5, T.why + 5.2));

  // formula card state follows the voice
  const showG = t >= VS[4] + 2.6, showH = t >= VS[5] + 3.4, showF = t >= VS[6] + 0.5;
  const subLabel = t < T.gDemo ? "score of a point" : t < T.hDemo ? "g = distance travelled" : t < T.fDemo ? "h = straight line to GOAL" : "f = estimated total";

  // stats bars: A* first, Dijkstra second (same order as the voice)
  const sp = t - T.stats;
  const aBar = eio(prog(sp, 1.2, 2.4)), dBar = eio(prog(sp, 6.8, 8.2));
  const caps = !intro ? CAPS.find((c) => t >= c.a && t < c.b + 0.05) : undefined;

  const stepsO = on(t, T.steps - 0.2, T.slowEnd);
  const listsO = on(t, T.lists, T.stop + 6);
  const legendO = on(t, VS[12] + 6.0, T.stop + 1);
  const stopO = on(t, T.stop + 0.2, T.back0 + 0.5);
  const doneO = on(t, VS[15], VS[16] - 0.2);

  const pinsList = [
    { p: S, c: C.white, l: "START", s: intro ? pinIntro(I.pin) : pinMain(T.pinS) },
    { p: GL, c: "#FF4D2E", l: "GOAL", s: intro ? pinIntro(I.pin + 0.3) : pinMain(T.pinG) },
  ];

  return (
    <AbsoluteFill style={{ background: C.bg, ...FF }}>
      <AbsoluteFill style={{ opacity: fade }}>
        <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
          <g opacity={mapIn}>
            <path d={"M" + G.river.map((p) => `${p[0]},${p[1] - 46}`).join("L") + "L" + [...G.river].reverse().map((p) => `${p[0]},${p[1] + 46}`).join("L") + "Z"} fill="#181B1C" />
            {G.parks.map((q, i) => <ellipse key={i} cx={q[0]} cy={q[1]} rx={q[2] - 14} ry={q[3] - 14} fill="#121515" />)}
          </g>
          <path d={base} stroke={C.grey} strokeWidth={1.5} fill="none" opacity={mapIn * 0.55} strokeLinecap="round" />
          {dotsO > 0 && <path d={dotsD} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={dotsO * 0.85} />}

          <g opacity={dim}>
            <path d={relaxD} stroke="rgb(60,180,70)" strokeWidth={1.4} fill="none" opacity={0.35} strokeLinecap="round" />
            {closedD.map((d, i) => d ? <path key={i} d={d} stroke={colAt(i / (BUCKETS - 1))} strokeWidth={2.6} fill="none" strokeLinecap="round" /> : null)}
          </g>

          {/* intro: path drawn forward, then cleared */}
          {intro && ip > 0 && <g opacity={introFade}>
            <path d={pathFull} stroke="#000" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${ip * TOTAL} ${TOTAL}`} />
            <path d={pathFull} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${ip * TOTAL} ${TOTAL}`} />
          </g>}

          {/* the roads we can take from START */}
          {qO > 0 && S_EDGES.map(([a, b], i) => <line key={i} x1={G.pts[a][0]} y1={G.pts[a][1]} x2={G.pts[b][0]} y2={G.pts[b][1]} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={qO} />)}

          {/* neighbours being checked */}
          {nb.map((r, i) => <g key={i}>
            <line x1={G.pts[r[1]][0]} y1={G.pts[r[1]][1]} x2={G.pts[r[2]][0]} y2={G.pts[r[2]][1]} stroke="#fff" strokeWidth={4} />
            <circle cx={G.pts[r[2]][0]} cy={G.pts[r[2]][1]} r={8} fill="#fff" stroke={C.ink} strokeWidth={3} />
          </g>)}

          {/* g, h demo */}
          {gO > 0 && <path d={subFromS} stroke={C.g} strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${gDraw * CUM[XI]} ${TOTAL}`} opacity={gO} />}
          {hO > 0 && <line x1={X[0]} y1={X[1]} x2={X[0] + (GL[0] - X[0]) * hDraw} y2={X[1] + (GL[1] - X[1]) * hDraw} stroke={C.h} strokeWidth={8} strokeDasharray="16 12" strokeLinecap="round" opacity={hO} />}
          {gO > 0 && <circle cx={X[0]} cy={X[1]} r={16} fill={fO > 0.5 ? C.ok : C.white} stroke={C.ink} strokeWidth={5} opacity={gO} />}

          {/* current point + dashed line to goal */}
          {searching && k > 0 && (
            <g opacity={intro ? introFade : 1}>
              <line x1={cu[0]} y1={cu[1]} x2={GL[0]} y2={GL[1]} stroke="#fff" strokeWidth={2} strokeDasharray="8 8" opacity={0.35} />
              <circle cx={cu[0]} cy={cu[1]} r={slow ? 15 : 9} fill="#fff" stroke="#000" strokeWidth={3} />
            </g>
          )}

          {/* why: straight vs road */}
          {whyO > 0 && <>
            <path d={subToGoal} stroke={C.g} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={whyRoad * whyO} />
            <line x1={M[0]} y1={M[1]} x2={M[0] + (GL[0] - M[0]) * whyStraight} y2={M[1] + (GL[1] - M[1]) * whyStraight} stroke={C.h} strokeWidth={8} strokeDasharray="16 12" strokeLinecap="round" opacity={whyO} />
            <circle cx={M[0]} cy={M[1]} r={15} fill={C.white} stroke={C.ink} strokeWidth={5} opacity={whyO} />
          </>}

          {/* final path (traced from GOAL back to START) */}
          {bp > 0 && <>
            <path d={revD} stroke="#000" strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${bp * TOTAL} ${TOTAL}`} />
            <path d={revD} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${bp * TOTAL} ${TOTAL}`} />
            {bp < 1 && <circle cx={head[0]} cy={head[1]} r={14} fill="#fff" stroke="#000" strokeWidth={4} />}
          </>}

          {/* pins */}
          {pinsList.map((m, i) => (
            <g key={i} transform={`translate(${m.p[0]},${m.p[1]}) scale(${Math.max(0.0001, m.s)})`}>
              <path d="M0,0 C-8,-14 -22,-26 -22,-42 A22,22 0 1 1 22,-42 C22,-26 8,-14 0,0Z" fill={m.c} stroke={C.ink} strokeWidth={4} />
              <circle cx={0} cy={-42} r={8} fill={i ? "#fff" : "#000"} />
              <g transform={`translate(${i ? -40 : 40},-60)`}>
                <rect x={i ? -120 : 0} y={-26} width={120} height={46} rx={12} fill="#fff" stroke={C.ink} strokeWidth={4} />
                <text x={i ? -60 : 60} y={6} textAnchor="middle" fontSize={26} fontWeight={700} style={FF}>{m.l}</text>
              </g>
            </g>
          ))}
          {t > T.stop && t < T.back0 + 0.8 && <circle cx={GL[0]} cy={GL[1] - 42} r={20 + ((t - T.stop) % 0.8) * 70} fill="none" stroke={C.ok} strokeWidth={5} opacity={1 - ((t - T.stop) % 0.8) / 0.8} />}
        </svg>

        {/* title */}
        <div style={{ position: "absolute", left: 0, width: W, top: 60, textAlign: "center", fontWeight: 700, fontSize: 92, letterSpacing: -2, color: "#fff", opacity: titleO }}>
          A* <span style={{ color: C.ok }}>SEARCH</span>
        </div>

        {/* formula card: grows as the voice explains it */}
        <div style={{ position: "absolute", left: 120, width: 840, top: 175, opacity: fIn, transform: `translateY(${(1 - fIn) * 20}px)` }}>
          <div style={{ background: "#fff", border: `5px solid ${C.ink}`, borderRadius: 22, boxShadow: `7px 7px 0 ${C.ok}`, padding: "8px 16px", textAlign: "center" }}>
            <div style={{ fontWeight: 700, fontSize: 52 }}>
              {showF ? <span>f</span> : <span>score</span>} = {showG ? <span style={{ color: C.g }}>g</span> : <span style={{ color: "#999" }}>?</span>} + {showH ? <span style={{ color: C.h }}>h</span> : <span style={{ color: "#999" }}>?</span>}
            </div>
            <div style={{ fontWeight: 500, fontSize: 26, marginTop: -2, color: "#333" }}>{subLabel}</div>
          </div>
        </div>

        {/* intro labels: junction and road */}
        <Tag x={90} y={760} color={C.ink} o={on(t, T.dots + 0.4, VS[2] + 0.3)}>Point = dot</Tag>
        <Tag x={90} y={840} color={C.ink} o={on(t, T.dots + 1.8, VS[2] + 0.3)}>Road = line + distance</Tag>
        <Tag x={200} y={1370} color={C.ink} o={qO}>Which road?</Tag>

        {/* g / h / f value tags */}
        <Tag x={Math.max(20, X[0] - 330)} y={X[1] - 20} color={C.g} o={gO}>g = {gX}</Tag>
        <Tag x={Math.min(W - 20, X[0] + 330)} y={X[1] - 90} color={C.h} o={hO} right>h = {hX}</Tag>
        {fO > 0 && <Card style={{ left: 120, width: 840, top: 1040, opacity: fO, padding: "12px 20px", textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 56 }}><span style={{ color: C.g }}>{gX}</span> + <span style={{ color: C.h }}>{hX}</span> = f <span style={{ color: C.ink }}>{gX + hX}</span></div>
          {t > VS[7] - 0.2 && <div style={{ fontWeight: 700, fontSize: 34, color: C.ok, marginTop: 2 }}>Lowest f = most promising</div>}
        </Card>}

        {/* lists */}
        {listsO > 0 && <Card style={{ left: 40, top: 330, width: 480, padding: "10px 18px", opacity: listsO }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontWeight: 700, fontSize: 32 }}>
            <span style={{ width: 22, height: 22, borderRadius: 11, border: `4px solid ${C.ink}`, display: "inline-block" }} />
            OPEN <span style={{ fontWeight: 500, fontSize: 26 }}>waiting</span>
            <span style={{ marginLeft: "auto" }}>{openN}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontWeight: 700, fontSize: 32, opacity: eo(prog(t, T.closedCard, T.closedCard + 0.4)), marginTop: 4 }}>
            <span style={{ width: 22, height: 22, borderRadius: 11, background: C.ok, border: `4px solid ${C.ink}`, display: "inline-block" }} />
            CLOSED <span style={{ fontWeight: 500, fontSize: 26 }}>finished</span>
            <span style={{ marginLeft: "auto" }}>{k}</span>
          </div>
        </Card>}

        {/* step list */}
        {stepsO > 0 && <Card style={{ left: 40, top: 500, width: 480, padding: "10px 14px", opacity: stepsO }}>
          {SEARCH_STEPS.map((s) => {
            const act = t >= s.a && t < s.b;
            return (
              <div key={s.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 8px", borderRadius: 10, background: act ? C.yel : "transparent", fontWeight: act ? 700 : 500, fontSize: 28, marginBottom: 2 }}>
                <span style={{ width: 34, height: 34, borderRadius: 17, background: C.ink, color: "#fff", fontSize: 22, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{s.n}</span>
                {s.txt}
              </div>
            );
          })}
        </Card>}

        {/* legend: green early -> yellow late */}
        {legendO > 0 && <Card style={{ right: 40, top: 1500, width: 440, padding: "8px 16px", opacity: legendO }}>
          <div style={{ height: 22, borderRadius: 11, border: `3px solid ${C.ink}`, background: `linear-gradient(90deg, ${colAt(0)}, ${colAt(0.5)}, ${colAt(1)})` }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 26, marginTop: 2 }}><span>checked first</span><span>later</span></div>
        </Card>}

        {/* stop card */}
        {stopO > 0 && <Card style={{ right: 40, top: 540, width: 560, padding: "10px 18px", opacity: stopO, textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 34 }}>GOAL has the lowest score</div>
          <div style={{ fontWeight: 700, fontSize: 40, color: C.ok }}>STOP</div>
        </Card>}

        {/* shortest route banner */}
        {doneO > 0 && <Card style={{ left: 140, width: 800, top: 520, opacity: doneO, padding: "10px 18px", textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 52 }}>Shortest route found ✔</div>
        </Card>}

        {/* why cards */}
        {whyO > 0 && <div style={{ opacity: whyO }}>
          <Tag x={90} y={760} color={C.h} o={whyStraight}>Straight line = {mStraight}</Tag>
          <Tag x={90} y={845} color={C.g} o={whyRoad}>Road = {mRoad}</Tag>
          <Tag x={90} y={930} color={C.ok} o={on(t, T.why + 8.2, T.stats - 0.2)}>Straight line ≤ road ✓</Tag>
        </div>}

        {/* live counter (also during the silent intro) */}
        {searching && (
          <div style={{ position: "absolute", left: 60, top: 1630, color: "#fff", fontWeight: 700, fontSize: 40, opacity: intro ? introFade : 1 }}>
            Checked: <span style={{ color: C.ok }}>{k.toLocaleString("en-US")}</span> <span style={{ fontWeight: 500, fontSize: 30 }}>of {G.pts.length.toLocaleString("en-US")} points</span>
          </div>
        )}

        {/* stats */}
        {sp > 0 && sp < 12.2 && (
          <Card style={{ left: 60, width: 960, top: 520, padding: "24px 28px", opacity: eo(prog(sp, 0, 0.5)) }}>
            <div style={{ fontWeight: 700, fontSize: 48, textAlign: "center", marginBottom: 18 }}>Points checked</div>
            <div style={{ fontWeight: 700, fontSize: 34 }}>A*</div>
            <div style={{ height: 70, border: `4px solid ${C.ink}`, borderRadius: 12, background: "#eee", position: "relative", marginBottom: 20 }}>
              <div style={{ width: `${aBar * (802 / 1952) * 100}%`, height: "100%", background: `linear-gradient(90deg, ${colAt(0)}, ${colAt(1)})`, borderRadius: 8 }} />
              <div style={{ position: "absolute", left: `calc(${aBar * (802 / 1952) * 100}% + 14px)`, top: 8, fontWeight: 700, fontSize: 40 }}>{Math.round(aBar * 802)}</div>
            </div>
            <div style={{ fontWeight: 700, fontSize: 34, opacity: eo(prog(sp, 6.4, 6.9)) }}>Dijkstra</div>
            <div style={{ height: 70, border: `4px solid ${C.ink}`, borderRadius: 12, background: "#eee", position: "relative", opacity: eo(prog(sp, 6.4, 6.9)) }}>
              <div style={{ width: `${dBar * 100}%`, height: "100%", background: C.grey, borderRadius: 8 }} />
              <div style={{ position: "absolute", right: 16, top: 8, fontWeight: 700, fontSize: 40 }}>{Math.round(dBar * 1952).toLocaleString("en-US")}</div>
            </div>
            {sp > 9.4 && <div style={{ marginTop: 22, textAlign: "center", opacity: eo(prog(sp, 9.4, 9.9)) }}>
              <span style={{ display: "inline-block", background: C.ink, color: C.yel, fontWeight: 700, fontSize: 40, padding: "8px 24px", borderRadius: 14 }}>Same shortest route ✔</span>
            </div>}
            {sp > 10.8 && <div style={{ marginTop: 14, textAlign: "center", fontWeight: 700, fontSize: 40, color: C.ok, opacity: eo(prog(sp, 10.8, 11.3)) }}>59% fewer points checked</div>}
          </Card>
        )}

        {/* end card */}
        {t > T.end - 0.1 && (
          <Card style={{ left: 140, width: 800, top: 760, padding: "26px 20px", textAlign: "center", opacity: eo(prog(t, T.end - 0.1, T.end + 0.4)) }}>
            <div style={{ fontWeight: 700, fontSize: 64 }}>Next algorithm</div>
            <div style={{ fontWeight: 700, fontSize: 46, color: C.ok, marginTop: 6 }}>FOLLOW</div>
          </Card>
        )}

        {/* captions */}
        {caps && (
          <div style={{ position: "absolute", left: 40, right: 40, top: 1735, minHeight: 130, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", background: "#fff", border: `4px solid ${C.ink}`, borderRadius: 18, padding: "10px 20px", fontWeight: 700, fontSize: 46, lineHeight: 1.15, boxShadow: `6px 6px 0 ${C.ok}` }}>
            {caps.text}
          </div>
        )}
      </AbsoluteFill>

      <Audio src={staticFile("dt_astar/voice.mp3")} volume={1} />
      <Audio src={staticFile("dt_astar/music.mp3")} volume={(f) => 0.03 * interpolate(f / FPS, [0, 1.5, 144, 147], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {SOUNDS.map((s, i) => (
        <Sequence key={i} from={Math.max(0, Math.round((s.at - 0.04) * FPS))} durationInFrames={Math.round((s.dur ?? 1.2) * FPS)} layout="none">
          <Audio src={staticFile(s.src)} volume={s.vol * SFX_GAIN} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
