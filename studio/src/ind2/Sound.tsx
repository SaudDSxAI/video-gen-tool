import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, L0, VOICE_END, WORDS, sf, w } from "./common";

type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const POP = "pop_in", TICK = "tick", TOK = "tok", CLICK = "switch_click_1", CHIME = "success_chime_2", WH = "whoosh_soft", THUD = "thud", GL = "glitch_1";

export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (line: string, word: string, file = POP, db = -25, nth = 0, len = 0.3, dt = 0) => c.push(cue(w(line, word, nth) + dt, file, db, len));
  add("p00s00", "flame", POP, -26); add("p00s00", "glowing", POP, -27); add("p00s00", "boil", TICK, -27); add("p00s00", "while", CLICK, -25); add("p00s00", "cooler", CHIME, -28, 0, 1);
  add("p01s00", "where", POP, -26); add("p01s00", "heat", THUD, -27, 0, 0.4);
  add("p02s00", "Under", POP, -27); add("p02s00", "copper", POP, -26); add("p02s00", "electricity", TICK, -27); add("p02s00", "creates", CHIME, -29, 0, 1); add("p02s00", "rapidly", CLICK, -25);
  add("p02s01", "glass", TICK, -26); add("p02s01", "reaches", POP, -26); add("p02s01", "metal", THUD, -27, 0, 0.4);
  c.push(cue(L0("p03s00") + 0.35, WH, -31, 0.8));
  add("p03s00", "interesting", POP, -26);
  add("p03s01", "pushes", CLICK, -25); add("p03s01", "eddy", CHIME, -28, 0, 1);
  add("p04s00", "electrons", POP, -26); add("p04s00", "interacting", TOK, -25); add("p04s00", "transferred", POP, -26); add("p04s00", "vibrate", CHIME, -28, 0, 1);
  c.push(cue(L0("p04s01"), WH, -31, 0.8));
  add("p04s01", "heat", THUD, -26, 0, 0.4);
  add("p05s00", "heating", TICK, -27); add("p05s00", "induction", POP, -26); add("p05s00", "directly", CLICK, -25);
  add("p05s01", "One", POP, -27); add("p05s01", "transferred", TICK, -27); add("p05s01", "forty", TICK, -27);
  add("p06s00", "Iron", CLICK, -22); add("p06s00", "Aluminium", TOK, -25); add("p06s00", "special", POP, -26);
  add("p07s00", "Lift", WH, -32, 0, 0.7); add("p07s00", "stops", THUD, -26, 0, 0.4);
  add("p08s00", "factories", POP, -26); add("p08s00", "melt", THUD, -26, 0, 0.4); add("p08s00", "seal", CLICK, -24);
  add("p09s00", "coil", POP, -26); add("p09s00", "drives", POP, -26); add("p09s00", "turn", POP, -26); add("p09s01", "induction", CHIME, -27, 0, 1);
  c.push(cue(VOICE_END + 0.25, POP, -25), cue(VOICE_END + 0.35, CHIME, -26, 1));
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`ind/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
export const IndSound: React.FC = () => (
  <>
    <Audio src={staticFile("ind/voice.wav")} volume={1} />
    <Audio src={staticFile("ind/music.mp3")} volume={volM} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
