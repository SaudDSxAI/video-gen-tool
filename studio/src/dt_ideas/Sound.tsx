import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, sf, w } from "./common";

/* SOFT sound plan: about 14 sounds in 2:48, only where a clear thing appears on screen. Same soft family as dt_math (pluck, wood tick, low ping). */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len });

export const buildCues = (): Cue[] => [
  cue(w("p00s00", "answer"), "pluck_3", -25),            // the AI answer appears
  cue(w("p00s02", "similar"), "tick_wood_1", -27, 0.3),     // identical cards
  cue(w("p01s00", "not"), "pluck_2", -25),               // not by itself
  cue(w("p02s00", "First"), "tick_wood_2", -27, 0.3),    // reason 1
  cue(w("p02s01", "new", 1), "ping_answer", -27, 1.2),   // a new idea appears
  cue(w("p03s00", "Second"), "tick_wood_1", -27, 0.3),   // reason 2
  cue(w("p03s02", "alike"), "low_ping", -27),            // tighter cluster
  cue(w("p04s00", "Third"), "tick_wood_2", -27, 0.3),    // reason 3
  cue(w("p04s02", "lost"), "thump_soft", -26, 0.6),      // bars drop
  cue(w("p05s01", "FunSearch"), "pluck_6", -26),         // FunSearch title
  cue(w("p05s03", "best"), "pluck_4", -26),              // best ones kept
  cue(w("p05s04", "record"), "ping_answer", -26, 1.4),   // new record
  cue(w("p06s01", "them") - 0.3, "grow_chord", -27, 1.6),// the lesson result
  cue(w("p07s02", "twenty"), "pluck_5", -26),            // grid of twenty
  cue(w("p07s04", "people"), "tick_wood_1", -27, 0.3),   // checks on people
  cue(w("p09s01", "Follow"), "ping_answer", -25, 1.4),   // follow
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_ideas/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.1) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); });
  return s;
})();
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) { const b = Math.max(g.b, g.a + 0.1); d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })); }
  return d;
};
const UNDER = 0.04, GAP = 0.1;
const musicVol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, end - 1.6, end - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
export const IdeasSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ideas/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_ideas/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
