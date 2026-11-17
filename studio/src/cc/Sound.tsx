import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, VOICE_END, WORDS, sf, w } from "./common";

const HAS_MUSIC = false;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const PL1 = "pluck_1", PL2 = "pluck_2", PL3 = "pluck_3", PL4 = "pluck_4", PL5 = "pluck_5", TICK = "tick_wood_1", PING = "ping_answer", THUMP = "thump_soft", GROW = "grow_chord";
const P0 = "p00s00", P1 = "p01s00", P2 = "p02s00", P3 = "p03s00", P4 = "p04s00", P5 = "p05s00", P6 = "p06s00";
export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (line: string, word: string, file: string, db = -26, nth = 0, len = 0.3) => c.push(cue(w(line, word, nth), file, db, len));
  add(P0, "Claude", PL1, -26); add(P0, "single", THUMP, -27, 0, 0.4); add(P0, "choices", PL3, -28);
  add(P1, "real", PL2, -27); add(P1, "rewards", PING, -28, 0, 0.8);
  add(P2, "February", PL4, -28); add(P2, "hybrid", PL2, -28); add(P2, "plan", PL3, -28);
  add(P3, "constitution", PL5, -28); add(P3, "point", PING, -28, 0, 0.8);
  add(P4, "Code", PL1, -27); add(P4, "MCP", PL4, -27);
  add(P5, "ninety", GROW, -29, 0, 1);
  add(P6, "recipe", TICK, -26);
  c.push(cue(VOICE_END + 0.3, PL2, -27), cue(VOICE_END + 0.4, GROW, -29, 1));
  return c.sort((x, y) => x.at - y.at);
};
const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`rl/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const UNDER = 0.04, GAP = 0.1;
const volM = (f: number) => { const t = f / FPS; return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, END - 1.4, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const CcSound: React.FC = () => (
  <>
    <Audio src={staticFile("claudecode/voice.wav")} volume={1} />
    {HAS_MUSIC && <Audio src={staticFile("claudecode/music.mp3")} volume={volM} />}
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
