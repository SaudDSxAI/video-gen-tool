import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, L0, VOICE_END, WORDS, sf, w } from "./common";

type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const PLUCK1 = "pluck_1", PLUCK2 = "pluck_2", PLUCK3 = "pluck_3", PLUCK4 = "pluck_4", PLUCK5 = "pluck_5", TICK = "tick_wood_1", PING = "ping_answer", THUMP = "thump_soft", GROW = "grow_chord", POP = "pluck_6";

export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (line: string, word: string, file = POP, db = -25, nth = 0, len = 0.3, dt = 0) => c.push(cue(w(line, word, nth) + dt, file, db, len));
  add("p00s00", "learning", PLUCK1, -27); add("p00s00", "error", PING, -29, 0, 0.8);
  add("p01s00", "coin", PLUCK2, -27); add("p01s00", "reward", PING, -28, 0, 0.8); add("p01s00", "penalty", THUMP, -26, 0, 0.4);
  add("p02s00", "agent", PLUCK1, -27); add("p02s00", "environment", PLUCK2, -27); add("p02s00", "action", PLUCK3, -27); add("p02s00", "reward", PING, -28, 0, 0.8);
  add("p03s00", "best", GROW, -29, 0, 1);
  add("p04s00", "far", THUMP, -27, 0, 0.4); add("p04s00", "Which", PLUCK4, -27); add("p04s00", "experience", PLUCK5, -28);
  add("p05s00", "AlphaGo", PLUCK2, -27);
  add("p06s00", "four", PING, -28, 0, 0.8);
  add("p07s00", "Move", THUMP, -26, 0, 0.4); add("p07s00", "brilliant", GROW, -28, 0, 1);
  add("p08s00", "First", PLUCK1, -27); add("p08s00", "Then", PLUCK2, -27); add("p08s00", "separate", PLUCK3, -27); add("p08s00", "RLHF", PING, -27, 0, 0.8);
  add("p09s00", "instead", PLUCK4, -28); add("p09s00", "goal", PING, -28, 0, 0.8);
  c.push(cue(VOICE_END + 0.25, PLUCK2, -27), cue(VOICE_END + 0.35, GROW, -29, 1));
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
const base = (t: number) => GAP - (GAP - UNDER) * duck(t);
const volM = (f: number) => { const t = f / FPS; return base(t) * interpolate(t, [0, 0.8, END - 1.4, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const RlSound: React.FC = () => (
  <>
    <Audio src={staticFile("rl/voice.wav")} volume={1} />
    <Audio src={staticFile("rl/music.mp3")} volume={volM} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
