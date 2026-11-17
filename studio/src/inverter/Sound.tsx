import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, T, WORDS, clamp, prog, sf, w } from "./common";

/* Inverter reel: soft one-shot cues 0.04 s before their picture, a quiet electrical hum while a wave is rough
   (it stops when the wave is smooth), everything far below the voice. Music is ducked under speech. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -26, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len });
const j1 = () => w("p05s01", "It"), j2 = () => w("p05s02", "It"), j3 = () => w("p05s03", "And");
const buildCues = (): Cue[] => [
  cue(w("p00s00", "fan"), "pop_in", -24, 0.2),
  cue(w("p00s00", "microwave"), "pop_in", -24, 0.2),
  cue(w("p01s00", "not"), "thud", -28, 0.4),
  cue(w("p01s02", "sine"), "success_chime_2", -28, 0.8),
  cue(w("p01s05", "inverter"), "tok", -27, 0.25),
  cue(w("p01s05", "flip"), "tok", -27, 0.25),
  cue(w("p02s00", "four"), "tok", -27, 0.25),
  cue(w("p02s01", "Close"), "switch_click_1", -22, 0.3),
  cue(w("p02s02", "Close"), "switch_click_1", -22, 0.3),
  cue(w("p02s03", "like"), "knock", -27, 0.4),
  cue(w("p03s00", "pausing"), "relay", -26, 0.3),
  cue(w("p03s01", "stair"), "knock", -27, 0.4),
  cue(w("p03s03", "Motors"), "pop_in", -24, 0.2),
  cue(w("p03s03", "act"), "glitch_1", -31, 0.7),
  cue(w("p04s01", "chip"), "tok", -27, 0.25),
  cue(w("p04s03", "blend"), "shimmer", -29, 1.8),
  cue(w("p04s03", "smooth"), "success_chime_1", -29, 1.4),
  cue(w("p05s00", "home"), "pop_in", -24, 0.2),
  cue(j1(), "tok", -27, 0.25),
  cue(j2(), "tok", -27, 0.25),
  cue(j2() + 1.7, "success_chime_2", -28, 0.8),
  cue(j3(), "pop_in", -24, 0.2),
  cue(j3() + 0.25, "switch_click_1", -22, 0.3),
  cue(w("p06s01", "closer") + 0.4, "success_chime_1", -29, 1.4),
  cue(w("p06s02", "Follow") + 0.2, "tok", -27, 0.25),
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`inverter/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const gate = (t: number, a: number, b: number) => Math.min(prog(t, a, a + 0.3), 1 - prog(t, b - 0.3, b));
/** quiet hum: on while a rough wave is on screen */
const humLevel = (t: number) => {
  let v = 0;
  v = Math.max(v, 0.6 * gate(t, w("p00s00", "cheap"), w("p00s01", "It")));
  v = Math.max(v, 0.8 * gate(t, w("p02s03", "Do"), T.s5[0] + 1));
  v = Math.max(v, 0.6 * gate(t, T.s5[0], T.s6[0] + 0.5));
  v = Math.max(v, 0.5 * gate(t, T.s8[0], w("p06s01", "smarter") + 0.6));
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
const musicVol = (f: number) => { const t = f / FPS; return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, END - 1.2, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const InvSound: React.FC = () => (
  <>
    <Audio src={staticFile("inverter/voice.wav")} volume={1} />
    <Audio src={staticFile("inverter/music.mp3")} volume={musicVol} />
    <Audio src={staticFile("inverter/sfx/electric_hum_1.wav")} loop volume={(f) => Math.pow(10, -33 / 20) * 2.0 * humLevel(f / FPS)} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
