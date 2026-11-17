import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, sf, w } from "./common";

/* QUIET sound plan (Saud found the first version annoying: about 100 sounds in 62 s).
   Now: about 12 soft sounds in 82 s, only where something clearly happens on screen, never one per word. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len }); // w() = picture start (word minus 0.15); sound lands 0.04 s before the picture

export const buildCues = (): Cue[] => [
  cue(w("a1", "Transformer."), "pluck_3", -24),                    // title written
  cue(w("a2", "model"), "pluck_2", -26),                           // the model box
  cue(w("b1", "breaks"), "chalk_tap", -26, 0.3),                   // text breaks into tokens
  cue(w("b2", "attention."), "pluck_4", -24),                      // attention
  cue(w("b3", "weights"), "low_ping", -26),                        // weights
  cue(w("c1", "multiple"), "pluck_2", -26),                        // layers appear
  cue(w("c2", "piece"), "tick_wood_1", -26, 0.3),                  // next token appears
  cue(w("c2", "process"), "tick_wood_2", -26, 0.3),                // repeat
  cue(w("d1", "parallel."), "pluck_5", -25),                       // parallel
  cue(w("e1", "scale"), "grow_chord", -26, 1.6),                   // scale up (once)
  cue(w("e2", "LLM,"), "ping_answer", -24, 1.4),                   // LLM
  cue(w("f1", "Subscribe"), "pluck_6", -25),                       // subscribe
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 3) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_transformer/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const musicVol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, end - 1.6, end - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};
export const TfSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_transformer/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_transformer/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
