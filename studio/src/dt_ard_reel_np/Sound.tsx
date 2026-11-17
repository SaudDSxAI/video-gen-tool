import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { CUES, FPS, IDS, LE, LS, TOTAL, VOICE_END, sf } from "./common";
import "./Scenes";

/* Reel Arduino vs Raspberry Pi: one music track (loops if shorter), ducked under the voice.
   Effects: a different family from Videos 1 and 2 (bubble_pop, ui_click_soft, mouse_click, light_bulb, electric_zap, ui_swipe, notification_ping, robot_servo, error_buzz). */
const cues = [...CUES].sort((a, b) => a.at - b.at);

const CueAudio: React.FC<{ at: number; file: string; vol: number; len: number }> = ({ at, file, vol, len }) => {
  const dur = Math.max(3, sf(len));
  const fade = Math.round(0.08 * FPS);
  return (
    <Sequence from={Math.max(0, sf(at - 0.04))} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_ard_reel_np/sfx/${file}.mp3`)} volume={(fr) => vol * Math.min(1, Math.max(0, (dur - fr) / fade))} />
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
const UNDER = 0.025, GAP = 0.07;
const lvl = (t: number) => GAP - (GAP - UNDER) * duck(t);
const end = () => TOTAL / FPS;
const volM = (f: number) => {
  const t = f / FPS;
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], cl);
  return lvl(t) * lift * interpolate(t, [0, 0.8, end() - 1.8, end() - 0.05], [0, 1, 1, 0], cl);
};

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ard_reel_np/voice.mp3")} volume={1} />
    <Audio src={staticFile("dt_ard_reel_np/music.mp3")} volume={volM} loop />
    {cues.map((c, i) => <CueAudio key={i} {...c} />)}
  </>
);
