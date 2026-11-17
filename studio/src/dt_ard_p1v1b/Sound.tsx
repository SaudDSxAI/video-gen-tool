import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { CUES, FPS, IDS, LE, LS, TOTAL, VOICE_END, sf } from "./common";
import "./Scenes";

/* Video 1 music/effects are NOT reused: music = Calculated Grace, then Quiet Intelligence. Effects come from dt_ard_p1v1b/sfx. */
const cues = [...CUES].sort((a, b) => a.at - b.at);

const CueAudio: React.FC<{ at: number; file: string; vol: number; len: number }> = ({ at, file, vol, len }) => {
  const dur = Math.max(3, sf(len));
  const fade = Math.round(0.08 * FPS);
  return (
    <Sequence from={Math.max(0, sf(at - 0.04))} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_ard_p1v1b/sfx/${file}.wav`)} volume={(fr) => vol * Math.min(1, Math.max(0, (dur - fr) / fade))} />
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
const duck = (t: number) => {
  let d = 0;
  for (const g of SEGS) d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.1, g.b, g.b + 0.5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return d;
};
const UNDER = 0.025, GAP = 0.07, XF = 99;
const lvl = (t: number) => GAP - (GAP - UNDER) * duck(t);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const volA = (f: number) => { const t = f / FPS; return lvl(t) * interpolate(t, [0, 0.8, XF, XF + 5], [0.4, 1, 1, 0], cl); };
const volB = (f: number) => {
  const t = (f + sf(XF)) / FPS, end = TOTAL / FPS;
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], cl);
  return lvl(t) * lift * interpolate(t, [XF, XF + 5, end - 1.8, end - 0.05], [0, 1, 1, 0], cl);
};

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_ard_p1v1b/voice.wav")} volume={1} />
    <Sequence from={0} durationInFrames={sf(XF + 6)} layout="none"><Audio src={staticFile("dt_ard_p1v1b/music_a.mp3")} volume={volA} /></Sequence>
    <Sequence from={sf(XF)} layout="none"><Audio src={staticFile("dt_ard_p1v1b/music_b.mp3")} volume={volB} /></Sequence>
    {cues.map((c, i) => <CueAudio key={i} {...c} />)}
  </>
);
