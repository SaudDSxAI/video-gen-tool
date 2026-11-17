import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { END, FPS, PS, WORDS, sf, w } from "./common";

/* LLM reel: soft cues 0.05 s before their picture, one quiet music track ducked under speech. */
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -25, len = 0.3): Cue => ({ at: Math.max(0, at - 0.05), file, db, len });
const POP = "pop_in", TICK = "tick", TOK = "tok", CLICK = "switch_click_1", CHIME = "success_chime_2", WH = "whoosh_soft", THUD = "thud";

export const buildCues = (): Cue[] => {
  const c: Cue[] = [];
  const add = (line: string, word: string, file = POP, db = -25, nth = 0, len = 0.3, dt = 0) => c.push(cue(w(line, word, nth) + dt, file, db, len));
  // S0 intro
  add("p00", "build", POP, -26); add("p00", "step", TICK, -27); add("p00", "step", TICK, -27, 1); add("p00", "problem", POP, -26); add("p00", "solves", CHIME, -29, 0, 1);
  // S1 network -> neuron
  add("p01", "huge", POP, -27); add("p01", "tiny", TOK, -26); add("p01", "smallest", WH, -32, 0, 0.7); add("p01", "neuron", POP, -24);
  add("p01", "multiplies", POP, -26); add("p01", "weight", TICK, -26); add("p01", "importance", TOK, -26);
  add("p01", "importance", TICK, -28, 0, 0.3, 0.55); add("p01", "adds", TOK, -25); add("p01", "bias", POP, -26); add("p01", "applies", CLICK, -24); add("p01", "output", CHIME, -27, 0, 1);
  // S2 too simple -> layers -> parameters
  add("p02", "But", POP, -26); add("p02", "simple", "glitch_1", -31, 0, 0.6); add("p02", "So", POP, -26); add("p02", "many", POP, -27);
  add("p02", "layers", TICK, -27); add("p02", "neural", CHIME, -28, 0, 1); add("p02", "weights", TICK, -26); add("p02", "biases", TICK, -26);
  add("p02", "parameters", POP, -24); add("p02", "dials", POP, -26); add("p02", "turns", TICK, -27);
  // S3 numbers -> tokens -> IDs
  add("p03", "Next", POP, -26); add("p03", "numbers", TOK, -25); add("p03", "text", THUD, -28, 0, 0.4); add("p03", "So", POP, -26);
  add("p03", "tokenizer", POP, -24); add("p03", "cuts", CLICK, -24); add("p03", "small", POP, -27); add("p03", "tokens", CHIME, -28, 0, 1);
  add("p03", "each", TICK, -27); add("p03", "ID", TICK, -27);
  // S4 label -> embedding -> map; order -> position
  add("p04", "But", POP, -26); add("p04", "label", TOK, -26); add("p04", "embedding", POP, -24); add("p04", "list", TICK, -27);
  add("p04", "map", POP, -25); add("p04", "similar", TICK, -26); add("p04", "close", CHIME, -28, 0, 1);
  add("p04", "dog", POP, -26); add("p04", "man", POP, -26, 1); add("p04", "not", THUD, -28, 0, 0.4); add("p04", "position", POP, -24);
  // S5 context -> attention -> feed forward -> block
  add("p05", "Now", POP, -26); add("p05", "knows", TICK, -27); add("p05", "context", TOK, -25); add("p05", "river", POP, -26); add("p05", "account", POP, -26);
  add("p05", "So", POP, -26); add("p05", "look", TICK, -26, 0, 0.3, 0.2); add("p05", "earlier", TICK, -26); add("p05", "pick", CHIME, -28, 0, 1);
  add("p05", "Then", POP, -26); add("p05", "small", POP, -25); add("p05", "refines", TICK, -26); add("p05", "Together", WH, -32, 0, 0.7); add("p05", "these", POP, -25); add("p05", "make", POP, -25); add("p05", "Transformer", CHIME, -27, 0, 1);
  // S6 stack, residual, norm
  add("p06", "stack", TOK, -25); add("p06", "many", TOK, -25, 0, 0.3, 0.15); add("p06", "Transformer", TOK, -25); add("p06", "blocks", TOK, -25);
  add("p06", "each", TICK, -27); add("p06", "Residual", "glitch_1", -32, 0, 0.6); add("p06", "stop", POP, -25); add("p06", "original", TICK, -26);
  add("p06", "normalization", POP, -26); add("p06", "stable", CHIME, -28, 0, 1);
  // S7 output, job, random
  add("p07", "output", POP, -24); add("p07", "scores", TICK, -26); add("p07", "predicting", TICK, -26); add("p07", "dials", TICK, -27);
  add("p07", "random", "glitch_1", -29, 0, 1.0); add("p07", "training", THUD, -24, 0, 0.4);
  // S8 data
  add("p08", "collect", POP, -27); add("p08", "huge", POP, -27); add("p08", "clean", THUD, -28, 0, 0.4); add("p08", "turn", WH, -32, 0, 0.6); add("p08", "tokens", TICK, -27);
  // S9 guessing game
  add("p09", "guessing", POP, -26); add("p09", "sun", TICK, -28); add("p09", "rises", TICK, -28); add("p09", "model", POP, -25);
  add("p09", "guesses", POP, -25); add("p09", "answer", POP, -25); add("p09", "error", THUD, -26, 0, 0.4);
  add("p09", "Backpropagation", WH, -31, 0, 0.7); add("p09", "dials", TICK, -26); add("p09", "optimizer", CLICK, -24); add("p09", "turns", TICK, -26); add("p09", "little", CHIME, -28, 0, 1);
  // S10 repeat
  add("p10", "Repeat", POP, -25); add("p10", "grammar", POP, -25); add("p10", "facts", POP, -25); add("p10", "patterns", POP, -25); add("p10", "That's", TOK, -25); add("p10", "pretrained", CHIME, -25, 0, 1);
  // S11 fine-tune
  add("p11", "continues", TICK, -26); add("p11", "Ask", POP, -25); add("p11", "more", "glitch_1", -31, 0, 0.6); add("p11", "So", POP, -25);
  add("p11", "instructions", POP, -25); add("p11", "good", POP, -25); add("p11", "train", POP, -25); add("p11", "safe", CHIME, -26, 0, 1);
  add("p11", "wrap", POP, -25); add("p11", "chat", TICK, -26); add("p11", "interface", POP, -25);
  // S12 recap
  ["Neurons", "Layers", "Tokens", "Transformers", "training"].forEach((x) => add("p12", x, POP, -25));
  add("p12", "GPT", POP, -25); add("p12", "Gemini", POP, -25);
  // S13
  add("p13", "Follow", POP, -25); add("p13", "more", CHIME, -26, 0, 1);
  void PS;
  return c.sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 6) / 20);
  const fade = Math.round(0.06 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`dt_llm/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const volM = (f: number) => { const t = f / FPS; return base(t) * interpolate(t, [0, 0.8, END - 1.4, END - 0.05], [0.3, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); };
export const LlmSound: React.FC = () => (
  <>
    <Audio src={staticFile("dt_llm/voice.wav")} volume={1} />
    <Audio src={staticFile("dt_llm/music.mp3")} volume={volM} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
