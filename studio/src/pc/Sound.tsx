import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, VOICE_END, WORDS, sf, w } from "./common";

const HAS_MUSIC = true;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -20, len = 0.8): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const L = (n: number) => "p" + String(n).padStart(2, "0") + "s00";

export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (n: number, word: string, file: string, db = -20, nth = 0, len = 0.8, dt = 0) => c.push(cue(w(L(n), word, nth) + dt, file, db, len));
  const at = (s: number, file: string, db = -20, len = 0.8) => c.push(cue(s, file, db, len));
  add(0, "prompt", "pop"); add(0, "context", "pop"); add(0, "and", "rise", -24, 0, 1.2, -0.1);
  add(1, "What", "pop"); add(1, "searches", "tick", -22, 0, 0.5); add(1, "answers", "pop", -22); add(1, "correctly", "success", -20, 0, 0.9);
  add(2, "Where", "pop"); add(2, "data", "tick", -22, 0, 0.5); add(2, "make", "error", -19, 0, 0.7); add(2, "hallucination", "stamp", -16, 0, 0.5);
  add(3, "engineer", "pop", -22); add(3, "If", "type", -22, 0, 0.5); add(3, "Ask", "type", -22, 0, 0.5); add(3, "number", "success", -20, 0, 0.9, 0.15);
  add(4, "something", "pop", -22); add(4, "struggles", "error", -21, 0, 0.7);
  [37.6, 39.4, 41.0, 41.9, 42.7, 43.5, 44.2].forEach((s) => at(s, "tick", -22, 0.5));
  at(38.4, "pop", -23); at(40.0, "pop", -23);
  add(4, "may", "crumple", -21, 0, 0.8, 0.2);
  add(5, "first", "pop"); add(5, "anticipate", "swipe", -23, 0, 0.6); add(5, "separate", "swipe", -23, 0, 0.6); add(5, "each", "error", -21, 0, 0.7);
  add(6, "different", "pop"); add(6, "three", "tick", -22, 0, 0.5); add(6, "earlier", "swipe", -24, 0, 0.6); add(6, "track", "error", -20, 0, 0.7); add(6, "alone", "error", -22, 0, 0.7);
  for (let i = 0; i < 8; i++) c.push(cue(w(L(6), "gets") + 0.5 + i * 1.12, "tick", -26, 0.4));
  add(7, "This", "whoosh", -22, 0, 1.0); add(7, "context", "rise", -20, 0, 1.2);
  add(8, "design", "pop"); add(8, "information", "pop", -23); add(8, "access", "whoosh", -24, 0, 1.0);
  add(9, "instructions", "pop"); add(9, "search", "tick", -22, 0, 0.5); add(9, "get", "tick", -22, 0, 0.5); add(9, "read", "tick", -22, 0, 0.5);
  add(10, "asks", "pop", -22); add(10, "search", "tick", -21, 0, 0.5); add(10, "documents", "ping", -21, 0, 0.8, 0.4); add(10, "answer", "success", -21, 0, 0.9);
  add(11, "asks", "pop", -22); add(11, "lookup", "tick", -21, 0, 0.5, -0.2); add(11, "retrieve", "ping", -21, 0, 0.8, 0.1); add(11, "provided", "pop", -23);
  add(12, "conversation", "pop", -23); add(12, "summarize", "crumple", -20, 0, 0.8); add(12, "messages", "ping", -21, 0, 0.8, 0.3); add(12, "retrieved", "tick", -22, 0, 0.5, -0.3);
  add(13, "right", "success", -22, 0, 0.9); add(13, "overwhelming", "swipe", -22, 0, 0.6); add(13, "irrelevant", "error", -22, 0, 0.7);
  add(14, "Prompt", "pop"); add(14, "Context", "pop"); add(14, "instructions", "pop", -23, 1); add(14, "information", "pop", -23); add(14, "tools", "pop", -23); add(14, "memory", "pop", -23);
  add(15, "simple", "pop"); add(15, "enough", "success", -22, 0, 0.9); add(15, "capable", "pop"); add(15, "both", "rise", -19, 0, 1.2, -0.3);
  add(16, "Follow", "ping", -20, 0, 0.8);
  c.push(cue(VOICE_END + 0.3, "success", -22, 0.9));
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`promptctx/sfx/${c.file}.mp3`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const UNDER = 0.05, GAP = 0.13;
const base = (t: number) => GAP - (GAP - UNDER) * duck(t);
const volM = (f: number) => { const t = f / FPS; return base(t) * interpolate(t, [0, 1.0, END - 1.6, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const PcSound: React.FC = () => (
  <>
    <Audio src={staticFile("promptctx/voice.wav")} volume={1} />
    {HAS_MUSIC && <Audio src={staticFile("promptctx/music.mp3")} volume={volM} />}
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
