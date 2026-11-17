import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, P, WORDS, clamp, prog, sf, w } from "./common";
import { bedLevel } from "./levels";
import { phraseTimes } from "./Parts";

/* Diffusion reel: soft one-shot cues 0.05 s before their picture (no cue per word), a very quiet static bed that
   follows how much noise is on screen, music far below the voice and ducked under speech (one track, Measured Horizon, 181 s long so it covers the whole video). */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const POP = "ui_pop_1", POP2 = "ui_pop_2", SLIDE = "ui_slide_in_1", CHIME = "success_chime_1", KEYS = "keyboard_typing_1";

export const buildCues = (): Cue[] => {
  const tw0 = phraseTimes("p00", "type", 0, 10), tw3 = phraseTimes("p03", "type", 0, 10);
  const stepAt0 = w("p05", "in", 1) - 0.1;
  const c: Cue[] = [
    // S1
    cue(tw0[0].s, KEYS, -27, tw0[9].e - tw0[0].s + 0.2),
    cue(w("p00", "A", 2), POP, -25),
    cue(w("p00", "A", 2) + 0.05, CHIME, -30, 1.4),
    cue(w("p00", "diffusion"), POP2, -24),
    // S2
    cue(w("p01", "taking"), POP, -25),
    cue(w("p01", "covering"), SLIDE, -27, 0.6),
    cue(w("p01", "added"), POP, -25),
    cue(w("p01", "make"), CHIME, -29, 1.4),
    // S3
    cue(w("p02", "Instead"), POP, -25),
    cue(w("p02", "photograph"), SLIDE, -28, 0.5),
    cue(w("p02", "AI") + 0.3, POP2, -25),
    cue(P("p02", 80.5), CHIME, -29, 1.4),
    // S4
    cue(w("p03", "That's"), SLIDE, -27, 0.6),
    cue(tw3[0].s, KEYS, -27, tw3[9].e - tw3[0].s + 0.2),
    cue(w("p03", "converts"), POP, -25),
    cue(w("p03", "numerical"), SLIDE, -28, 0.5),
    cue(w("p03", "guide"), POP2, -26),
    cue(w("p03", "cat", 1), POP, -26),
    cue(w("p03", "lunar"), POP, -26),
    cue(P("p03", 113.3), CHIME, -29, 1.4),
    // S5
    cue(w("p04", "pixel"), SLIDE, -28, 0.5),
    cue(w("p04", "Stable"), POP2, -25),
    cue(w("p04", "compress"), SLIDE, -27, 0.6),
    cue(w("p04", "smaller"), POP, -25),
    cue(w("p04", "decoder"), SLIDE, -27, 0.6),
    cue(w("p04", "back") + 0.05, CHIME, -30, 1.4),
    // S6
    cue(w("p05", "hundreds") - 0.55, SLIDE, -28, 0.6),
    cue(w("p05", "generate", 1) - 0.15, POP2, -25),
    cue(stepAt0, POP, -25),
    cue(w("p05", "technique") - 0.15, POP, -25),
    // S7
    cue(w("p06", "The", 1), SLIDE, -27, 0.6),
    cue(w("p06", "uses"), SLIDE, -27, 0.6),
    cue(w("p06", "seconds") + 0.05, CHIME, -29, 1.4),
    cue(w("p06", "Follow") - 0.15, POP2, -25),
  ];
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_diffusion/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const volA = (f: number) => { const t = f / FPS; return base(t) * interpolate(t, [0, 0.8, END - 1.4, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const DiffSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_diffusion/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_diffusion/music_a.mp3")} volume={volA} />
    <Audio src={staticFile("dt_diffusion/sfx/static_hiss.wav")} loop volume={(f) => Math.pow(10, -34 / 20) * 2.0 * clamp(bedLevel(f / FPS))} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void prog;
