import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { CUES, FPS, IDS, LE, LS, TOTAL, VOICE_END, sf } from "./common";
import "./Scenes";

// Reel PWM: music = mcu/music.mp3 only; effects = flagship sfx set.
const cues = [...CUES].sort((a, b) => a.at - b.at);

const CueAudio: React.FC<{ at: number; file: string; vol: number; len: number }> = ({ at, file, vol, len }) => {
  const dur = Math.max(3, sf(len));
  const fade = Math.round(0.08 * FPS);
  return (
    <Sequence from={Math.max(0, sf(at - 0.04))} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_ard_reel_intr/sfx/${file}.wav`)} volume={(fr) => vol * Math.min(1, Math.max(0, (dur - fr) / fade))} />
    </Sequence>
  );
};

const SEGS = (() => {
  const s: { a: number; b: number }[] = [];
  for (const id of IDS) {
    const a = LS(id), b = LE(id);
    const l = s[s.length - 1];
    if (l && a - l.b < 0.5) l.b = b; else s.push({ a, b });
  }
  return s;
})();
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.1, g.b, g.b + 0.5], [0, 1, 1, 0], cl));
  return d;
};
const UNDER = 0.03, GAP = 0.07;
const lvl = (t: number) => GAP - (GAP - UNDER) * duck(t);
// loop: no fade-in and no fade-out. music_a.mp3 is a seamless loop file made for this exact length.
const volA = (f: number) => { const t = f / FPS; return lvl(t) * Math.min(1, t / 0.8) * Math.min(1, Math.max(0, (TOTAL / FPS - t) / 1.2)); };
void TOTAL; void VOICE_END;

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ard_reel_intr/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_ard_reel_intr/music.mp3")} volume={volA} />
    {cues.map((c, i) => <CueAudio key={i} {...c} />)}
  </>
);
