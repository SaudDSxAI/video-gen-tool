import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, VOICE_END, WORDS, sf, w } from "./common";

type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const POP = "pop_in", TICK = "tick", TOK = "tok", CLICK = "switch_click_1", CHIME = "success_chime_2", WH = "whoosh_soft", THUD = "thud", GL = "glitch_1";

export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (line: string, word: string, file = POP, db = -25, nth = 0, len = 0.3, dt = 0) => c.push(cue(w(line, word, nth) + dt, file, db, len));
  add("p00s00", "wireless", POP, -26); add("p00s00", "charge", CHIME, -28, 0, 1); add("p00s00", "without", THUD, -27, 0, 0.4); add("p00s00", "cable", POP, -25);
  add("p01s00", "copper", POP, -26); add("p01s00", "carries", TICK, -27); add("p01s01", "creates", CHIME, -29, 0, 1);
  add("p01s02", "constantly", CLICK, -25); add("p01s02", "direction", TICK, -27); add("p01s02", "rapidly", POP, -26);
  add("p02s00", "phone", WH, -32, 0, 0.7); add("p02s00", "coil", POP, -25); add("p02s01", "reaches", TICK, -26); add("p02s01", "generates", CHIME, -27, 0, 1); add("p02s01", "current", POP, -26);
  add("p03s00", "current", TICK, -26); add("p03s00", "circuit", CLICK, -24); add("p03s00", "converts", POP, -26); add("p03s00", "needed", CHIME, -28, 0, 1); add("p03s00", "battery", TICK, -27);
  add("p04s00", "principle", POP, -26); add("p04s00", "one", TICK, -26); add("p04s00", "transfers", TICK, -27); add("p04s01", "same", POP, -26); add("p04s01", "gap", THUD, -26, 0, 0.4);
  add("p05s00", "positioning", POP, -26); add("p05s01", "misaligned", GL, -31, 0, 0.5); add("p05s01", "less", THUD, -27, 0, 0.4);
  add("p05s02", "Qi2", CHIME, -26, 0, 1); add("p05s02", "magnets", TICK, -26); add("p05s02", "keep", CLICK, -22); add("p05s02", "keep", WH, -33, 0, 0.6, -0.15);
  add("p06s00", "lost", GL, -31, 0, 0.6); add("p06s00", "heat", THUD, -26, 0, 0.4); add("p06s00", "warmer", TICK, -26); add("p06s00", "cable", POP, -26);
  add("p07s00", "electricity", POP, -26); add("p07s00", "magnetic", POP, -26); add("p07s00", "back", POP, -26);
  c.push(cue(VOICE_END + 0.25, POP, -25), cue(VOICE_END + 0.35, CHIME, -26, 1));
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`wc/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
export const WcSound: React.FC = () => (
  <>
    <Audio src={staticFile("wc/voice.wav")} volume={1} />
    <Audio src={staticFile("wc/music.mp3")} volume={volM} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
