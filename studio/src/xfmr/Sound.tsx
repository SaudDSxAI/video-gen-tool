import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, clamp, prog, sf, w, ws } from "./common";
import { T } from "./Scenes";

/* Transformer reel: its OWN sound family (mains-style buzz tied to the magnetic field, wooden taps, soft relay clicks,
   sizzle for heat, swell/fall glides for voltage up/down, bell chime when the lamp lights).
   Few soft one-shot cues, each 0.04 s before its picture; everything far below the voice. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -26, len = 0.9): Cue => ({ at: Math.max(0, at - 0.04), file, db, len });
const buildCues = (): Cue[] => [
  cue(w("a1", "transformer"), "tok", -27, 0.25),                       // transformer appears
  cue(w("a1", "increases"), "swell", -29, 0.9),                         // voltage up
  cue(w("a1", "decreases"), "fall", -29, 0.9),                          // voltage down
  cue(w("a1", "moving"), "knock", -27, 0.4),                            // no moving parts
  cue(w("b1", "why"), "tok", -27, 0.25),                                // question + journey
  cue(w("b2", "heat"), "sizzle", -30, 2.4),                             // heat
  cue(w("b4", "Transformers"), "tok", -27, 0.25),                       // transformers help
  cue(w("b5", "stepup"), "swell", -29, 0.9),                            // step up
  cue(w("b6", "higher"), "swell", -30, 0.9),                            // high voltage, small current
  cue(w("b6", "which"), "chime", -28, 1.4),                             // less loss
  cue(w("b7", "stepdown"), "fall", -29, 0.9),                           // step down
  cue(w("b7", "levels") + 0.1, "chime", -28, 1.4),                      // home lit
  cue(w("c2", "coils"), "tok", -27, 0.25),                              // coils appear
  cue(w("c4", "separate"), "knock", -27, 0.4),                          // not connected
  cue(w("d3", "induces") + 0.3, "chime", -28, 1.4),                     // voltage made, lamp lights
  cue(w("e2", "ten"), "swell", -29, 0.9),                               // up x10
  cue(w("e3", "onetenth"), "fall", -29, 0.9),                           // down /10
  cue(w("e4", "stepup"), "swell", -29, 0.9),
  cue(w("e4", "stepdown"), "fall", -29, 0.9),
  cue(w("f2", "voltage"), "swell", -30, 0.9),                           // V up
  cue(w("f2", "current"), "fall", -30, 0.9),                            // I down
  cue(w("f3", "Real"), "tok", -27, 0.25),                               // power rectangles
  cue(w("f3", "lose"), "tok", -28, 0.25),                               // loss sliver
  cue(ws("g2", "steady") - 0.05, "relay", -26, 0.3),                    // battery (DC)
  cue(w("g2", "cannot"), "thud", -28, 0.4),                             // output zero
  cue(w("g3", "connecting"), "relay", -26, 0.3),                        // brief change
  cue(w("g3", "disconnecting"), "relay", -26, 0.3),
  cue(w("h1", "power"), "tok", -27, 0.25),                              // picture cards
  cue(w("h1", "poles"), "tok", -27, 0.25),
  cue(w("h1", "chargers"), "tok", -27, 0.25),
  cue(w("i1", "Two"), "tok", -27, 0.25),                                // recap
].sort((x, y) => x.at - y.at);

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`xfmr/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
    </Sequence>
  );
};
const gate = (t: number, a: number, b: number) => Math.min(prog(t, a, a + 0.3), 1 - prog(t, b - 0.3, b));
const phase = (t: number, t0: number) => 2 * Math.PI * 0.7 * (t - t0);
/** buzz follows the changing magnetic field; it is silent when the current is steady (DC) */
const buzzLevel = (t: number) => {
  const s = (t0: number) => Math.pow(Math.abs(Math.sin(phase(t, t0))), 0.6);
  let v = 0;
  v = Math.max(v, 0.5 * gate(t, w("a1", "transformer") + 0.8, T.s1[1]) * s(0));
  v = Math.max(v, gate(t, w("d1", "magnetic"), T.s4[1]) * s(ws("d1", "alternating")));
  v = Math.max(v, 0.7 * gate(t, T.s5[0], T.s6a[1]) * s(0));
  const toDC = ws("g2", "steady") - 0.05;
  const ac7 = 1 - prog(t, toDC, toDC + 0.3);
  v = Math.max(v, 0.7 * gate(t, T.s7[0], T.s7[1]) * ac7 * s(ws("g1", "There's")));
  v = Math.max(v, 0.6 * gate(t, T.s9[0], T.s9[1]) * s(0));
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
const END = TOTAL / FPS;
const musicVol = (f: number) => { const t = f / FPS; return (GAP - (GAP - UNDER) * duck(t)) * interpolate(t, [0, 0.8, END - 0.8, END - 0.05], [0.3, 1, 1, 0.4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const XfSound: React.FC = () => (
  <>
    <Audio src={staticFile("xfmr/voice.wav")} volume={1} />
    <Audio src={staticFile("xfmr/music.mp3")} volume={musicVol} />
    <Audio src={staticFile("xfmr/sfx/buzz.wav")} loop volume={(f) => Math.pow(10, -29 / 20) * 2.0 * buzzLevel(f / FPS)} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
