import React from "react";
import { Audio, Sequence, interpolate, staticFile } from "remotion";
import { FPS, TOTAL, VOICE_END, WORDS, sf, w } from "./common";

/* Easy Go sound family (soft subset for the paper look): pops, slides, snaps as stamps (files in weedbot/sfx), max 2 whooshes. Cue time = picture start (word minus lead) minus 0.03 */
const SFX_BOOST = 2;
type Cue = { at: number; file: string; db: number; len: number };
const cue = (at: number, file: string, db = -24, len = 0.6): Cue => ({ at: at - 0.03, file, db, len });

export const buildCues = (): Cue[] => {
  const add: Cue[] = [];
  const a = (...c: Cue[]) => add.push(...c);
  // 1 job
  a(cue(0.1, "impact_soft_1", -19, 0.5), cue(w("a1", "FDE") + 0.55, "ui_pop_3", -24, 0.3), cue(w("a1", "FDE") + 1.14, "ui_pop_4", -24, 0.3),
    cue(w("a1", "Forward"), "ui_slide_in_1", -27, 0.5), cue(w("a1", "Engineer"), "lock_snap_2", -22, 0.4),
    cue(w("a2", "job"), "ui_slide_in_3", -27, 0.5), cue(w("a2", "growing"), "swish_fast_1", -28, 0.4),
    cue(w("a3", "over"), "ui_pop_2", -23, 0.3), cue(w("a3", "over") + 0.5, "switch_click_1", -29, 0.2), cue(w("a3", "over") + 0.9, "switch_click_1", -29, 0.2),
    cue(w("a3", "1,000%") + 0.9, "impact_soft_1", -19, 0.5), cue(w("a3", "this"), "ui_confirm_3", -27, 0.5));
  // 2 what it does
  a(cue(w("b1", "what"), "whoosh_fast", -24, 0.5),            // whoosh #1
    cue(w("b1", "FDE"), "ui_pop_3", -24, 0.3),
    cue(w("b2", "inside"), "ui_slide_in_1", -27, 0.5), cue(w("b2", "one"), "ui_pop_2", -25, 0.3),
    cue(w("b2", "learn", 0), "ui_slide_in_3", -27, 0.5), cue(w("b2", "learn", 0) + 0.02, "ui_pop_4", -24, 0.3),
    cue(w("b3", "build"), "ui_slide_in_3", -26, 0.5), cue(w("b3", "AI"), "ui_pop_3", -24, 0.3),
    cue(w("b3", "solves"), "ui_confirm_4", -24, 0.6), cue(w("b3", "solves") + 0.02, "impact_soft_1", -20, 0.5));
  // 3 gap
  a(cue(w("c1", "AI"), "ui_slide_in_1", -27, 0.5), cue(w("c1", "AI") + 0.02, "ui_pop_3", -24, 0.3), cue(w("c1", "one"), "ui_confirm_2", -27, 0.4),
    cue(w("c2", "inside"), "ui_pop_2", -25, 0.3), cue(w("c2", "inside") + 0.22, "ui_pop_3", -25, 0.3), cue(w("c2", "inside") + 0.44, "ui_pop_4", -25, 0.3), cue(w("c2", "inside") + 0.66, "ui_pop_2", -25, 0.3),
    cue(w("c2", "hard") + 0.02, "impact_soft_1", -19, 0.5),
    cue(w("c3", "FDEs"), "ui_slide_in_3", -26, 0.6), cue(w("c3", "do"), "lock_snap_3", -21, 0.4), cue(w("c3", "do") + 0.02, "ui_confirm_4", -25, 0.6));
  // 4 who is hiring
  a(cue(w("d1", "Palantir"), "impact_soft_1", -20, 0.5), cue(w("d1", "made"), "ui_slide_in_1", -27, 0.5), cue(w("d1", "famous"), "lock_snap_2", -22, 0.4),
    cue(w("d2", "Now"), "ui_slide_in_3", -26, 0.5),
    cue(w("d2", "OpenAI,"), "ui_pop_2", -24, 0.3), cue(w("d2", "Anthropic,"), "ui_pop_3", -24, 0.3), cue(w("d2", "Google,"), "ui_pop_4", -24, 0.3), cue(w("d2", "Microsoft"), "ui_pop_2", -24, 0.3),
    cue(w("d2", "hiring"), "ui_confirm_3", -25, 0.5));
  // 5 follow
  a(cue(w("e1", "Follow") - 0.1, "whoosh_hit_3", -25, 0.8),   // whoosh #2
    cue(w("e1", "Follow"), "impact_soft_1", -19, 0.5), cue(w("e1", "more"), "ui_pop_3", -24, 0.3), cue(w("e1", "more") + 0.3, "ui_confirm_4", -25, 0.5));
  return add.filter((c) => c.at >= 0).sort((x, y) => x.at - y.at);
};

const CueAudio: React.FC<{ c: Cue }> = ({ c }) => {
  const dur = Math.max(3, sf(c.len));
  const g = Math.pow(10, (c.db + 3 + SFX_BOOST) / 20);
  const fade = Math.round(0.05 * FPS);
  return (
    <Sequence from={sf(c.at)} durationInFrames={dur} layout="none">
      <Audio src={staticFile(`weedbot/sfx/${c.file}.wav`)} volume={(f) => g * Math.min(1, Math.max(0, (dur - f) / fade))} />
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
const UNDER = 0.06, GAP = 0.15;
const musicVol = (f: number) => {
  const t = f / FPS, end = TOTAL / FPS;
  const lvl = GAP - (GAP - UNDER) * duck(t);
  const env = interpolate(t, [0, 0.5, end - 1.6, end - 0.05], [0.4, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return lvl * env;
};

export const FdeSound: React.FC = () => (
  <>
    <Audio src={staticFile("fde/voice.wav")} volume={1} />
    <Audio src={staticFile("fde/music.mp3")} volume={musicVol} />
    {buildCues().map((c, i) => <CueAudio key={i} c={c} />)}
  </>
);
void VOICE_END;
