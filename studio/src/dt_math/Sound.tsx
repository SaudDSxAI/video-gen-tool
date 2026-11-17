import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, sf, w } from "./common";

/* SOFT sound plan: about 13 sounds in 2:47, only where a clear thing appears on screen. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len });

export const buildCues = (): Cue[] => [
  cue(w("a1", "math"), "pluck_3", -25),               // hook picture
  cue(w("a3", "three"), "pluck_2", -26),              // three levels
  cue(w("l11", "Level"), "tick_wood_1", -27, 0.3),    // level 1
  cue(w("l21", "Level"), "tick_wood_2", -27, 0.3),    // level 2
  cue(w("l31", "Level"), "pluck_4", -26),             // level 3
  cue(w("x2", "Take"), "pluck_5", -26),               // house example
  cue(w("m13", "vector"), "tick_wood_1", -27, 0.3),   // vector
  cue(w("m15", "tensors"), "pluck_2", -26),           // tensors
  cue(w("m24", "gradient"), "low_ping", -26),         // gradient descent
  cue(w("m33", "predict"), "ping_answer", -26, 1.4),  // prediction vs actual
  cue(w("s1", "Stanford"), "pluck_6", -26),           // Stanford card
  cue(w("g2", "Start"), "grow_chord", -27, 1.6),      // start small
  cue(w("e6", "Follow"), "ping_answer", -25, 1.4),    // follow
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_math/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
export const MathSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_math/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_math/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
