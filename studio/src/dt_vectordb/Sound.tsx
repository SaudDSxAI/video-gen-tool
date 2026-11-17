import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, WORDS, sf, w } from "./common";

/* Saud Ahmad family: drops, message send, ping, chime, max 2 soft whooshes. Cue = picture start - 0.03 s. */
const BOOST = 2;
const FILES: Record<string, [string, number, number, string]> = {
  pop: ["water_drip_1", -27, 0.6, "weedbot/sfx"], pop2: ["water_drip_2", -27, 0.6, "weedbot/sfx"], pop3: ["water_drip_3", -27, 0.6, "weedbot/sfx"],
  send: ["message_send_1", -26, 0.8, "weedbot/sfx"], ping: ["notification_ping_2", -28, 0.8, "weedbot/sfx"], ok: ["success_chime_2", -27, 1.0, "weedbot/sfx"], whoosh: ["whoosh_soft", -29, 0.8, "sfx"],
};
const LIST: [string, string, string, number?][] = [
  ["a1", "A", "pop"], ["a1", "database", "pop2"], ["a1", "special", "pop3"], ["a1", "meaning,", "ping"], ["a1", "meaning,", "pop", 0.25], ["a1", "meaning,", "pop2", 0.43], ["a1", "meaning,", "pop3", 0.61], ["a1", "matching", "pop"],
  ["a2", "how", "whoosh"], ["a2", "how", "pop", 0.16], ["a2", "how", "pop2", 0.32],
  ["a3", "AI", "pop"], ["a3", "text", "send"], ["a3", "numbers", "pop2"], ["a3", "numbers", "pop3", 0.16], ["a3", "numbers", "pop", 0.32], ["a3", "embeddings,", "ping"], ["a3", "patterns", "pop2"], ["a3", "meaning.", "pop3"],
  ["a4", "vector", "pop"], ["a4", "stores", "pop2"], ["a4", "stores", "pop3", 0.3], ["a4", "finds", "ping"], ["a4", "most", "pop"], ["a4", "information", "ok"],
  ["a5", "For", "whoosh"], ["a5", "search", "send"], ["a5", "find", "pop2"], ["a5", "document", "pop3"], ["a5", "refunds,", "ok"], ["a5", "even", "pop"], ["a5", "different.", "ping"],
  ["a6", "vector", "pop"], ["a6", "RAG", "pop2"], ["a6", "retrieves", "pop3"], ["a6", "relevant", "pop"], ["a6", "AI", "pop2"], ["a6", "answering.", "ok"], ["a7", "Follow", "ok"],
];
type Cue = { at: number; file: string; db: number; len: number; dir: string };
export const buildCues = (): Cue[] => LIST.map(([l, word, k, off]) => { const f = FILES[k]; return { at: w(l, word) + (off ?? 0) - 0.03, file: f[0], db: f[1], len: f[2], dir: f[3] }; }).filter((c) => c.at >= 0).sort((a, b) => a.at - b.at);
const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len)); const g = Math.pow(10, (c.db + 3 + BOOST) / 20); const fade = Math.round(0.05 * FPS);
  return <Sequence from={sf(c.at)} durationInFrames={dur} layout="none"><Audio src={staticFile(`${c.dir}/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} /></Sequence>;
};
const SEGS = (() => { const s: { a: number; b: number }[] = []; WORDS.forEach((wd) => { const l = s[s.length - 1]; if (l && wd.start - l.b < 0.5) l.b = Math.max(l.b, wd.end); else s.push({ a: wd.start, b: wd.end }); }); return s; })();
const duck = (t: number) => { let d = 0; for (const g of SEGS) { const b = Math.max(g.b, g.a + 0.1); d = Math.max(d, interpolate(t, [g.a - 0.2, g.a + 0.05, b, b + 0.45], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })); } return d; };
const vol = (f: number) => { const t = f / FPS, end = TOTAL / FPS; return (0.11 - 0.065 * duck(t)) * interpolate(t, [0, 0.8, end - 1.2, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const VdSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_vectordb/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_vectordb/music.mp3")} volume={vol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
