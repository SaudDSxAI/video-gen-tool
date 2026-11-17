import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { CUES, FPS, TOTAL, VOICE_END, WORDS, sf } from "./common";

/* quiet music under the voice (ducked), soft marker "pops" on drawn items. No whoosh spam. */
const BOOST = 2;
const FILES: Record<string, { file: string; db: number; len: number }> = {
  pop: { file: "water_drip_1", db: -27, len: 0.6 },
  ping: { file: "notification_ping_2", db: -28, len: 0.8 },
  ok: { file: "success_chime_2", db: -27, len: 1.0 },
  send: { file: "message_send_1", db: -26, len: 0.8 },
};
const drips = ["water_drip_1", "water_drip_2", "water_drip_3"];

const cues = (() => {
  let k = 0, last = -9;
  return [...CUES].sort((a, b) => a.at - b.at).filter((c) => { const ok = c.at - last > 0.18; if (ok) last = c.at; return ok; })
    .map((c) => ({ ...c, f: c.k === "pop" ? { ...FILES.pop, file: drips[k++ % 3] } : FILES[c.k] }));
})();

const CueAudio: React.FC<{ at: number; f: { file: string; db: number; len: number } }> = ({ at, f }) => {
  const dur = Math.max(3, sf(f.len));
  const g = Math.pow(10, (f.db + 3 + BOOST) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={Math.max(0, sf(at - 0.04))} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`weedbot/sfx/${f.file}.wav`)} volume={(fr) => g * Math.min(1, Math.max(0, (dur - fr) / fade))} />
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
  for (const g of SEGS) {
    const b = Math.max(g.b, g.a + 0.1);
    d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  }
  return d;
};
const UNDER = 0.05, GAP = 0.13, XF = 118;
const lvl = (t: number) => GAP - (GAP - UNDER) * duck(t);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const volA = (f: number) => { const t = f / FPS; return lvl(t) * interpolate(t, [0, 0.8, XF, XF + 4], [0.4, 1, 1, 0], cl); };
const volB = (f: number) => {
  const t = (f + sf(XF)) / FPS, end = TOTAL / FPS;
  const lift = 1 + 0.5 * interpolate(t, [VOICE_END, VOICE_END + 0.4], [0, 1], cl);
  return lvl(t) * lift * interpolate(t, [XF, XF + 4, end - 1.8, end - 0.05], [0, 1, 1, 0], cl);
};

export const Sound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_agent1/voice.mp3")} volume={1} />
    <Sequence from={0} durationInFrames={sf(XF + 5)} layout="none"><Audio src={staticFile("dt_ai-engineer/music_a.mp3")} volume={volA} /></Sequence>
    <Sequence from={sf(XF)} layout="none"><Audio src={staticFile("dt_ai-engineer/music_b.mp3")} volume={volB} /></Sequence>
    {cues.map((c, i) => <CueAudio key={i} at={c.at} f={c.f} />)}
  </>
);
