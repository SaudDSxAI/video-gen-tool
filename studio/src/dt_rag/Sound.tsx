import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, LS, TOTAL, WORDS, sf, w } from "./common";

/* Saud Ahmad sound family: soft drops, message sends, pings, light chimes, max 2 soft whooshes. Cue = picture start - 0.03 s. */
const BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number; dir: string };
const FILES: Record<string, [string, number, number, string]> = {
  pop: ["water_drip_1", -27, 0.6, "weedbot/sfx"], pop2: ["water_drip_2", -27, 0.6, "weedbot/sfx"], pop3: ["water_drip_3", -27, 0.6, "weedbot/sfx"],
  send: ["message_send_1", -26, 0.8, "weedbot/sfx"], ping: ["notification_ping_2", -28, 0.8, "weedbot/sfx"], ok: ["success_chime_2", -27, 1.0, "weedbot/sfx"],
  whoosh: ["whoosh_soft", -29, 0.8, "sfx"],
};
const LIST: [string, string, string, number?][] = [
  ["a1", "How", "send"], ["a2", "Without", "pop"], ["a2", "AI", "pop2"], ["a2", "training", "pop3"], ["a2", "conversation.", "pop"], ["a2", "give", "send"], ["a2", "outdated", "ping"], ["a2", "make", "ping"],
  ["a3", "With", "pop"], ["a3", "searches", "pop2"], ["a3", "documents,", "pop3"], ["a3", "retrieves", "pop"], ["a3", "answer", "ok"], ["a4", "For", "pop2"], ["a4", "20", "ping"], ["a4", "give", "send"],
  ["a5", "Retrieval-Augmented", "pop"], ["a5", "Generation,", "pop3"], ["a5", "retrieve", "pop2"], ["a5", "generate", "pop"], ["a6", "five", "pop"], ["a6", "basic", "pop2"], ["a6", "decides", "ping"],
  ["b1", "First,", "whoosh"], ["b2", "thousand", "pop"], ["b2", "splits", "pop2"], ["b2", "numerical", "pop3"], ["b2", "stores", "pop"], ["b3", "asks", "send"], ["b3", "retrieves", "pop2"], ["b3", "language", "pop3"], ["b3", "generate", "ok"],
  ["b4", "Simple.", "ping"], ["b5", "misses", "pop"], ["b5", "exact", "pop2"], ["b5", "poor", "send"],
  ["c1", "Advanced", "pop"], ["c2", "rewrite", "pop2"], ["c2", "combine", "pop3"], ["c2", "rerank", "pop"], ["c2", "most", "ping"], ["c3", "basic", "pop2"], ["c3", "smart", "pop3"], ["c4", "changing", "pop"], ["c4", "improving", "pop2"], ["c5", "excellent", "ok"],
  ["d1", "Now", "pop"], ["d1", "“Which", "send"], ["d2", "scattered", "pop2"], ["d3", "people,", "pop"], ["d3", "projects,", "pop2"], ["d3", "departments,", "pop3"], ["d3", "knowledge", "ping"], ["d4", "connections", "ping"], ["d5", "multiple", "pop"], ["d5", "patterns", "pop2"], ["d5", "collection", "pop3"], ["d6", "processing,", "pop"], ["d6", "time,", "pop2"], ["d6", "money.", "pop3"],
  ["e1", "Now", "pop"], ["e2", "what", "pop2"], ["e2", "which", "pop3"], ["e2", "enough", "pop"], ["e3", "“Why", "send"], ["e4", "search", "pop2"], ["e4", "compare", "pop3"], ["e4", "query", "pop"], ["e5", "incomplete,", "ping"], ["e5", "again", "pop2"], ["e5", "tool", "pop3"], ["e5", "answering.", "ok"],
  ["e6", "multi-step", "pop"], ["e6", "fixed", "pop2"], ["e7", "errors,", "ping"], ["e7", "higher", "ping"], ["e7", "slower", "ping"],
  ["f1", "But", "pop"], ["f2", "“What’s", "send"], ["f2", "don’t", "pop2"], ["f3", "“How", "send"], ["f3", "sources", "pop3"], ["f3", "reasoning", "pop"], ["f4", "Adaptive", "pop2"], ["f5", "Simple", "pop3"], ["f5", "Complex", "pop"], ["f6", "quality,", "pop2"], ["f6", "speed,", "pop3"], ["f6", "cost.", "pop"],
  ["g1", "which", "whoosh"], ["g2", "Start", "pop"], ["g2", "Improve", "pop2"], ["g2", "GraphRAG", "pop3"], ["g2", "Agentic", "pop"], ["g3", "Adaptive", "pop2"], ["g3", "together.", "ok"], ["g4", "right", "ping"], ["g5", "Follow", "ok"],
];
export const buildCues = (): Cue[] => LIST.map(([l, word, k, off]) => {
  const f = FILES[k];
  return { at: w(l, word) + (off ?? 0) - 0.03, file: f[0], db: f[1], len: f[2], dir: f[3] };
}).filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 3 + BOOST) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`${c.dir}/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) { const b = Math.max(g.b, g.a + 0.1); d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })); }
  return d;
};
const UNDER = 0.045, GAP = 0.11;
const vol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 1, end - 1.8, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
export const RagSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_rag/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_rag/music.mp3")} volume={vol} loop />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void LS;
