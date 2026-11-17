import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { CUES, FPS, IDS, LE, LS, TOTAL, VOICE_END, sf } from "./common";
import "./Scenes";

/* Video 3: music = dt_ai-engineer music_a + music_b (two tracks, one crossfade): not used in Videos 1 or 2.
   Effects: a different family from Videos 1 and 2 (bubble_pop, ui_click_soft, mouse_click, light_bulb, electric_zap, ui_swipe, notification_ping, robot_servo, error_buzz). */
const cues = [...CUES].sort((a, b) => a.at - b.at);

const CueAudio: React.FC<{ at: number; file: string; vol: number; len: number }> = ({ at, file, vol, len }) => {
  const dur = Math.max(3, sf(len));
  const fade = Math.round(0.08 * FPS);
  return (
    <Sequence from={Math.max(0, sf(at - 0.04))} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_ard_p1v4/sfx/${file}.wav`)} volume={(fr) => vol * Math.min(1, Math.max(0, (dur - fr) / fade))} />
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
const X1 = 162, FADE = 5;
const end = () => TOTAL / FPS;
const volA = (f: number) => { const t = f / FPS; return lvl(t) * interpolate(t, [0, 0.8, X1, X1 + FADE], [0.4, 1, 1, 0], cl); };
const volB = (f: number) => {
  const t = (f + sf(X1)) / FPS;
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], cl);
  return lvl(t) * lift * interpolate(t, [X1, X1 + FADE, end() - 1.8, end() - 0.05], [0, 1, 1, 0], cl);
};

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ard_p1v4/voice.mp3")} volume={1} />
    <Sequence from={0} durationInFrames={sf(X1 + FADE + 1)} layout="none"><Audio src={staticFile("dt_ard_p1v4/music_a.mp3")} volume={volA} /></Sequence>
    <Sequence from={sf(X1)} layout="none"><Audio src={staticFile("dt_ard_p1v4/music_b.mp3")} volume={volB} /></Sequence>
    {cues.map((c, i) => <CueAudio key={i} {...c} />)}
  </>
);
