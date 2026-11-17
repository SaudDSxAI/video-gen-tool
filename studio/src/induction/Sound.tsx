import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, clamp, prog, sf, w, ws } from "./common";
import { DEMO_FROM, DEMO_TO, needleAt } from "./Demo";
import { SIG, T } from "./Scenes";

/* Electricity reel: a NEW sound family (soft hum tied to the needle, whirr tied to spin speed, glass ticks, thunks, sparks).
   Few one-shot cues, each 0.04 s before its picture; everything far below the voice. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -26, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len });
const LAMP12 = w("p12b", "electricity");
const CARDS_OUT = w("p13d", "They") + 0.1;
const buildCues = (): Cue[] => [
  cue(w("p1a", "electricity") + 0.1, "bloom", -29, 1.6),            // city lights come on
  cue(w("p2a", "coil"), "tick", -27, 0.3),                           // coil drawn
  cue(w("p2c", "meter"), "tick", -27, 0.3),                          // meter appears
  cue(ws("p6a", "Now") + 0.1, "swish", -30, 0.6),                    // stage rebuilt for "the opposite"
  cue(w("p7a", "1831"), "thunk", -27, 0.4),                          // 1831
  cue(w("p7c", "voltage"), "spark", -27, 0.4),                       // voltage appears in the wire
  cue(w("p9b", "bigger"), "rise", -28, 0.9),                         // gets bigger x4
  cue(w("p9c", "bigger"), "rise", -28, 0.9),
  cue(w("p9d", "bigger"), "rise", -28, 0.9),
  cue(w("p9e", "helps"), "rise", -28, 0.9),
  cue(w("p10b", "slow"), "thunk", -29, 0.4),                         // SLOW
  cue(w("p11a", "generator"), "thunk", -27, 0.4),                    // GENERATOR label
  cue(LAMP12, "spark", -27, 0.4),                                    // lamp lights
  cue(w("p13a", "Falling"), "pop", -27, 0.3),                        // picture cards
  cue(w("p13b", "Wind"), "pop", -27, 0.3),
  cue(w("p13c", "Steam,"), "pop", -27, 0.3),
  cue(CARDS_OUT, "swish", -30, 0.6),
  cue(SIG.TB.lamp, "spark", -27, 0.4),
  cue(SIG.L14[0], "tick", -27, 0.3),                                 // each lamp joins
  cue(SIG.L14[1], "tick", -27, 0.3),
  cue(SIG.L14[2], "tick", -27, 0.3),
  cue(SIG.SW, "switch", -25, 0.3),                                   // switch closes
  cue(w("p16b", "sunlight"), "shimmer", -29, 1.8),                   // solar
  cue(w("p17b", "electricity"), "bloom", -29, 1.6),                  // final lamp
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`induction/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const gate = (t: number, a: number, b: number) => Math.min(prog(t, a, a + 0.3), 1 - prog(t, b - 0.3, b));
/** 0..1: how strongly the needle is moving (hum) */
const humLevel = (t: number) => {
  let v = 0;
  v = Math.max(v, gate(t, DEMO_FROM, DEMO_TO) * Math.abs(needleAt(t)));
  v = Math.max(v, gate(t, T.s7[0], T.s7[1]) * Math.abs(SIG.rig7.needleAt(t)));
  v = Math.max(v, gate(t, T.s9[0], T.s9[1]) * Math.abs(SIG.rig9.needleAt(t)));
  v = Math.max(v, gate(t, T.s10[0], SIG.SP.a) * Math.abs(SIG.rig10.needleAt(t)));
  return clamp(v);
};
/** 0..1: how fast things are spinning (whirr) */
const spinLevel = (t: number) => {
  let v = 0;
  v = Math.max(v, 0.55 * gate(t, w("p1a", "generators"), w("p1b", "magnet")));
  v = Math.max(v, 0.6 * gate(t, w("p8b", "Big"), T.s8[1]));
  v = Math.max(v, gate(t, T.s10[0], T.s10[1]) * SIG.omega10(t) / 1.1);
  v = Math.max(v, 0.75 * gate(t, SIG.A0, T.s11[1]));
  v = Math.max(v, gate(t, T.s12[0], T.s12[1]) * SIG.om12(t));
  v = Math.max(v, 0.9 * gate(t, SIG.TB.push, T.s13[1]) * SIG.omT(t));
  v = Math.max(v, gate(t, T.s14[0], T.s14[1]) * Math.min(1, (1.2 - 0.9 * SIG.effort14(t)) / 1.2));
  return clamp(v);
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
const UNDER = 0.04, GAP = 0.1;
const END = TOTAL / FPS, MUSIC_LEN = 157.9, XF = 2.0;
const mFade = (t: number) => (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, END - 1.6, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const IndSound: React.FC = () => (
  <>
    <Audio src={staticFile("induction/voice.wav")} volume={1} />
    {/* music: plays once, then a second copy fades in so it can run to the end */}
    <Audio src={staticFile("induction/music.mp3")} volume={(f) => mFade(f / FPS) * interpolate(f / FPS, [MUSIC_LEN - XF, MUSIC_LEN], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    <Sequence from={sf(MUSIC_LEN - XF)} layout="none">
      <Audio src={staticFile("induction/music.mp3")} volume={(f) => mFade(f / FPS + MUSIC_LEN - XF) * interpolate(f / FPS, [0, XF], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
    </Sequence>
    <Audio src={staticFile("induction/sfx/hum.wav")} loop volume={(f) => Math.pow(10, -29 / 20) * 2.0 * humLevel(f / FPS)} />
    <Audio src={staticFile("induction/sfx/whirr.wav")} loop volume={(f) => Math.pow(10, -31 / 20) * 2.0 * spinLevel(f / FPS)} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
