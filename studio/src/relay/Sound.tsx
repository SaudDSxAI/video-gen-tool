import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, WORDS, prog, sf, w, clamp } from "./common";

/* Relay reel: soft cues 0.05 s before their picture, one electric hum while power flows, one quiet music track ducked under speech. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const POP = "pop_in", TICK = "tick", TOK = "tok", CLICK = "switch_click_1", RELAY = "relay", CHIME = "success_chime_2";

const tFail = w("p00s03", "fails"), tOn = w("p00s02", "on"), tStart = w("p00s02", "starts"), tHotA = w("p00s03", "gets");
const tPull = w("p03s02", "pulls"), tFlow = w("p03s04", "flows"), tBack = w("p04s00", "pulls"), tOff = w("p04s00", "off");
const tNow = w("p02s00", "Now"), tPow = w("p02s00", "heater's");

export const buildCues = (): Cue[] => {
  const c: Cue[] = [
    // S1
    cue(w("p00s00", "Imagine"), POP, -24),
    cue(w("p00s01", "connect"), POP, -25),
    cue(w("p00s01", "small"), POP, -24),
    cue(tOn, CLICK, -22),
    cue(w("p00s02", "heater"), TOK, -24),
    cue(tHotA, "buzz", -32, tFail - tHotA),
    cue(tFail, "glitch_1", -26, 1.2),
    cue(tFail + 0.05, "thud", -24, 0.4),
    cue(tFail + 0.2, "sizzle", -33, 1.8),
    cue(w("p00s04", "small"), TICK, -26),
    cue(w("p00s04", "so"), TOK, -24),
    // S2 + S3
    cue(w("p01s00", "So") + 0.3, POP, -26),
    cue(w("p01s01", "We"), POP, -24),
    cue(w("p01s01", "relay"), CHIME, -28, 1),
    cue(tNow, "whoosh_soft", -30, 0.7),
    cue(w("p02s00", "small"), POP, -25),
    cue(w("p02s00", "remote"), POP, -25),
    cue(tPow, POP, -25),
    cue(tPow + 0.2, POP, -26),
    cue(w("p02s01", "It"), CLICK, -24),
    cue(w("p02s01", "tiny"), TICK, -27),
    // S4 + S5
    cue(w("p03s00", "coil"), TICK, -26),
    cue(w("p03s01", "current") - 0.1, CLICK, -23),
    cue(w("p03s01", "electromagnet"), TOK, -26),
    cue(tPull + 0.3, RELAY, -17, 0.3),
    cue(w("p03s02", "metal"), TICK, -27),
    cue(w("p03s03", "contacts"), TICK, -26),
    cue(w("p03s04", "turns"), TOK, -25),
    cue(tOff - 0.1, CLICK, -23),
    cue(w("p04s00", "spring"), TICK, -26),
    cue(tBack + 0.4, RELAY, -19, 0.3),
    cue(w("p04s01", "turns") + 0.4, CHIME, -28, 1),
    // S6
    cue(w("p05s00", "safe"), CHIME, -27, 1),
    cue(w("p05s01", "cars"), POP, -25),
    cue(w("p05s01", "air"), POP, -25),
    cue(w("p05s01", "industrial"), POP, -25),
    cue(w("p05s01", "industrial") + 0.2, "motor_whir_1", -32, 1.6),
    // S7
    cue(w("p06s00", "small"), POP, -25),
    cue(w("p06s00", "big"), POP, -25),
    cue(w("p06s01", "Follow") + 0.1, CHIME, -27, 1),
  ];
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`relay/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const Hum: React.FC<{ a: number; b: number; db?: number }> = ({ a, b, db = -34 }) => {
  const dur = sf(b - a) + 12;
  const g = Math.pow(10, db / 20) * 2;
  return (
    <Sequence from={sf(a)} durationInFrames={dur} layout="none">
      <Audio src={staticFile("relay/sfx/electric_hum_1.wav")} volume={(f) => g * Math.min(prog(f / FPS, 0, 0.3), 1 - prog(f / FPS, b - a - 0.2, b - a + 0.2))} />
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
export const RelaySound: React.FC = () => (
  <>
    <Audio src={staticFile("relay/voice.wav")} volume={1} />
    <Audio src={staticFile("relay/music.mp3")} volume={volM} />
    <Hum a={tStart} b={tFail} />
    <Hum a={tFlow} b={tBack + 0.3} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void clamp;
